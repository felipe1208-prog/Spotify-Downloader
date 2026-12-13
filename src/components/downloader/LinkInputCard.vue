<script setup>
import { ref } from 'vue'
import { ClipboardPaste, Search, X } from 'lucide-vue-next'
import { useSpotifyValidation } from '../../composables/useSpotifyValidation'

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  isLoading: {
    type: Boolean,
    default: false
  },
  disabled: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue', 'analyze', 'clear'])

const { extractSpotifyUrl, validateSpotifyUrl } = useSpotifyValidation()
const localError = ref('')

async function handlePaste() {
  localError.value = ''
  try {
    const text = await navigator.clipboard.readText()
    if (text) {
      emit('update:modelValue', extractSpotifyUrl(text))
    }
  } catch {
    localError.value =
      'No pudimos leer el portapapeles automáticamente. Toca el cuadro y pega el enlace.'
  }
}

function handleInput(event) {
  localError.value = ''
  emit('update:modelValue', event.target.value)
}

function handleSubmit() {
  localError.value = ''
  const cleaned = extractSpotifyUrl(props.modelValue)
  if (cleaned !== props.modelValue) {
    emit('update:modelValue', cleaned)
  }

  const result = validateSpotifyUrl(cleaned)
  if (!result.valid) {
    localError.value = result.message
    return
  }
  emit('analyze')
}

function handleClear() {
  localError.value = ''
  emit('clear')
}
</script>

<template>
  <section class="surface-card space-y-4">
    <div class="space-y-1">
      <h2 class="title-secondary">Paso 1: Pega el enlace de Spotify</h2>
      <p class="text-description">
        Copia el enlace de una canción o playlist desde Spotify y pégalo aquí abajo.
      </p>
    </div>

    <form class="space-y-3" @submit.prevent="handleSubmit">
      <div class="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          inputmode="url"
          class="input-field flex-1"
          :value="modelValue"
          :disabled="disabled || isLoading"
          placeholder="https://open.spotify.com/playlist/..."
          aria-label="Enlace de Spotify"
          @input="handleInput"
        />

        <button
          type="button"
          class="btn-secondary w-full sm:w-auto shrink-0"
          :disabled="disabled || isLoading"
          @click="handlePaste"
        >
          <ClipboardPaste class="w-4 h-4" />
          <span>Pegar</span>
        </button>
      </div>

      <p v-if="localError" class="text-sm text-[#8B2626] dark:text-[#F4B4B4]">
        {{ localError }}
      </p>

      <div class="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 pt-1">
        <button
          type="submit"
          class="btn-primary w-full sm:w-auto"
          :disabled="disabled || isLoading"
        >
          <Search class="w-4 h-4" />
          <span>{{ isLoading ? 'Buscando canciones...' : 'Buscar canciones' }}</span>
        </button>

        <button
          v-if="modelValue"
          type="button"
          class="btn-secondary w-full sm:w-auto"
          :disabled="disabled || isLoading"
          @click="handleClear"
        >
          <X class="w-4 h-4" />
          <span>Limpiar</span>
        </button>
      </div>
    </form>
  </section>
</template>
