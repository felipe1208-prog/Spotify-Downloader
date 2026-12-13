<script setup>
import { useRouter } from 'vue-router'
import { ArrowRight, History, Trash2 } from 'lucide-vue-next'
import { useDownloadStore } from '../stores/useDownloadStore'
import EmptyState from '../components/common/EmptyState.vue'

const router = useRouter()
const store = useDownloadStore()

function openInDownloader(url) {
  store.loadFromHistory(url)
  router.push('/')
  store.analyzeLink()
}

function formatDate(isoString) {
  try {
    return new Intl.DateTimeFormat('es-ES', {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(new Date(isoString))
  } catch {
    return ''
  }
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="space-y-1">
        <h1 class="title-primary">Historial de descargas</h1>
        <p class="text-description">
          Aquí aparecen las últimas canciones y playlists que guardaste en este dispositivo.
        </p>
      </div>

      <button
        v-if="store.history.length > 0"
        type="button"
        class="btn-secondary w-full sm:w-auto shrink-0"
        @click="store.clearHistory()"
      >
        <Trash2 class="w-4 h-4" />
        <span>Borrar historial</span>
      </button>
    </div>

    <EmptyState
      v-if="store.history.length === 0"
      title="Todavía no hay descargas"
      description="Cuando descargues una canción o playlist desde el inicio, aparecerá guardada aquí para que puedas volver a usarla."
    >
      <template #icon>
        <History class="w-6 h-6" />
      </template>
      <template #action>
        <button type="button" class="btn-primary" @click="router.push('/')">
          Ir a descargar música
        </button>
      </template>
    </EmptyState>

    <ul v-else class="space-y-3">
      <li
        v-for="item in store.history"
        :key="item.url"
        class="surface-card flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div class="flex items-center gap-4 min-w-0">
          <img
            v-if="item.coverUrl"
            :src="item.coverUrl"
            :alt="item.title"
            class="w-16 h-16 rounded-xl object-cover border border-[#E6E2D8] dark:border-[#2C353C] shrink-0"
          />
          <div class="min-w-0 space-y-0.5">
            <h2 class="title-secondary truncate">{{ item.title }}</h2>
            <p class="text-description truncate">
              {{ item.author }} · {{ item.trackCount }}
              {{ item.trackCount === 1 ? 'canción' : 'canciones' }} · Carpeta:
              {{ item.folderName }}
            </p>
            <p class="text-description !text-xs">
              {{ formatDate(item.dateIso) }}
            </p>
          </div>
        </div>

        <button
          type="button"
          class="btn-secondary w-full sm:w-auto shrink-0"
          @click="openInDownloader(item.url)"
        >
          <span>Volver a abrir</span>
          <ArrowRight class="w-4 h-4" />
        </button>
      </li>
    </ul>
  </div>
</template>
