import { computed, markRaw, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import {
  analyzeSpotifyLink,
  cancelDownloadJob,
  deleteTempTrackFile,
  downloadTrackBlob,
  getDownloadJobStatus,
  startDownloadJob
} from '../services/spotifyService'
import {
  buildExpectedTrackBaseName,
  downloadAsZip,
  ensureSubdirectory,
  listExistingFileBaseNames,
  pickDestinationDirectory,
  sanitizeName,
  saveBlobToDirectory,
  supportsDirectoryPicker
} from '../services/fileSystemService'
import { useSpotifyValidation } from '../composables/useSpotifyValidation'
import { useWakeLock } from '../composables/useWakeLock'

const HISTORY_STORAGE_KEY = 'spotify_downloader_history'
const ZIP_BATCH_SIZE = 50
const LAYER_BATCH_SIZE = 50
const LAYER_PAUSE_SECONDS = 15
const MAX_POLL_RETRIES = 6

export const useDownloadStore = defineStore('download', () => {
  const { extractSpotifyUrl } = useSpotifyValidation()
  const spotifyUrl = ref('')
  const collection = ref(null)
  const selectedTrackIds = ref([])
  const folderName = ref('')
  const directoryHandle = shallowRef(null)
  const directoryDisplayName = ref('')

  const isAnalyzing = ref(false)
  const isDownloading = ref(false)
  const isCancelling = ref(false)
  const isSavingFiles = ref(false)
  const hasStartedDownload = ref(false)
  const jobId = ref(null)
  const jobStatus = ref(null)
  const trackStates = ref({})
  const currentBatch = ref(1)
  const totalBatches = ref(1)
  const isPausedBetweenBatches = ref(false)
  const batchPauseRemainingSeconds = ref(0)
  const estimatedRemainingSeconds = ref(0)
  const queuePosition = ref(0)
  const errorMessage = ref('')
  const successMessage = ref('')
  const statusDetail = ref('')

  const history = ref(loadHistoryFromStorage())

  const canPickDirectory = computed(() => supportsDirectoryPicker())

  const selectedTracks = computed(() => {
    if (!collection.value?.tracks) return []
    const selectedSet = new Set(selectedTrackIds.value)
    return collection.value.tracks.filter((track) => selectedSet.has(track.id))
  })

  const overallProgress = computed(() => {
    const tracks = selectedTracks.value
    if (tracks.length === 0) return 0

    let finished = 0
    for (const track of tracks) {
      const state = trackStates.value[track.id]
      if (
        state?.saved ||
        state?.status === 'Failed' ||
        state?.status === 'Cancelled'
      ) {
        finished++
      }
    }

    return Math.round((finished / tracks.length) * 100)
  })

  const failedTracksCount = computed(() => {
    return selectedTracks.value.filter(
      (track) => trackStates.value[track.id]?.status === 'Failed'
    ).length
  })

  const skippedTracksCount = computed(() => {
    return selectedTracks.value.filter(
      (track) => trackStates.value[track.id]?.skipped
    ).length
  })

  async function analyzeLink() {
    const cleanUrl = extractSpotifyUrl(spotifyUrl.value)
    spotifyUrl.value = cleanUrl

    collection.value = null
    selectedTrackIds.value = []
    folderName.value = ''
    errorMessage.value = ''
    successMessage.value = ''
    statusDetail.value = ''
    jobId.value = null
    jobStatus.value = null
    trackStates.value = {}
    isAnalyzing.value = true
    hasStartedDownload.value = false
    currentBatch.value = 1
    totalBatches.value = 1
    isPausedBetweenBatches.value = false
    batchPauseRemainingSeconds.value = 0
    estimatedRemainingSeconds.value = 0
    queuePosition.value = 0

    try {
      const data = await analyzeSpotifyLink(cleanUrl)
      const uniqueTracks = deduplicateTracks(data.tracks || [])
      collection.value = {
        ...data,
        tracks: uniqueTracks
      }
      selectedTrackIds.value = uniqueTracks.map((t) => t.id)
      folderName.value = sanitizeName(data.title, 'Mi Musica')
    } catch (error) {
      collection.value = null
      selectedTrackIds.value = []
      errorMessage.value = error.message
    } finally {
      isAnalyzing.value = false
    }
  }

  function toggleTrack(trackId) {
    const index = selectedTrackIds.value.indexOf(trackId)
    if (index >= 0) {
      selectedTrackIds.value.splice(index, 1)
    } else {
      selectedTrackIds.value.push(trackId)
    }
  }

  function selectAllTracks() {
    if (!collection.value?.tracks) return
    selectedTrackIds.value = collection.value.tracks.map((t) => t.id)
  }

  function deselectAllTracks() {
    selectedTrackIds.value = []
  }

  async function chooseDirectory() {
    errorMessage.value = ''
    try {
      const handle = await pickDestinationDirectory()
      if (handle) {
        directoryHandle.value = markRaw(handle)
        directoryDisplayName.value = handle.name
      }
    } catch (error) {
      errorMessage.value = error.message
    }
  }

  async function startDownload() {
    await runDownloadForTracks(selectedTracks.value, false)
  }

  async function retryFailedTracks() {
    const failedTracks = selectedTracks.value.filter(
      (track) => trackStates.value[track.id]?.status === 'Failed'
    )
    if (failedTracks.length === 0) return

    await runDownloadForTracks(failedTracks, true)
  }

  async function runDownloadForTracks(tracksToDownload, preserveExistingStates) {
    errorMessage.value = ''
    successMessage.value = ''

    if (tracksToDownload.length === 0) {
      errorMessage.value = 'Elige al menos una canción antes de descargar.'
      return
    }

    const cleanFolder = sanitizeName(folderName.value, 'Descargas Spotify')
    folderName.value = cleanFolder

    if (canPickDirectory.value && !directoryHandle.value) {
      errorMessage.value =
        'Por favor, elige primero la ubicación en tu equipo donde se guardará la carpeta.'
      return
    }

    isDownloading.value = true
    hasStartedDownload.value = true
    isCancelling.value = false
    isSavingFiles.value = false
    queuePosition.value = 0
    currentBatch.value = 1
    totalBatches.value = 1
    isPausedBetweenBatches.value = false
    batchPauseRemainingSeconds.value = 0
    estimatedRemainingSeconds.value = 0
    statusDetail.value = 'Preparando carpeta de destino...'

    const wakeLock = useWakeLock()
    await wakeLock.acquireWakeLock()

    try {
      let targetSubdir = null
      if (canPickDirectory.value && directoryHandle.value) {
        try {
          targetSubdir = markRaw(
            await ensureSubdirectory(directoryHandle.value, cleanFolder)
          )
        } catch (error) {
          hasStartedDownload.value = preserveExistingStates
          errorMessage.value = error.message
          return
        }
      }

      if (!preserveExistingStates) {
        const initialMap = {}
        for (const track of tracksToDownload) {
          initialMap[track.id] = {
            status: 'Pending',
            saved: false,
            skipped: false,
            progress: 0,
            stage: '',
            error: ''
          }
        }
        trackStates.value = initialMap
      } else {
        for (const track of tracksToDownload) {
          trackStates.value[track.id] = {
            status: 'Pending',
            saved: false,
            skipped: false,
            progress: 0,
            stage: '',
            error: ''
          }
        }
      }

      let pendingTracks = tracksToDownload
      let skippedCount = 0

      if (targetSubdir) {
        statusDetail.value = 'Revisando canciones ya guardadas en la carpeta...'
        const existingBaseNames = await listExistingFileBaseNames(targetSubdir)

        if (existingBaseNames.size > 0) {
          pendingTracks = []
          for (const track of tracksToDownload) {
            const expectedBase = buildExpectedTrackBaseName(track).toLowerCase()
            if (existingBaseNames.has(expectedBase)) {
              trackStates.value[track.id] = {
                status: 'Skipped',
                saved: true,
                skipped: true,
                progress: 100,
                stage: '',
                error: ''
              }
              skippedCount++
            } else {
              pendingTracks.push(track)
            }
          }
        }
      }

      if (pendingTracks.length === 0) {
        successMessage.value = `Todas las ${tracksToDownload.length} canciones elegidas ya estaban guardadas en "${directoryDisplayName.value} / ${cleanFolder}".`
        return
      }

      if (skippedCount > 0) {
        statusDetail.value = `Se omitieron ${skippedCount} canciones que ya existían. Descargando ${pendingTracks.length} restantes...`
      } else {
        statusDetail.value = 'Preparando las canciones en el servidor...'
      }

      const layers = chunkArray(pendingTracks, LAYER_BATCH_SIZE)
      totalBatches.value = layers.length

      const sessionStartMs = Date.now()
      let totalPauseMsElapsed = 0
      let newlySavedCount = 0
      let zipBuffer = []
      let zipBatchNumber = 1
      let usedMultiBatchZip = false

      function recalculateEta() {
        let finishedPending = 0
        for (const track of pendingTracks) {
          const st = trackStates.value[track.id]
          if (
            st?.saved ||
            st?.status === 'Completed' ||
            st?.status === 'Failed' ||
            st?.status === 'Cancelled'
          ) {
            finishedPending++
          }
        }

        const remainingPending = pendingTracks.length - finishedPending
        if (remainingPending <= 0) {
          estimatedRemainingSeconds.value = 0
          return
        }

        let secondsPerTrack = 10
        if (finishedPending > 0) {
          const activeElapsedSec =
            (Date.now() - sessionStartMs - totalPauseMsElapsed) / 1000
          if (activeElapsedSec > 1) {
            secondsPerTrack = Math.min(
              45,
              Math.max(2, activeElapsedSec / finishedPending)
            )
          }
        }

        const remainingPausesAfterCurrent = Math.max(
          0,
          totalBatches.value -
            currentBatch.value -
            (isPausedBetweenBatches.value ? 1 : 0)
        )
        const futurePauseSeconds =
          (isPausedBetweenBatches.value ? batchPauseRemainingSeconds.value : 0) +
          remainingPausesAfterCurrent * LAYER_PAUSE_SECONDS

        estimatedRemainingSeconds.value = Math.ceil(
          Math.max(1, remainingPending * secondsPerTrack + futurePauseSeconds)
        )
      }

      recalculateEta()

      for (let layerIndex = 0; layerIndex < layers.length; layerIndex++) {
        if (isCancelling.value) {
          markRemainingPendingAsCancelled(pendingTracks)
          break
        }

        currentBatch.value = layerIndex + 1
        isPausedBetweenBatches.value = false
        batchPauseRemainingSeconds.value = 0

        const layerTracks = layers[layerIndex]
        statusDetail.value =
          totalBatches.value > 1
            ? `Iniciando capa ${currentBatch.value} de ${totalBatches.value}...`
            : 'Preparando las canciones en el servidor...'

        const created = await startDownloadJobWithRetry(cleanFolder, layerTracks)
        jobId.value = created.jobId
        jobStatus.value = created
        queuePosition.value = created.queuePosition || 0

        const savedInLayer = new Set()

        await pollUntilFinished(created.jobId, async (status) => {
          jobStatus.value = status
          queuePosition.value = status.queuePosition || 0
          updateTrackStatusesFromServer(status.tracks || [])
          recalculateEta()

          if (!isCancelling.value) {
            if (status.status === 'Queued' && status.queuePosition > 0) {
              statusDetail.value = `Tu descarga está en fila (turno ${status.queuePosition}). En cuanto se libere el servidor comenzará la capa ${currentBatch.value} de ${totalBatches.value}...`
            } else if (totalBatches.value > 1 && status.status === 'Processing') {
              statusDetail.value = `Descargando capa ${currentBatch.value} de ${totalBatches.value}...`
            } else if (status.status === 'Processing') {
              statusDetail.value = 'Descargando canciones desde el servidor...'
            }
          }

          for (const item of status.tracks || []) {
            if (item.status === 'Completed' && !savedInLayer.has(item.id)) {
              if (isCancelling.value) continue

              savedInLayer.add(item.id)
              statusDetail.value = `Guardando: ${item.title}...`

              const fileData = await downloadTrackBlob(
                created.jobId,
                item.id,
                `${item.artist} - ${item.title}`,
                (ratio) => {
                  if (isCancelling.value) return
                  trackStates.value[item.id] = {
                    status: 'Completed',
                    saved: false,
                    skipped: false,
                    progress: Math.min(99, 92 + Math.round(ratio * 7)),
                    stage: 'Guardando en tu carpeta...',
                    error: ''
                  }
                }
              )

              if (targetSubdir) {
                await saveBlobToDirectory(targetSubdir, fileData.fileName, fileData.blob)
              } else {
                zipBuffer.push(fileData)
                if (zipBuffer.length >= ZIP_BATCH_SIZE) {
                  usedMultiBatchZip = true
                  statusDetail.value = `Creando archivo ZIP (Parte ${zipBatchNumber})...`
                  await downloadAsZip(cleanFolder, zipBuffer, zipBatchNumber)
                  zipBuffer = []
                  zipBatchNumber++
                }
              }

              // Liberar espacio temporal en el backend inmediatamente
              deleteTempTrackFile(created.jobId, item.id).catch(() => {})

              trackStates.value[item.id] = {
                status: 'Saved',
                saved: true,
                skipped: false,
                progress: 100,
                stage: '',
                error: ''
              }
              newlySavedCount++
              recalculateEta()
            }
          }
        })

        queuePosition.value = 0

        if (isCancelling.value) {
          markRemainingPendingAsCancelled(pendingTracks)
          break
        }

        const hasMoreLayers = layerIndex < layers.length - 1
        if (hasMoreLayers) {
          const pauseStartMs = Date.now()
          isPausedBetweenBatches.value = true

          for (let sec = LAYER_PAUSE_SECONDS; sec > 0; sec--) {
            if (isCancelling.value) break
            batchPauseRemainingSeconds.value = sec
            statusDetail.value = `Pausa de seguridad antes de la capa ${layerIndex + 2} de ${layers.length} (${sec} seg)...`
            recalculateEta()
            await wait(1000)
          }

          isPausedBetweenBatches.value = false
          batchPauseRemainingSeconds.value = 0
          totalPauseMsElapsed += Date.now() - pauseStartMs

          if (isCancelling.value) {
            markRemainingPendingAsCancelled(pendingTracks)
            break
          }
        }
      }

      if (!targetSubdir && zipBuffer.length > 0 && !isCancelling.value) {
        isSavingFiles.value = true
        const batchArg = usedMultiBatchZip ? zipBatchNumber : null
        statusDetail.value = batchArg
          ? `Creando archivo ZIP (Parte ${batchArg})...`
          : 'Creando archivo ZIP con tus canciones...'
        await downloadAsZip(cleanFolder, zipBuffer, batchArg)
      }

      const totalSavedNow = selectedTracks.value.filter(
        (t) => trackStates.value[t.id]?.saved
      ).length

      if (isCancelling.value || jobStatus.value?.status === 'Cancelled') {
        successMessage.value =
          totalSavedNow > 0
            ? `Descarga cancelada. Quedaron guardadas ${totalSavedNow} canciones en tu carpeta.`
            : 'Descarga cancelada.'
      } else if (totalSavedNow === 0) {
        errorMessage.value =
          'No se pudo descargar ninguna canción. Verifica que el enlace siga disponible.'
      } else {
        if (targetSubdir) {
          successMessage.value =
            skippedCount > 0
              ? `¡Listo! Se guardaron ${newlySavedCount} canciones nuevas y se omitieron ${skippedCount} que ya existían en "${directoryDisplayName.value} / ${cleanFolder}".`
              : `¡Listo! Se guardaron ${totalSavedNow} canciones en "${directoryDisplayName.value} / ${cleanFolder}".`
        } else {
          successMessage.value = usedMultiBatchZip
            ? `¡Listo! Se descargaron ${totalSavedNow} canciones en archivos ZIP por partes.`
            : `¡Listo! Se descargó "${cleanFolder}.zip" con ${totalSavedNow} canciones.`
        }

        addToHistory({
          url: spotifyUrl.value.trim(),
          title: collection.value?.title || cleanFolder,
          author: collection.value?.author || 'Spotify',
          coverUrl: collection.value?.coverUrl || '',
          folderName: cleanFolder,
          trackCount: totalSavedNow,
          dateIso: new Date().toISOString()
        })
      }
    } catch (error) {
      errorMessage.value = error.message
    } finally {
      await wakeLock.releaseWakeLock()
      isDownloading.value = false
      isCancelling.value = false
      isSavingFiles.value = false
      isPausedBetweenBatches.value = false
      batchPauseRemainingSeconds.value = 0
      estimatedRemainingSeconds.value = 0
      queuePosition.value = 0
      statusDetail.value = ''
    }
  }

  async function startDownloadJobWithRetry(cleanFolder, tracks) {
    const maxAttempts = 3
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await startDownloadJob(cleanFolder, tracks)
      } catch (error) {
        if (isCancelling.value || attempt >= maxAttempts) {
          throw error
        }
        statusDetail.value = `Reconectando con el servidor para continuar (intento ${attempt} de ${maxAttempts})...`
        await wait(4000)
      }
    }
  }

  function markRemainingPendingAsCancelled(tracks) {
    for (const track of tracks) {
      const current = trackStates.value[track.id]
      if (!current || current.status === 'Pending' || current.status === 'Downloading') {
        trackStates.value[track.id] = {
          status: 'Cancelled',
          saved: false,
          skipped: false,
          progress: 0,
          stage: '',
          error: ''
        }
      }
    }
  }

  async function cancelDownload() {
    if (!isDownloading.value || isCancelling.value) return

    isCancelling.value = true
    statusDetail.value = 'Cancelando descarga...'

    if (!jobId.value || isPausedBetweenBatches.value) {
      return
    }

    try {
      const updated = await cancelDownloadJob(jobId.value)
      jobStatus.value = updated
      updateTrackStatusesFromServer(updated.tracks || [])
    } catch (error) {
      errorMessage.value = error.message
    }
  }

  async function pollUntilFinished(currentJobId, onTick) {
    const terminalStatuses = new Set([
      'Completed',
      'CompletedWithErrors',
      'Failed',
      'Cancelled'
    ])

    let consecutiveErrors = 0

    while (true) {
      try {
        const status = await getDownloadJobStatus(currentJobId)
        consecutiveErrors = 0
        await onTick(status)

        if (terminalStatuses.has(status.status) || isCancelling.value) {
          break
        }
      } catch (error) {
        if (isCancelling.value) {
          break
        }

        consecutiveErrors++
        if (consecutiveErrors > MAX_POLL_RETRIES) {
          throw error
        }

        statusDetail.value = `Reconectando con el servidor (intento ${consecutiveErrors} de ${MAX_POLL_RETRIES})...`
        await wait(3000)
        continue
      }

      await wait(1000)
    }
  }

  function updateTrackStatusesFromServer(serverTracks) {
    for (const item of serverTracks) {
      const current = trackStates.value[item.id]
      if (current?.saved) continue

      trackStates.value[item.id] = {
        status: item.status,
        saved: false,
        skipped: false,
        progress: item.progressPercent || 0,
        stage: item.stageText || '',
        error: item.errorMessage || ''
      }
    }
  }

  function resetFlow() {
    spotifyUrl.value = ''
    collection.value = null
    selectedTrackIds.value = []
    folderName.value = ''
    hasStartedDownload.value = false
    jobId.value = null
    jobStatus.value = null
    trackStates.value = {}
    currentBatch.value = 1
    totalBatches.value = 1
    isPausedBetweenBatches.value = false
    batchPauseRemainingSeconds.value = 0
    estimatedRemainingSeconds.value = 0
    queuePosition.value = 0
    isCancelling.value = false
    errorMessage.value = ''
    successMessage.value = ''
    statusDetail.value = ''
  }

  function loadFromHistory(url) {
    resetFlow()
    spotifyUrl.value = url
  }

  function addToHistory(entry) {
    const filtered = history.value.filter((item) => item.url !== entry.url)
    history.value = [entry, ...filtered].slice(0, 20)
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.value))
  }

  function clearHistory() {
    history.value = []
    localStorage.removeItem(HISTORY_STORAGE_KEY)
  }

  return {
    spotifyUrl,
    collection,
    selectedTrackIds,
    selectedTracks,
    folderName,
    directoryHandle,
    directoryDisplayName,
    canPickDirectory,
    isAnalyzing,
    isDownloading,
    isCancelling,
    isSavingFiles,
    hasStartedDownload,
    jobId,
    jobStatus,
    trackStates,
    overallProgress,
    failedTracksCount,
    skippedTracksCount,
    currentBatch,
    totalBatches,
    isPausedBetweenBatches,
    batchPauseRemainingSeconds,
    estimatedRemainingSeconds,
    queuePosition,
    errorMessage,
    successMessage,
    statusDetail,
    history,
    analyzeLink,
    toggleTrack,
    selectAllTracks,
    deselectAllTracks,
    chooseDirectory,
    startDownload,
    retryFailedTracks,
    cancelDownload,
    resetFlow,
    loadFromHistory,
    clearHistory
  }
})

function loadHistoryFromStorage() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function chunkArray(items, chunkSize) {
  const chunks = []
  for (let i = 0; i < items.length; i += chunkSize) {
    chunks.push(items.slice(i, i + chunkSize))
  }
  return chunks
}

function deduplicateTracks(tracks) {
  const seen = new Set()
  const unique = []

  for (const track of tracks) {
    if (!track?.id || seen.has(track.id)) continue
    seen.add(track.id)
    unique.push(track)
  }

  return unique
}
