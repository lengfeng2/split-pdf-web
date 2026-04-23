<template>
  <div 
    class="upload-area"
    :class="{ dragover: isDragover }"
    @click="triggerFileInput"
    @dragenter="handleDragEnter"
    @dragleave="handleDragLeave"
    @dragover="handleDragOver"
    @drop="handleDrop"
  >
    <input
      ref="fileInputRef"
      type="file"
      :accept="accept"
      :multiple="multiple"
      class="hidden-input"
      @change="handleFileSelect"
    />
    <div class="upload-icon">{{ icon }}</div>
    <div class="upload-text">{{ text }}</div>
    <div class="upload-hint">{{ hint }}</div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

interface Props {
  accept?: string
  multiple?: boolean
  icon?: string
  text?: string
  hint?: string
}

const props = withDefaults(defineProps<Props>(), {
  accept: '.pdf',
  multiple: true,
  icon: '📁',
  text: '点击或拖拽文件到此处上传',
  hint: '支持 PDF 格式文件'
})

const emit = defineEmits<{
  (e: 'files-selected', files: File[]): void
}>()

const fileInputRef = ref<HTMLInputElement | null>(null)
const isDragover = ref(false)

function triggerFileInput() {
  fileInputRef.value?.click()
}

function handleDragEnter(e: DragEvent) {
  e.preventDefault()
  e.stopPropagation()
  isDragover.value = true
}

function handleDragLeave(e: DragEvent) {
  e.preventDefault()
  e.stopPropagation()
  isDragover.value = false
}

function handleDragOver(e: DragEvent) {
  e.preventDefault()
  e.stopPropagation()
}

function handleDrop(e: DragEvent) {
  e.preventDefault()
  e.stopPropagation()
  isDragover.value = false
  
  const files = Array.from(e.dataTransfer?.files || [])
  const pdfFiles = files.filter(file => file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'))
  
  if (pdfFiles.length > 0) {
    emit('files-selected', pdfFiles)
  }
}

function handleFileSelect(e: Event) {
  const input = e.target as HTMLInputElement
  const files = Array.from(input.files || [])
  
  if (files.length > 0) {
    emit('files-selected', files)
  }
  
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
}
</script>

<style scoped>
.upload-area {
  border: 2px dashed var(--border-color);
  border-radius: 12px;
  padding: 60px 40px;
  text-align: center;
  background-color: var(--white-color);
  transition: all var(--transition-normal);
  cursor: pointer;
}

.upload-area:hover,
.upload-area.dragover {
  border-color: var(--primary-color);
  background-color: var(--primary-light-color);
}

.upload-area.dragover {
  transform: scale(1.02);
}

.hidden-input {
  display: none;
}

.upload-icon {
  font-size: 64px;
  margin-bottom: 20px;
  color: var(--primary-color);
}

.upload-text {
  font-size: 18px;
  font-weight: 500;
  color: var(--text-color);
  margin-bottom: 8px;
}

.upload-hint {
  font-size: 14px;
  color: var(--text-placeholder-color);
}
</style>
