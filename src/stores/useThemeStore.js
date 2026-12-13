import { ref } from 'vue'
import { defineStore } from 'pinia'

const STORAGE_KEY = 'spotify_downloader_theme'

export const useThemeStore = defineStore('theme', () => {
  const isDark = ref(false)

  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEY)
    isDark.value = saved === 'dark'
    applyThemeClass()
  }

  function toggleTheme() {
    isDark.value = !isDark.value
    localStorage.setItem(STORAGE_KEY, isDark.value ? 'dark' : 'light')
    applyThemeClass()
  }

  function applyThemeClass() {
    if (isDark.value) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }

  return {
    isDark,
    initTheme,
    toggleTheme
  }
})
