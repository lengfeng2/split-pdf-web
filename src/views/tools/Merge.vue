<template>
  <div class="merge-page">
    <div class="page-header">
      <h1 class="page-title">PDF合并</h1>
      <p class="page-description">将多个PDF文件按顺序合并成一个文件</p>
    </div>

    <div class="page-content">
      <div class="upload-section" v-if="files.length === 0">
        <FileUploader
          text="点击或拖拽PDF文件到此处"
          hint="支持上传多个PDF文件，将按上传顺序合并"
          multiple
          @files-selected="handleFilesSelected"
        />
      </div>

      <div class="files-section" v-else>
        <div class="section-header">
          <h2>文件列表</h2>
          <p class="section-hint">拖拽或使用上下按钮调整文件顺序，合并后按此顺序排列</p>
        </div>
        
        <FileList
          :files="files"
          :draggable="true"
          :show-order="true"
          @remove="removeFile"
          @move-up="moveFileUp"
          @move-down="moveFileDown"
          @clear-all="clearAllFiles"
        />

        <div class="action-section">
          <button class="btn btn-secondary" @click="addMoreFiles">
            + 添加更多文件
          </button>
          <button 
            class="btn btn-primary btn-lg"
            :disabled="files.length < 2 || isProcessing"
            @click="mergePDFs"
          >
            <span v-if="isProcessing">
              <span class="loading-spinner"></span>
              合并中...
            </span>
            <span v-else>合并PDF文件</span>
          </button>
        </div>
      </div>

      <div class="result-section" v-if="mergedFile">
        <div class="section-header">
          <h2>合并结果</h2>
        </div>
        <div class="result-card">
          <div class="result-info">
            <div class="result-icon">✅</div>
            <div class="result-details">
              <h3>{{ mergedFile.name }}</h3>
              <p>合并完成！共 {{ files.length }} 个文件</p>
              <p class="result-size">文件大小: {{ formatFileSize(mergedFile.size) }}</p>
            </div>
          </div>
          <div class="result-actions">
            <button class="btn btn-primary" @click="downloadResult">
              💾 下载文件
            </button>
            <button class="btn btn-secondary" @click="reset">
              重新开始
            </button>
          </div>
        </div>
      </div>
    </div>

    <ProcessingIndicator
      :visible="isProcessing"
      title="正在合并PDF文件"
      :description="'正在合并 ' + files.length + ' 个PDF文件...'"
      :show-progress="true"
      :progress="progress"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { PDFDocument } from 'pdf-lib'
import { saveAs } from 'file-saver'
import FileUploader from '@/components/common/FileUploader.vue'
import FileList from '@/components/common/FileList.vue'
import ProcessingIndicator from '@/components/common/ProcessingIndicator.vue'
import { usePDFStore } from '@/stores/pdfStore'

const pdfStore = usePDFStore()

interface UploadedFile {
  id: string
  name: string
  size: number
  file: File
  arrayBuffer?: ArrayBuffer
}

const files = ref<UploadedFile[]>([])
const isProcessing = ref(false)
const progress = ref(0)
const mergedFile = ref<{ name: string; size: number; blob: Blob } | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)

onMounted(() => {
  pdfStore.loadHistoryFromStorage()
})

function handleFilesSelected(selectedFiles: File[]) {
  const newFiles: UploadedFile[] = selectedFiles.map((file, index) => ({
    id: Date.now().toString() + index,
    name: file.name,
    size: file.size,
    file
  }))
  files.value = [...files.value, ...newFiles]
}

function removeFile(index: number) {
  files.value.splice(index, 1)
}

function moveFileUp(index: number) {
  if (index > 0) {
    const temp = files.value[index]
    files.value[index] = files.value[index - 1]
    files.value[index - 1] = temp
  }
}

function moveFileDown(index: number) {
  if (index < files.value.length - 1) {
    const temp = files.value[index]
    files.value[index] = files.value[index + 1]
    files.value[index + 1] = temp
  }
}

function clearAllFiles() {
  files.value = []
}

function addMoreFiles() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.pdf'
  input.multiple = true
  input.onchange = (e) => {
    const target = e.target as HTMLInputElement
    if (target.files) {
      handleFilesSelected(Array.from(target.files))
    }
  }
  input.click()
}

async function mergePDFs() {
  if (files.value.length < 2) return

  isProcessing.value = true
  progress.value = 0

  try {
    const mergedPdf = await PDFDocument.create()
    const totalFiles = files.value.length

    for (let i = 0; i < totalFiles; i++) {
      const file = files.value[i]
      const arrayBuffer = await file.file.arrayBuffer()
      const pdf = await PDFDocument.load(arrayBuffer)
      const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices())
      
      for (const page of copiedPages) {
        mergedPdf.addPage(page)
      }

      progress.value = Math.round(((i + 1) / totalFiles) * 100)
    }

    const mergedPdfBytes = await mergedPdf.save()
    const blob = new Blob([mergedPdfBytes], { type: 'application/pdf' })
    
    mergedFile.value = {
      name: `merged_${Date.now()}.pdf`,
      size: blob.size,
      blob
    }

    pdfStore.addToHistory({
      action: 'PDF合并',
      fileName: mergedFile.value.name,
      status: 'success',
      fileSize: mergedFile.value.size
    })
  } catch (error) {
    console.error('合并失败:', error)
    pdfStore.addToHistory({
      action: 'PDF合并',
      fileName: '合并失败',
      status: 'error'
    })
  } finally {
    isProcessing.value = false
  }
}

function downloadResult() {
  if (mergedFile.value) {
    saveAs(mergedFile.value.blob, mergedFile.value.name)
  }
}

function reset() {
  files.value = []
  mergedFile.value = null
  progress.value = 0
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}
</script>

<style scoped>
.merge-page {
  max-width: 900px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 32px;
}

.page-title {
  font-size: 28px;
  font-weight: 700;
  color: var(--text-color);
  margin-bottom: 8px;
}

.page-description {
  font-size: 16px;
  color: var(--text-secondary-color);
}

.page-content {
  background: var(--white-color);
  border-radius: 12px;
  padding: 32px;
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--border-light-color);
}

.section-header {
  margin-bottom: 20px;
}

.section-header h2 {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 4px;
}

.section-hint {
  font-size: 13px;
  color: var(--text-placeholder-color);
}

.action-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid var(--border-light-color);
}

.loading-spinner {
  display: inline-block;
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-right: 8px;
  vertical-align: middle;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.result-section {
  margin-top: 32px;
}

.result-card {
  background: linear-gradient(135deg, var(--primary-light-color), #ecf5ff);
  border-radius: 12px;
  padding: 24px;
  border: 1px solid var(--primary-color);
}

.result-info {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}

.result-icon {
  font-size: 48px;
}

.result-details h3 {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 4px;
}

.result-details p {
  font-size: 14px;
  color: var(--text-secondary-color);
}

.result-size {
  font-weight: 500;
  color: var(--primary-color) !important;
}

.result-actions {
  display: flex;
  gap: 12px;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .page-content {
    padding: 20px;
  }
  
  .action-section {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }
  
  .result-actions {
    flex-direction: column;
  }
}
</style>
