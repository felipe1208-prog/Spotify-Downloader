<script setup>
import { useRouter } from 'vue-router'
import { FolderCheck, Link2, Smartphone } from 'lucide-vue-next'

const router = useRouter()
</script>

<template>
  <div class="space-y-6">
    <div class="space-y-2">
      <h1 class="title-primary">¿Cómo usar el descargador?</h1>
      <p class="text-description">
        Sigue estos sencillos pasos para guardar tus canciones en menos de un minuto.
      </p>
    </div>

    <div class="space-y-4">
      <section class="surface-card flex items-start gap-4">
        <div
          class="w-10 h-10 rounded-xl bg-[#E3F1EA] text-[#145A38] dark:bg-[#1D3529] dark:text-[#7FD1A6] flex items-center justify-center shrink-0"
        >
          <Link2 class="w-5 h-5" />
        </div>
        <div class="space-y-1">
          <h2 class="title-secondary">1. Copia el enlace en Spotify</h2>
          <p class="text-description">
            Abre Spotify en tu computadora o celular, busca la canción o playlist que quieras, toca
            los tres puntitos, elige <strong>Compartir</strong> y luego <strong>Copiar enlace</strong>.
          </p>
        </div>
      </section>

      <section class="surface-card flex items-start gap-4">
        <div
          class="w-10 h-10 rounded-xl bg-[#E3F1EA] text-[#145A38] dark:bg-[#1D3529] dark:text-[#7FD1A6] flex items-center justify-center shrink-0"
        >
          <FolderCheck class="w-5 h-5" />
        </div>
        <div class="space-y-1">
          <h2 class="title-secondary">2. Elige el nombre y tu pendrive o carpeta</h2>
          <p class="text-description">
            En computadora (Chrome o Edge), puedes elegir directamente tu memoria USB (pendrive) o
            una carpeta de tu equipo y escribir el nombre que prefieras para mantener todo ordenado.
          </p>
        </div>
      </section>

      <section class="surface-card flex items-start gap-4">
        <div
          class="w-10 h-10 rounded-xl bg-[#E3F1EA] text-[#145A38] dark:bg-[#1D3529] dark:text-[#7FD1A6] flex items-center justify-center shrink-0"
        >
          <Smartphone class="w-5 h-5" />
        </div>
        <div class="space-y-1">
          <h2 class="title-secondary">3. ¿Usas celular o Safari?</h2>
          <p class="text-description">
            Si tu teléfono o navegador no permite elegir una carpeta directa, la aplicación juntará
            todas tus canciones en un único archivo <strong>.zip</strong> con el nombre de tu
            carpeta para que lo guardes en Descargas.
          </p>
        </div>
      </section>
    </div>

    <div>
      <button type="button" class="btn-primary" @click="router.push('/')">
        Volver al inicio
      </button>
    </div>
  </div>
</template>
