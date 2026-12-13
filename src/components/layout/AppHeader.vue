<script setup>
import { RouterLink, useRoute } from 'vue-router'
import { Music, History, HelpCircle, Sun, Moon } from 'lucide-vue-next'
import { useThemeStore } from '../../stores/useThemeStore'

const route = useRoute()
const themeStore = useThemeStore()

const navLinks = [
  { to: '/', label: 'Inicio', icon: Music },
  { to: '/historial', label: 'Historial', icon: History },
  { to: '/ayuda', label: 'Ayuda', icon: HelpCircle }
]
</script>

<template>
  <header
    class="sticky top-0 z-20 bg-[#F8F7F4]/95 dark:bg-[#121619]/95 backdrop-blur border-b border-[#E6E2D8] dark:border-[#2C353C]"
  >
    <div
      class="max-w-4xl mx-auto px-3.5 sm:px-6 py-2.5 sm:py-0 sm:h-16 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3"
    >
      <div class="flex items-center justify-between gap-2">
        <RouterLink
          to="/"
          class="flex items-center gap-2.5 min-w-0 text-[#1F2421] dark:text-[#EDEFEB]"
        >
          <span
            class="w-9 h-9 rounded-xl bg-[#1D7A4E] text-white flex items-center justify-center shrink-0"
          >
            <Music class="w-5 h-5" />
          </span>
          <span class="font-bold text-base sm:text-lg tracking-tight truncate">
            Descargador Pendrives
          </span>
        </RouterLink>

        <button
          type="button"
          class="btn-secondary !min-h-10 !px-3 sm:hidden shrink-0"
          :aria-label="themeStore.isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
          @click="themeStore.toggleTheme()"
        >
          <Sun v-if="themeStore.isDark" class="w-4 h-4" />
          <Moon v-else class="w-4 h-4" />
          <span>{{ themeStore.isDark ? 'Claro' : 'Oscuro' }}</span>
        </button>
      </div>

      <nav
        class="grid grid-cols-3 sm:flex sm:items-center gap-1.5 sm:gap-2"
        aria-label="Navegación principal"
      >
        <RouterLink
          v-for="item in navLinks"
          :key="item.to"
          :to="item.to"
          class="inline-flex items-center justify-center gap-1.5 min-h-10 px-2.5 sm:px-3 py-2 rounded-xl text-sm font-medium transition-colors"
          :class="
            route.path === item.to
              ? 'bg-[#E3F1EA] text-[#145A38] dark:bg-[#1D3529] dark:text-[#7FD1A6]'
              : 'text-[#56615B] dark:text-[#A4B0AA] hover:bg-[#EFECE6] dark:hover:bg-[#252D33]'
          "
        >
          <component :is="item.icon" class="w-4 h-4 shrink-0" />
          <span>{{ item.label }}</span>
        </RouterLink>

        <button
          type="button"
          class="btn-secondary !min-h-10 !px-3 hidden sm:inline-flex"
          :aria-label="themeStore.isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
          @click="themeStore.toggleTheme()"
        >
          <Sun v-if="themeStore.isDark" class="w-4 h-4" />
          <Moon v-else class="w-4 h-4" />
          <span>{{ themeStore.isDark ? 'Claro' : 'Oscuro' }}</span>
        </button>
      </nav>
    </div>
  </header>
</template>
