<script setup>
import { computed } from 'vue'
import { CheckCircle2, Clock, Loader2, RefreshCw, RotateCcw, StopCircle, XCircle } from 'lucide-vue-next'
import { useSpotifyValidation } from '../../composables/useSpotifyValidation'

const props = defineProps({
  tracks: {
    type: Array,
    required: true
  },
  trackStates: {
    type: Object,
    required: true
  },
  progressPercent: {
    type: Number,
    default: 0
  },
  queuePosition: {
    type: Number,
    default: 0
  },
  currentBatch: {
    type: Number,
    default: 1
  },
  totalBatches: {
    type: Number,
    default: 1
  },
  isPausedBetweenBatches: {
    type: Boolean,
    default: false
  },
  batchPauseRemainingSeconds: {
    type: Number,
    default: 0
  },
  estimatedRemainingSeconds: {
    type: Number,
    default: 0
  },
  statusDetail: {
    type: String,
    default: ''
  },
  isDownloading: {
    type: Boolean,
    default: false
  },
  isCancelling: {
    type: Boolean,
    default: false
  },
  failedCount: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['reset', 'cancel', 'retry-failed'])

const { formatEstimatedTime } = useSpotifyValidation()

const formattedEta = computed(() =>
  formatEstimatedTime(props.estimatedRemainingSeconds)
)

const batchLabel = computed(() => {
  if (props.totalBatches <= 1) return ''
  if (props.isPausedBetweenBatches) {
    return `Pausa de seguridad entre capas (${props.batchPauseRemainingSeconds} seg)`
  }
  return `Capa ${props.currentBatch} de ${props.totalBatches}`
})

function isTrackActive(state) {
  if (!state || state.saved) return false
  return state.status === 'Downloading' || state.status === 'Completed'
}

function getTrackProgress(state) {
  const value = Number(state?.progress || 0)
  return Math.min(100, Math.max(5, value))
}

function getStateLabel(state) {
  if (!state) return 'En espera'
  if (state.skipped) return 'Ya existía'
  if (state.saved) return 'Guardada'
  if (state.status === 'Downloading') return state.stage || 'Descargando...'
  if (state.status === 'Completed') return state.stage || 'Lista para guardar'
  if (state.status === 'Failed') return 'No disponible'
  if (state.status === 'Cancelled') return 'Cancelada'
  return 'En espera'
}
</script>

<template>
  <section class="surface-card space-y-5">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div class="space-y-0.5">
        <h2 class="title-secondary">Progreso de descarga</h2>
        <p
          v-if="isDownloading && queuePosition > 0"
          class="text-description !text-xs sm:!text-sm font-medium"
        >
          En fila en el servidor (turno {{ queuePosition }})
        </p>
        <p v-if="isDownloading && batchLabel" class="text-description !text-xs sm:!text-sm font-medium">
          {{ batchLabel }}
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-x-3 gap-y-1 sm:justify-end">
        <span class="text-description tabular-nums font-semibold">
          {{ progressPercent }}% completado
        </span>
        <span
          v-if="isDownloading && formattedEta"
          class="text-description tabular-nums !text-xs sm:!text-sm"
        >
          Tiempo estimado: {{ formattedEta }}
        </span>
      </div>
    </div>

    <div class="w-full h-3 rounded-full bg-[#EFECE6] dark:bg-[#252D33] overflow-hidden">
      <div
        class="h-full bg-[#1D7A4E] transition-all duration-300"
        :style="{ width: `${progressPercent}%` }"
      />
    </div>

    <p v-if="statusDetail" class="text-description">
      {{ statusDetail }}
    </p>

    <ul
      class="divide-y divide-[#E6E2D8] dark:divide-[#2C353C] max-h-80 overflow-y-auto rounded-xl border border-[#E6E2D8] dark:border-[#2C353C]"
    >
      <li
        v-for="track in tracks"
        :key="track.id"
        class="px-4 py-3"
      >
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0 flex-1">
            <p class="font-medium text-sm text-[#1F2421] dark:text-[#EDEFEB] truncate">
              {{ track.title }}
            </p>
            <p class="text-description !text-xs truncate">
              {{ track.artist }}
            </p>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <CheckCircle2
              v-if="trackStates[track.id]?.saved"
              class="w-4 h-4 text-[#1D7A4E] dark:text-[#7FD1A6]"
            />
            <XCircle
              v-else-if="trackStates[track.id]?.status === 'Failed' || trackStates[track.id]?.status === 'Cancelled'"
              class="w-4 h-4 text-[#B93838] dark:text-[#F4B4B4]"
            />
            <Loader2
              v-else-if="
                trackStates[track.id]?.status === 'Downloading' ||
                trackStates[track.id]?.status === 'Completed'
              "
              class="w-4 h-4 text-[#1D7A4E] dark:text-[#7FD1A6] animate-spin"
            />
            <Clock v-else class="w-4 h-4 text-[#7D8781] dark:text-[#7E8A84]" />

            <span class="text-description !text-xs sm:!text-sm">
              {{ getStateLabel(trackStates[track.id]) }}
            </span>
            <span
              v-if="isTrackActive(trackStates[track.id])"
              class="text-description !text-xs tabular-nums font-semibold"
            >
              {{ getTrackProgress(trackStates[track.id]) }}%
            </span>
          </div>
        </div>

        <div
          v-if="isTrackActive(trackStates[track.id])"
          class="w-full h-1.5 rounded-full bg-[#EFECE6] dark:bg-[#252D33] overflow-hidden mt-2"
        >
          <div
            class="h-full bg-[#1D7A4E] transition-all duration-300"
            :style="{ width: `${getTrackProgress(trackStates[track.id])}%` }"
          />
        </div>
      </li>
    </ul>

    <div class="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 pt-1">
      <button
        v-if="isDownloading"
        type="button"
        class="btn-secondary w-full sm:w-auto"
        :disabled="isCancelling"
        @click="emit('cancel')"
      >
        <StopCircle class="w-4 h-4" />
        <span>{{ isCancelling ? 'Cancelando...' : 'Cancelar descarga' }}</span>
      </button>

      <template v-else>
        <button
          v-if="failedCount > 0"
          type="button"
          class="btn-primary w-full sm:w-auto"
          @click="emit('retry-failed')"
        >
          <RefreshCw class="w-4 h-4" />
          <span>Reintentar fallidas ({{ failedCount }})</span>
        </button>

        <button type="button" class="btn-secondary w-full sm:w-auto" @click="emit('reset')">
          <RotateCcw class="w-4 h-4" />
          <span>Hacer otra descarga</span>
        </button>
      </template>
    </div>
  </section>
</template>
