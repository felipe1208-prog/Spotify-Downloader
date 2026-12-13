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
  downloadAsZip,
  ensureSubdirectory,
  pickDestinationDirectory,
  sanitizeName,
  saveBlobToDirectory,
  supportsDirectoryPicker
} from '../services/fileSystemService'
import { useSpotifyValidation } from '../composables/useSpotifyValidation'

const HISTORY_STORAGE_KEY = 'spotify_downloader_history'
const ZIP_BATCH_SIZE = 50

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
  const jobId = ref(null)
  const jobStatus = ref(null)
  const trackStates = ref({})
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

  const currentBatch = computed(() => jobStatus.value?.currentBatch || 1)
  const totalBatches = computed(() => jobStatus.value?.totalBatches || 1)
  const isPausedBetweenBatches = computed(
    () => Boolean(jobStatus.value?.isPausedBetweenBatches)
  )
  const batchPauseRemainingSeconds = computed(
    () => jobStatus.value?.batchPauseRemainingSeconds || 0
  )
  const estimatedRemainingSeconds = computed(
    () => jobStatus.value?.estimatedRemainingSeconds || 0
  )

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
    isCancelling.value = false
    isSavingFiles.value = false
    statusDetail.value = 'Preparando carpeta de destino...'

    let targetSubdir = null
    if (canPickDirectory.value && directoryHandle.value) {
      try {
        targetSubdir = markRaw(
          await ensureSubdirectory(directoryHandle.value, cleanFolder)
        )
      } catch (error) {
        isDownloading.value = false
        statusDetail.value = ''
        errorMessage.value = error.message
        return
      }
    }

    statusDetail.value = 'Preparando las canciones en el servidor...'

    if (!preserveExistingStates) {
      const initialMap = {}
      for (const track of tracksToDownload) {
        initialMap[track.id] = { status: 'Pending', saved: false, error: '' }
      }
      trackStates.value = initialMap
    } else {
      for (const track of tracksToDownload) {
        trackStates.value[track.id] = { status: 'Pending', saved: false, error: '' }
      }
    }

    try {
      const created = await startDownloadJob(cleanFolder, tracksToDownload)
      jobId.value = created.jobId
      jobStatus.value = created

      const savedTrackIds = new Set()
      let zipBuffer = []
      let zipBatchNumber = 1
      let usedMultiBatchZip = false

      await pollUntilFinished(created.jobId, async (status) => {
        jobStatus.value = status
        updateTrackStatusesFromServer(status.tracks || [])

        if (!isCancelling.value) {
          if (status.isPausedBetweenBatches) {
            const nextBatch = Math.min(status.totalBatches, status.currentBatch + 1)
            statusDetail.value = `Pausa de seguridad antes de la capa ${nextBatch} de ${status.totalBatches} (${status.batchPauseRemainingSeconds} seg)...`
          } else if (status.totalBatches > 1 && status.status === 'Processing') {
            statusDetail.value = `Descargando capa ${status.currentBatch} de ${status.totalBatches}...`
          }
        }

        for (const item of status.tracks || []) {
          if (item.status === 'Completed' && !savedTrackIds.has(item.id)) {
            if (isCancelling.value) continue

            savedTrackIds.add(item.id)
            statusDetail.value = `Guardando: ${item.title}...`

            const fileData = await downloadTrackBlob(
              created.jobId,
              item.id,
              `${item.artist} - ${item.title}`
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
              error: ''
            }
          }
        }
      })

      if (!targetSubdir && zipBuffer.length > 0) {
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
            ? `Descarga cancelada. Se alcanzaron a guardar ${totalSavedNow} canciones.`
            : 'Descarga cancelada.'
      } else if (totalSavedNow === 0) {
        errorMessage.value =
          'No se pudo descargar ninguna canción. Verifica que el enlace siga disponible.'
      } else {
        successMessage.value = targetSubdir
          ? `¡Listo! Se guardaron ${totalSavedNow} canciones en "${directoryDisplayName.value} / ${cleanFolder}".`
          : usedMultiBatchZip
            ? `¡Listo! Se descargaron ${totalSavedNow} canciones en archivos ZIP por partes.`
            : `¡Listo! Se descargó "${cleanFolder}.zip" con ${totalSavedNow} canciones.`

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
      isDownloading.value = false
      isCancelling.value = false
      isSavingFiles.value = false
      statusDetail.value = ''
    }
  }

  async function cancelDownload() {
    if (!jobId.value || !isDownloading.value || isCancelling.value) return

    isCancelling.value = true
    statusDetail.value = 'Cancelando descarga...'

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

    while (true) {
      const status = await getDownloadJobStatus(currentJobId)
      await onTick(status)

      if (terminalStatuses.has(status.status) || isCancelling.value) {
        break
      }

      await wait(1500)
    }
  }

  function updateTrackStatusesFromServer(serverTracks) {
    for (const item of serverTracks) {
      const current = trackStates.value[item.id]
      if (current?.saved) continue

      trackStates.value[item.id] = {
        status: item.status,
        saved: false,
        error: item.errorMessage || ''
      }
    }
  }

  function resetFlow() {
    spotifyUrl.value = ''
    collection.value = null
    selectedTrackIds.value = []
    folderName.value = ''
    jobId.value = null
    jobStatus.value = null
    trackStates.value = {}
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
    jobId,
    jobStatus,
    trackStates,
    overallProgress,
    failedTracksCount,
    currentBatch,
    totalBatches,
    isPausedBetweenBatches,
    batchPauseRemainingSeconds,
    estimatedRemainingSeconds,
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
