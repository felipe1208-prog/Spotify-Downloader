<script setup>
import { computed } from 'vue'
import { Download, FolderOpen, PackageCheck } from 'lucide-vue-next'
import { sanitizeName } from '../../services/fileSystemService'

const props = defineProps({
  folderName: {
    type: String,
    default: ''
  },
  directoryName: {
    type: String,
    default: ''
  },
  canPickDirectory: {
    type: Boolean,
    default: true
  },
  selectedCount: {
    type: Number,
    default: 0
  },
  isDownloading: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:folderName', 'pick-directory', 'start-download'])

const cleanFolderPreview = computed(() =>
  sanitizeName(props.folderName, 'Descargas Spotify')
)
</script>

<template>
  <section class="surface-card space-y-5">
    <div class="space-y-1">
      <h2 class="title-secondary">Paso 3: Elige el nombre y dónde guardarla</h2>
      <p class="text-description">
        Crearemos automáticamente una carpeta con este nombre dentro de la ubicación que elijas.
      </p>
    </div>

    <div class="space-y-2">
      <label
        for="folder-name-input"
        class="block font-medium text-sm sm:text-base text-[#1F2421] dark:text-[#EDEFEB]"
      >
        Nombre de la carpeta
      </label>
      <input
        id="folder-name-input"
        type="text"
        class="input-field"
        :value="folderName"
        :disabled="isDownloading"
        placeholder="Ejemplo: Viaje en auto"
        @input="emit('update:folderName', $event.target.value)"
      />
    </div>

    <div
      v-if="canPickDirectory"
      class="p-4 rounded-xl bg-[#F8F7F4] dark:bg-[#121619] border border-[#E6E2D8] dark:border-[#2C353C] space-y-3"
    >
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="space-y-0.5 min-w-0">
          <p class="font-medium text-sm sm:text-base text-[#1F2421] dark:text-[#EDEFEB]">
            Ubicación en tu equipo o pendrive
          </p>
          <p class="text-description break-words">
            <template v-if="directoryName">
              Se creará y guardará en:
              <strong>{{ directoryName }} / {{ cleanFolderPreview }}</strong>
            </template>
            <template v-else>
              Aún no elegiste en qué carpeta o pendrive guardarla.
            </template>
          </p>
        </div>

        <button
          type="button"
          class="btn-secondary w-full sm:w-auto shrink-0"
          :disabled="isDownloading"
          @click="emit('pick-directory')"
        >
          <FolderOpen class="w-4 h-4" />
          <span>{{ directoryName ? 'Cambiar ubicación' : 'Elegir ubicación' }}</span>
        </button>
      </div>
    </div>

    <div
      v-else
      class="flex items-start gap-3 p-4 rounded-xl bg-[#F8F7F4] dark:bg-[#121619] border border-[#E6E2D8] dark:border-[#2C353C]"
    >
      <PackageCheck class="w-5 h-5 text-[#1D7A4E] dark:text-[#7FD1A6] shrink-0 mt-0.5" />
      <p class="text-description">
        En este dispositivo o navegador, tus canciones se descargarán juntas en un archivo
        <strong>{{ cleanFolderPreview }}.zip</strong> para que puedas abrirlo fácilmente.
      </p>
    </div>

    <div class="pt-1">
      <button
        type="button"
        class="btn-primary w-full sm:w-auto"
        :disabled="isDownloading || selectedCount === 0"
        @click="emit('start-download')"
      >
        <Download class="w-4 h-4" />
        <span>
          {{
            isDownloading
              ? 'Descargando canciones...'
              : `Descargar ${selectedCount} ${selectedCount === 1 ? 'canción' : 'canciones'}`
          }}
        </span>
      </button>
    </div>
  </section>
</template>
