<script setup>
defineProps({
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  }
})
</script>

<template>
  <div class="surface-card text-center py-10 px-6 flex flex-col items-center gap-3">
    <div
      class="w-12 h-12 rounded-2xl bg-[#EFECE6] dark:bg-[#252D33] text-[#56615B] dark:text-[#A4B0AA] flex items-center justify-center"
    >
      <slot name="icon" />
    </div>
    <h2 class="title-secondary">{{ title }}</h2>
    <p class="text-description max-w-md">{{ description }}</p>
    <div v-if="$slots.action" class="mt-2">
      <slot name="action" />
    </div>
  </div>
</template>
