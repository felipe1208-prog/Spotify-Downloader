<script setup>
import { computed } from 'vue'
import { useDownloadStore } from '../stores/useDownloadStore'
import StatusAlert from '../components/common/StatusAlert.vue'
import LinkInputCard from '../components/downloader/LinkInputCard.vue'
import PlaylistPreviewCard from '../components/downloader/PlaylistPreviewCard.vue'
import FolderDestinationCard from '../components/downloader/FolderDestinationCard.vue'
import DownloadProgressPanel from '../components/downloader/DownloadProgressPanel.vue'

const store = useDownloadStore()

const currentStep = computed(() => {
  if (store.hasStartedDownload) return 3
  if (store.collection) return 2
  return 1
})

const steps = [
  { number: 1, label: 'Enlace' },
  { number: 2, label: 'Canciones' },
  { number: 3, label: 'Carpeta' }
]
</script>

<template>
  <div class="space-y-6">
    <div class="space-y-3">
      <div class="space-y-1.5">
        <h1 class="title-primary">Guarda tu música en tu pendrive o carpeta</h1>
        <p class="text-description">
          Pega el enlace de una canción, álbum o playlist de Spotify, elige las canciones y guárdalas ordenadas.
        </p>
      </div>

      <ol
        class="grid grid-cols-3 gap-1.5 sm:gap-2.5 pt-1"
        aria-label="Progreso de pasos"
      >
        <li
          v-for="step in steps"
          :key="step.number"
          class="flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-2 sm:px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors"
          :class="
            currentStep >= step.number
              ? 'bg-[#E3F1EA] border-[#B6DEC9] text-[#145A38] dark:bg-[#192F24] dark:border-[#2B533F] dark:text-[#98DFBA]'
              : 'bg-white border-[#E6E2D8] text-[#7D8781] dark:bg-[#1B2126] dark:border-[#2C353C] dark:text-[#7E8A84]'
          "
        >
          <span
            class="w-5 h-5 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
            :class="
              currentStep >= step.number
                ? 'bg-[#1D7A4E] text-white'
                : 'bg-[#EFECE6] text-[#56615B] dark:bg-[#252D33] dark:text-[#A4B0AA]'
            "
          >
            {{ step.number }}
          </span>
          <span class="truncate">{{ step.label }}</span>
        </li>
      </ol>
    </div>

    <StatusAlert v-if="store.errorMessage" type="error" :message="store.errorMessage" />
    <StatusAlert v-if="store.successMessage" type="success" :message="store.successMessage" />

    <LinkInputCard
      v-model="store.spotifyUrl"
      :is-loading="store.isAnalyzing"
      :disabled="store.isDownloading"
      @analyze="store.analyzeLink()"
      @clear="store.resetFlow()"
    />

    <PlaylistPreviewCard
      v-if="store.collection"
      :collection="store.collection"
      :selected-ids="store.selectedTrackIds"
      :disabled="store.isDownloading"
      @toggle="store.toggleTrack"
      @select-all="store.selectAllTracks()"
      @deselect-all="store.deselectAllTracks()"
    />

    <FolderDestinationCard
      v-if="store.collection && !store.hasStartedDownload"
      v-model:folder-name="store.folderName"
      :directory-name="store.directoryDisplayName"
      :can-pick-directory="store.canPickDirectory"
      :selected-count="store.selectedTracks.length"
      :is-downloading="store.isDownloading"
      @pick-directory="store.chooseDirectory()"
      @start-download="store.startDownload()"
    />

    <DownloadProgressPanel
      v-if="store.hasStartedDownload"
      :tracks="store.selectedTracks"
      :track-states="store.trackStates"
      :progress-percent="store.overallProgress"
      :queue-position="store.queuePosition"
      :current-batch="store.currentBatch"
      :total-batches="store.totalBatches"
      :is-paused-between-batches="store.isPausedBetweenBatches"
      :batch-pause-remaining-seconds="store.batchPauseRemainingSeconds"
      :estimated-remaining-seconds="store.estimatedRemainingSeconds"
      :status-detail="store.statusDetail"
      :is-downloading="store.isDownloading"
      :is-cancelling="store.isCancelling"
      :failed-count="store.failedTracksCount"
      @cancel="store.cancelDownload()"
      @retry-failed="store.retryFailedTracks()"
      @reset="store.resetFlow()"
    />
  </div>
</template>
