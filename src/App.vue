<script setup>
import { RouterView } from 'vue-router'
import AppHeader from './components/layout/AppHeader.vue'
import AppFooter from './components/layout/AppFooter.vue'
</script>

<template>
  <div class="min-h-screen flex flex-col overflow-x-hidden">
    <AppHeader />

    <main class="flex-1 w-full max-w-4xl mx-auto px-3.5 sm:px-6 py-5 sm:py-8">
      <RouterView />
    </main>

    <AppFooter />
  </div>
</template>
