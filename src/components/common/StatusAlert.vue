<script setup>
import { AlertCircle, CheckCircle2, Info } from 'lucide-vue-next'

defineProps({
  type: {
    type: String,
    default: 'info'
  },
  message: {
    type: String,
    required: true
  }
})
</script>

<template>
  <div
    role="alert"
    class="flex items-start gap-3 p-4 rounded-xl border text-sm sm:text-base"
    :class="{
      'bg-[#FDF2F2] border-[#EAB8B8] text-[#8B2626] dark:bg-[#311C1C] dark:border-[#633232] dark:text-[#F4B4B4]':
        type === 'error',
      'bg-[#EEF7F2] border-[#B6DEC9] text-[#145A38] dark:bg-[#192F24] dark:border-[#2B533F] dark:text-[#98DFBA]':
        type === 'success',
      'bg-[#F2F4F7] border-[#D3D9E0] text-[#334155] dark:bg-[#1F272E] dark:border-[#34414C] dark:text-[#CBD5E1]':
        type === 'info'
    }"
  >
    <AlertCircle v-if="type === 'error'" class="w-5 h-5 shrink-0 mt-0.5" />
    <CheckCircle2 v-else-if="type === 'success'" class="w-5 h-5 shrink-0 mt-0.5" />
    <Info v-else class="w-5 h-5 shrink-0 mt-0.5" />
    <p class="leading-relaxed">{{ message }}</p>
  </div>
</template>
