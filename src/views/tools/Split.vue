<template>
  <div class="split-page">
    <div class="page-header">
      <h1 class="page-title">PDF拆分</h1>
      <p class="page-description">将PDF文件按页码或范围拆分成多个文件</p>
    </div>

    <div class="page-content">
      <div class="upload-section" v-if="!selectedFile">
        <FileUploader
          text="点击或拖拽PDF文件到此处"
          hint="仅支持单个PDF文件"
          :multiple="false"
          @files-selected="handleFileSelected"
        />
      </div>

      <div class="file-section" v-else>
        <div class="selected-file">
          <div class="file-info">
            <div class="file-icon">📄</div>
            <div class="file-details">
              <h3>{{ selectedFile.name }}</h3>
              <p>{{ formatFileSize(selectedFile.size) }}</p>
              <p class="page-count">共 {{ pageCount }} 页</p>
            </div>
          </div>
          <button class="btn btn-secondary" @click="reset">
            更换文件
          </button>
        </div>

        <div class="split-options">
          <h3 class="options-title">拆分方式</h3>
          
          <div class="split-methods">
            <div 
              class="method-card"
              :class="{ active: splitMethod === 'range' }"
              @click="splitMethod = 'range'"
            >
              <div class="method-icon">🔢</div>
              <h4>按页码范围</h4>
              <p>指定页码范围进行拆分</p>
            </div>
            
            <div 
              class="method-card"
              :class="{ active: splitMethod === 'every' }"
              @click="splitMethod = 'every'"
            >
              <div class="method-icon">📑</div>
              <h4>每页一个文件</h4>
              <p>将每一页拆分为单独文件</p>
            </div>
            
            <div 
              class="method-card"
              :class="{ active: splitMethod === 'interval' }"
              @click="splitMethod = 'interval'"
            >
              <div class="method-icon">📊</div>
              <h4>按间隔拆分</h4>
              <p>每N页拆分为一个文件</p>
            </div>
          </div>

          <div class="range-input" v-if="splitMethod === 'range'">
            <label>输入页码范围（用逗号分隔多个范围）</label>
            <input 
              v-model="pageRanges"
              type="text"
              placeholder="例如: 1-3,5,7-9"
              class="range-input-field"
            />
            <p class="input-hint">
              示例："1-3" 表示第1到第3页；"1,3,5" 表示第1、3、5页
            </p>
          </div>

          <div class="interval-input" v-if="splitMethod === 'interval'">
            <label>每N页拆分为一个文件</label>
            <input 
              v-model.number="interval"
              type="number"
              min="1"
              :max="pageCount"
              class="interval-input-field"
            />
            <p class="input-hint">
              例如：输入2表示每2页拆分为一个文件
            </p>
          </div>
        </div>

        <div class="action-section">
          <button 
            class="btn btn-primary btn-lg"
            :disabled="!canSplit || isProcessing"
            @click="splitPDF"
          >
            <span v-if="isProcessing">
              <span class="loading-spinner"></span>
              拆分中...
            </span>
            <span v-else>拆分PDF文件</span>
          </button>
        </div>
      </div>

      <div class="result-section" v-if="splitResults.length > 0">
        <div class="section-header">
          <h2>拆分结果</h2>
          <p>共生成 {{ splitResults.length }} 个文件</p>
        </div>
        
        <div class="result-list">
          <div 
            v-for="(result, index) in splitResults" 
            :key="index"
            class="result-item"
          >
            <div class="result-info">
              <div class="result-icon">📄</div>
              <div class="result-details">
                <h4>{{ result.name }}</h4>
                <p>页码: {{ result.pages }}</p>
                <p class="result-size">{{ formatFileSize(result.size) }}</p>
              </div>
            </div>
            <button 
              class="btn btn-primary btn-sm"
              @click="downloadResult(index)"
            >
              下载
            </button>
          </div>
        </div>

        <div class="batch-actions">
          <button 
            class="btn btn-primary"
            @click="downloadAllAsZip"
          >
            📦 下载全部（ZIP）
          </button>
          <button class="btn btn-secondary" @click="reset">
            重新开始
          </button>
        </div>
      </div>
    </div>

    <ProcessingIndicator
      :visible="isProcessing"
      title="正在拆分PDF文件"
      description="请稍候，正在处理您的文件..."
      :show-progress="true"
      :progress="progress"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { PDFDocument } from 'pdf-lib'
import { saveAs } from 'file-saver'
import JSZip from 'jszip'
import FileUploader from '@/components/common/FileUploader.vue'
import ProcessingIndicator from '@/components/common/ProcessingIndicator.vue'
import { usePDFStore } from '@/stores/pdfStore'

const pdfStore = usePDFStore()

interface SelectedFile {
  name: string
  size: number
  file: File
}

interface SplitResult {
  name: string
  pages: string
  size: number
  blob: Blob
}

const selectedFile = ref<SelectedFile | null>(null)
const pageCount = ref(0)
const splitMethod = ref<'range' | 'every' | 'interval'>('range')
const pageRanges = ref('')
const interval = ref(2)
const isProcessing = ref(false)
const progress = ref(0)
const splitResults = ref<SplitResult[]>([])
let pdfDoc: PDFDocument | null = null

const canSplit = computed(() => {
  if (splitMethod.value === 'range') {
    return pageRanges.value.trim() !== ''
  }
  return true
})

onMounted(() => {
  pdfStore.loadHistoryFromStorage()
})

async function handleFileSelected(files: File[]) {
  if (files.length === 0) return
  
  const file = files[0]
  selectedFile.value = {
    name: file.name,
    size: file.size,
    file
  }

  try {
    const arrayBuffer = await file.arrayBuffer()
    pdfDoc = await PDFDocument.load(arrayBuffer)
    pageCount.value = pdfDoc.getPageCount()
  } catch (error) {
    console.error('加载PDF失败:', error)
  }
}

function parsePageRanges(input: string): number[][] {
  const ranges: number[][] = []
  const parts = input.split(',').map(p => p.trim())
  
  for (const part of parts) {
    if (part.includes('-')) {
      const [start, end] = part.split('-').map(n => parseInt(n.trim()))
      if (!isNaN(start) && !isNaN(end) && start <= end && start >= 1 && end <= pageCount.value) {
        ranges.push([start, end])
      }
    } else {
      const page = parseInt(part)
      if (!isNaN(page) && page >= 1 && page <= pageCount.value) {
        ranges.push([page, page])
      }
    }
  }
  
  return ranges
}

async function splitPDF() {
  if (!pdfDoc || !selectedFile.value) return

  isProcessing.value = true
  progress.value = 0
  splitResults.value = []

  try {
    const baseName = selectedFile.value.name.replace('.pdf', '')
    let ranges: number[][] = []

    if (splitMethod.value === 'range') {
      ranges = parsePageRanges(pageRanges.value)
    } else if (splitMethod.value === 'every') {
      for (let i = 1; i <= pageCount.value; i++) {
        ranges.push([i, i])
      }
    } else if (splitMethod.value === 'interval') {
      for (let i = 1; i <= pageCount.value; i += interval.value) {
        const end = Math.min(i + interval.value - 1, pageCount.value)
        ranges.push([i, end])
      }
    }

    const totalRanges = ranges.length

    for (let i = 0; i < totalRanges; i++) {
      const [start, end] = ranges[i]
      const newPdf = await PDFDocument.create()
      
      const pageIndices: number[] = []
      for (let p = start; p <= end; p++) {
        pageIndices.push(p - 1)
      }

      const copiedPages = await newPdf.copyPages(pdfDoc, pageIndices)
      for (const page of copiedPages) {
        newPdf.addPage(page)
      }

      const pdfBytes = await newPdf.save()
      const blob = new Blob([pdfBytes], { type: 'application/pdf' })
      
      const fileName = totalRanges > 1 
        ? `${baseName}_part${i + 1}_pages${start}-${end}.pdf`
        : `${baseName}_pages${start}-${end}.pdf`

      splitResults.value.push({
        name: fileName,
        pages: start === end ? `第${start}页` : `第${start}-${end}页`,
        size: blob.size,
        blob
      })

      progress.value = Math.round(((i + 1) / totalRanges) * 100)
    }

    pdfStore.addToHistory({
      action: 'PDF拆分',
      fileName: selectedFile.value.name,
      status: 'success',
      fileSize: selectedFile.value.size
    })
  } catch (error) {
    console.error('拆分失败:', error)
    pdfStore.addToHistory({
      action: 'PDF拆分',
      fileName: selectedFile.value?.name || '未知',
      status: 'error'
    })
  } finally {
    isProcessing.value = false
  }
}

function downloadResult(index: number) {
  const result = splitResults.value[index]
  if (result) {
    saveAs(result.blob, result.name)
  }
}

async function downloadAllAsZip() {
  const zip = new JSZip()
  
  for (const result of splitResults.value) {
    zip.file(result.name, result.blob)
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' })
  saveAs(zipBlob, `split_results_${Date.now()}.zip`)
}

function reset() {
  selectedFile.value = null
  pageCount.value = 0
  splitMethod.value = 'range'
  pageRanges.value = ''
  interval.value = 2
  splitResults.value = []
  progress.value = 0
  pdfDoc = null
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
.split-page {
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

.selected-file {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  background: var(--primary-light-color);
  border-radius: 8px;
  margin-bottom: 24px;
}

.selected-file .file-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.selected-file .file-icon {
  font-size: 32px;
}

.selected-file .file-details h3 {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 2px;
}

.selected-file .file-details p {
  font-size: 13px;
  color: var(--text-secondary-color);
}

.selected-file .page-count {
  color: var(--primary-color);
  font-weight: 500;
}

.split-options {
  margin-bottom: 24px;
}

.options-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 16px;
}

.split-methods {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.method-card {
  padding: 20px;
  background: var(--white-color);
  border: 2px solid var(--border-light-color);
  border-radius: 8px;
  cursor: pointer;
  transition: all var(--transition-fast);
  text-align: center;
}

.method-card:hover {
  border-color: var(--primary-color);
  background: var(--primary-light-color);
}

.method-card.active {
  border-color: var(--primary-color);
  background: var(--primary-light-color);
}

.method-icon {
  font-size: 32px;
  margin-bottom: 12px;
}

.method-card h4 {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 4px;
}

.method-card p {
  font-size: 12px;
  color: var(--text-secondary-color);
}

.range-input,
.interval-input {
  padding: 20px;
  background: var(--bg-color);
  border-radius: 8px;
}

.range-input label,
.interval-input label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-color);
  margin-bottom: 8px;
}

.range-input-field,
.interval-input-field {
  width: 100%;
  padding: 12px 16px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  font-size: 14px;
  margin-bottom: 8px;
}

.range-input-field:focus,
.interval-input-field:focus {
  border-color: var(--primary-color);
  outline: none;
}

.input-hint {
  font-size: 12px;
  color: var(--text-placeholder-color);
}

.action-section {
  display: flex;
  justify-content: center;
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

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.section-header h2 {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-color);
}

.section-header p {
  font-size: 14px;
  color: var(--text-secondary-color);
}

.result-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 24px;
}

.result-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  background: var(--white-color);
  border-radius: 8px;
  border: 1px solid var(--border-light-color);
}

.result-item .result-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.result-item .result-icon {
  font-size: 24px;
}

.result-item .result-details h4 {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-color);
  margin-bottom: 2px;
}

.result-item .result-details p {
  font-size: 12px;
  color: var(--text-secondary-color);
}

.result-item .result-size {
  color: var(--primary-color);
  font-weight: 500;
}

.batch-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .page-content {
    padding: 20px;
  }
  
  .split-methods {
    grid-template-columns: 1fr;
  }
  
  .selected-file {
    flex-direction: column;
    gap: 12px;
    text-align: center;
  }
  
  .batch-actions {
    flex-direction: column;
  }
}
</style>
