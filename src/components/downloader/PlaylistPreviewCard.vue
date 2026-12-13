<script setup>
import { computed, ref, watch } from 'vue'
import { CheckSquare, Disc3, Search, Square, X } from 'lucide-vue-next'
import { useSpotifyValidation } from '../../composables/useSpotifyValidation'
import StatusAlert from '../common/StatusAlert.vue'

const PAGE_STEP = 50

const props = defineProps({
  collection: {
    type: Object,
    required: true
  },
  selectedIds: {
    type: Array,
    required: true
  },
  disabled: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['toggle', 'select-all', 'deselect-all'])

const { formatDuration } = useSpotifyValidation()

const searchQuery = ref('')
const visibleCount = ref(PAGE_STEP)

watch(
  () => props.collection?.id,
  () => {
    searchQuery.value = ''
    visibleCount.value = PAGE_STEP
  }
)

watch(searchQuery, () => {
  visibleCount.value = PAGE_STEP
})

const selectedSet = computed(() => new Set(props.selectedIds))
const totalTracks = computed(() => props.collection.tracks?.length || 0)
const allSelected = computed(
  () => totalTracks.value > 0 && props.selectedIds.length === totalTracks.value
)

const indexedTracks = computed(() =>
  (props.collection.tracks || []).map((track, idx) => ({
    track,
    originalIndex: idx + 1,
    searchableText: normalizeText(
      `${track.title} ${track.artist} ${track.album || ''}`
    )
  }))
)

const normalizedQuery = computed(() => normalizeText(searchQuery.value))

const filteredTracks = computed(() => {
  if (!normalizedQuery.value) return indexedTracks.value

  const terms = normalizedQuery.value.split(' ')
  return indexedTracks.value.filter((entry) =>
    terms.every((term) => entry.searchableText.includes(term))
  )
})

const visibleTracks = computed(() =>
  filteredTracks.value.slice(0, visibleCount.value)
)

const remainingCount = computed(() =>
  Math.max(0, filteredTracks.value.length - visibleTracks.value.length)
)

function showMoreTracks() {
  visibleCount.value += PAGE_STEP
}

function clearSearch() {
  searchQuery.value = ''
}

function normalizeText(value) {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}
</script>

<template>
  <section class="surface-card space-y-5">
    <div class="flex flex-col sm:flex-row gap-3.5 sm:gap-4 items-start sm:items-center">
      <img
        v-if="collection.coverUrl"
        :src="collection.coverUrl"
        :alt="collection.title"
        class="w-20 h-20 sm:w-24 sm:h-24 rounded-xl object-cover border border-[#E6E2D8] dark:border-[#2C353C] shrink-0"
      />
      <div
        v-else
        class="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-[#EFECE6] dark:bg-[#252D33] flex items-center justify-center shrink-0"
      >
        <Disc3 class="w-8 h-8 text-[#56615B] dark:text-[#A4B0AA]" />
      </div>

      <div class="space-y-1 min-w-0 flex-1 w-full">
        <h2 class="title-secondary break-words">Paso 2: {{ collection.title }}</h2>
        <p class="text-description">
          {{
            collection.type === 'playlist'
              ? 'Playlist'
              : collection.type === 'album'
                ? 'Álbum'
                : 'Canción'
          }} de
          {{ collection.author || 'Spotify' }} · {{ totalTracks }}
          {{ totalTracks === 1 ? 'canción' : 'canciones' }}
        </p>
        <p class="text-description">
          Seleccionadas para descargar: <strong>{{ selectedIds.length }}</strong> de {{ totalTracks }}
        </p>
      </div>
    </div>

    <StatusAlert
      v-if="collection.isTruncated"
      type="info"
      message="Esta playlist es grande y se mostraron las primeras 100 canciones (límite de la vista pública de Spotify). Al agregar credenciales de Spotify en el servidor se cargará completa."
    />

    <div v-if="totalTracks > 1" class="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
      <button
        type="button"
        class="btn-secondary w-full sm:w-auto"
        :disabled="disabled || allSelected"
        @click="emit('select-all')"
      >
        <CheckSquare class="w-4 h-4 shrink-0" />
        <span>Seleccionar todas</span>
      </button>

      <button
        type="button"
        class="btn-secondary w-full sm:w-auto"
        :disabled="disabled || selectedIds.length === 0"
        @click="emit('deselect-all')"
      >
        <Square class="w-4 h-4 shrink-0" />
        <span>Quitar selección</span>
      </button>
    </div>

    <div v-if="totalTracks > 10" class="space-y-2">
      <div class="relative">
        <Search
          class="w-4 h-4 text-[#7D8781] dark:text-[#7E8A84] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
        />
        <input
          v-model="searchQuery"
          type="text"
          class="input-field !pl-10 !pr-11"
          placeholder="Buscar canción o artista en esta lista..."
          aria-label="Buscar canción o artista"
          @keydown.escape="clearSearch"
        />
        <button
          v-if="searchQuery"
          type="button"
          class="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#56615B] dark:text-[#A4B0AA] hover:bg-[#EFECE6] dark:hover:bg-[#252D33] cursor-pointer"
          aria-label="Limpiar búsqueda"
          @click="clearSearch"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <p v-if="normalizedQuery && filteredTracks.length > 0" class="text-description !text-xs sm:!text-sm">
        {{ filteredTracks.length }}
        {{ filteredTracks.length === 1 ? 'coincidencia encontrada' : 'coincidencias encontradas' }}
      </p>
    </div>

    <p v-if="filteredTracks.length === 0" class="text-description py-4 text-center">
      No encontramos canciones que coincidan con "{{ searchQuery }}".
    </p>

    <ul
      v-else
      class="divide-y divide-[#E6E2D8] dark:divide-[#2C353C] max-h-[55vh] sm:max-h-96 overflow-y-auto rounded-xl border border-[#E6E2D8] dark:border-[#2C353C]"
    >
      <li v-for="entry in visibleTracks" :key="entry.track.id">
        <label
          class="flex items-center gap-2.5 sm:gap-3.5 px-3 sm:px-4 py-3 cursor-pointer hover:bg-[#F8F7F4] dark:hover:bg-[#21282E] transition-colors"
          :class="{ 'opacity-60 cursor-not-allowed': disabled }"
        >
          <input
            type="checkbox"
            class="w-5 h-5 accent-[#1D7A4E] rounded cursor-pointer shrink-0"
            :checked="selectedSet.has(entry.track.id)"
            :disabled="disabled"
            @change="emit('toggle', entry.track.id)"
          />

          <span class="text-xs sm:text-sm tabular-nums text-[#7D8781] dark:text-[#7E8A84] w-5 sm:w-7 text-right shrink-0">
            {{ entry.originalIndex }}
          </span>

          <div class="min-w-0 flex-1">
            <p class="font-medium text-sm sm:text-base text-[#1F2421] dark:text-[#EDEFEB] truncate">
              {{ entry.track.title }}
            </p>
            <p class="text-description !text-xs sm:!text-sm truncate">
              {{ entry.track.artist }}
            </p>
          </div>

          <span class="text-description tabular-nums !text-xs sm:!text-sm shrink-0">
            {{ formatDuration(entry.track.durationMs) }}
          </span>
        </label>
      </li>
    </ul>

    <div v-if="remainingCount > 0" class="flex justify-center">
      <button type="button" class="btn-secondary w-full sm:w-auto" @click="showMoreTracks">
        Mostrar {{ Math.min(50, remainingCount) }} más ({{ remainingCount }} restantes)
      </button>
    </div>
  </section>
</template>
