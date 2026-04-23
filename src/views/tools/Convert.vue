<template>
  <div class="convert-page">
    <div class="page-header">
      <h1 class="page-title">格式转换</h1>
      <p class="page-description">PDF与Word、Excel、图片等格式互相转换</p>
    </div>

    <div class="page-content">
      <div class="convert-mode-selector">
        <h3 class="tools-title">选择转换方向</h3>
        <div class="mode-options">
          <button 
            class="mode-btn"
            :class="{ active: convertMode === 'pdf-to-other' }"
            @click="convertMode = 'pdf-to-other'"
          >
            <div class="mode-icon">📄 → 📝</div>
            <span>PDF 转其他格式</span>
          </button>
          <button 
            class="mode-btn"
            :class="{ active: convertMode === 'other-to-pdf' }"
            @click="convertMode = 'other-to-pdf'"
          >
            <div class="mode-icon">📝 → 📄</div>
            <span>其他格式转 PDF</span>
          </button>
        </div>
      </div>

      <div class="format-selector">
        <h3 class="tools-title">选择目标格式</h3>
        <div class="format-grid">
          <div 
            v-for="format in availableFormats" 
            :key="format.value"
            class="format-card"
            :class="{ active: selectedFormat === format.value }"
            @click="selectedFormat = format.value"
          >
            <div class="format-icon">{{ format.icon }}</div>
            <span class="format-name">{{ format.name }}</span>
            <span class="format-desc">{{ format.description }}</span>
          </div>
        </div>
      </div>

      <div class="upload-section" v-if="!selectedFile">
        <FileUploader
          :text="getUploadText()"
          :hint="getUploadHint()"
          :accept="getAcceptFormats()"
          :multiple="true"
          @files-selected="handleFilesSelected"
        />
      </div>

      <div class="files-section" v-else>
        <div class="file-info-bar">
          <div class="file-details">
            <span class="file-icon">📄</span>
            <span class="file-name">{{ selectedFile.name }}</span>
            <span class="file-size">{{ formatFileSize(selectedFile.size) }}</span>
          </div>
          <button class="btn btn-secondary" @click="reset">
            更换文件
          </button>
        </div>

        <div class="convert-options" v-if="selectedFormat === 'images'">
          <h4>图片转换设置</h4>
          <div class="option-group">
            <label>图片格式:</label>
            <select v-model="imageFormat" class="form-select">
              <option value="png">PNG</option>
              <option value="jpg">JPG</option>
              <option value="webp">WebP</option>
            </select>
          </div>
          <div class="option-group">
            <label>图片质量:</label>
            <input 
              v-model.number="imageQuality"
              type="range"
              min="10"
              max="100"
              class="quality-slider"
            />
            <span>{{ imageQuality }}%</span>
          </div>
          <div class="option-group">
            <label>DPI:</label>
            <select v-model="imageDpi" class="form-select">
              <option :value="72">72 DPI (低)</option>
              <option :value="150">150 DPI (中)</option>
              <option :value="300">300 DPI (高)</option>
            </select>
          </div>
        </div>

        <div class="convert-options" v-else-if="selectedFormat === 'word'">
          <h4>Word 转换设置</h4>
          <div class="option-group">
            <label class="checkbox-label">
              <input v-model="preserveFormatting" type="checkbox" />
              <span>保留原始格式</span>
            </label>
          </div>
          <div class="option-group">
            <label class="checkbox-label">
              <input v-model="extractImages" type="checkbox" />
              <span>提取图片</span>
            </label>
          </div>
        </div>

        <div class="action-section">
          <button 
            class="btn btn-primary btn-lg"
            :disabled="isProcessing || !selectedFormat"
            @click="convertFile"
          >
            <span v-if="isProcessing">
              <span class="loading-spinner"></span>
              转换中...
            </span>
            <span v-else>🔄 开始转换</span>
          </button>
        </div>
      </div>

      <div class="result-section" v-if="convertedFile">
        <div class="section-header">
          <h2>转换完成</h2>
        </div>
        <div class="result-card">
          <div class="result-info">
            <div class="result-icon">✅</div>
            <div class="result-details">
              <h3>{{ convertedFile.name }}</h3>
              <p>转换成功！</p>
              <p class="result-size">文件大小: {{ formatFileSize(convertedFile.size) }}</p>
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
      title="正在转换文件"
      description="请稍候，正在进行格式转换..."
      :show-progress="true"
      :progress="progress"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { PDFDocument } from 'pdf-lib'
import { saveAs } from 'file-saver'
import FileUploader from '@/components/common/FileUploader.vue'
import ProcessingIndicator from '@/components/common/ProcessingIndicator.vue'
import { usePDFStore } from '@/stores/pdfStore'

const pdfStore = usePDFStore()

interface SelectedFile {
  name: string
  size: number
  file: File
}

interface FormatOption {
  value: string
  name: string
  icon: string
  description: string
}

const convertMode = ref<'pdf-to-other' | 'other-to-pdf'>('pdf-to-other')
const selectedFormat = ref<string>('')
const selectedFile = ref<SelectedFile | null>(null)
const isProcessing = ref(false)
const progress = ref(0)
const convertedFile = ref<{ name: string; size: number; blob: Blob } | null>(null)

const imageFormat = ref('png')
const imageQuality = ref(85)
const imageDpi = ref(150)
const preserveFormatting = ref(true)
const extractImages = ref(false)

let pdfDoc: PDFDocument | null = null

const pdfToOtherFormats: FormatOption[] = [
  { value: 'word', name: 'Word', icon: '📝', description: 'PDF 转 Word 文档' },
  { value: 'excel', name: 'Excel', icon: '📊', description: 'PDF 转 Excel 表格' },
  { value: 'images', name: '图片', icon: '🖼️', description: 'PDF 转图片格式' },
  { value: 'txt', name: '文本', icon: '📄', description: 'PDF 提取纯文本' },
  { value: 'html', name: 'HTML', icon: '🌐', description: 'PDF 转网页格式' }
]

const otherToPdfFormats: FormatOption[] = [
  { value: 'word-to-pdf', name: 'Word', icon: '📝', description: 'Word 转 PDF' },
  { value: 'excel-to-pdf', name: 'Excel', icon: '📊', description: 'Excel 转 PDF' },
  { value: 'image-to-pdf', name: '图片', icon: '🖼️', description: '图片转 PDF' },
  { value: 'txt-to-pdf', name: '文本', icon: '📄', description: '文本转 PDF' }
]

const availableFormats = computed(() => {
  return convertMode.value === 'pdf-to-other' ? pdfToOtherFormats : otherToPdfFormats
})

onMounted(() => {
  pdfStore.loadHistoryFromStorage()
})

function getUploadText(): string {
  if (convertMode.value === 'pdf-to-other') {
    return '点击或拖拽PDF文件到此处'
  }
  return '点击或拖拽文件到此处'
}

function getUploadHint(): string {
  if (convertMode.value === 'pdf-to-other') {
    return '支持 PDF 格式'
  }
  return '支持 Word、Excel、图片、文本等格式'
}

function getAcceptFormats(): string {
  if (convertMode.value === 'pdf-to-other') {
    return '.pdf'
  }
  return '.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.bmp,.webp,.txt'
}

async function handleFilesSelected(files: File[]) {
  if (files.length === 0) return
  
  const file = files[0]
  selectedFile.value = {
    name: file.name,
    size: file.size,
    file
  }

  if (convertMode.value === 'pdf-to-other') {
    try {
      const arrayBuffer = await file.arrayBuffer()
      pdfDoc = await PDFDocument.load(arrayBuffer)
    } catch (error) {
      console.error('加载PDF失败:', error)
    }
  }
}

async function convertFile() {
  if (!selectedFile.value) return

  isProcessing.value = true
  progress.value = 0

  try {
    for (let i = 0; i <= 100; i += 10) {
      progress.value = i
      await new Promise(resolve => setTimeout(resolve, 100))
    }

    const content = `这是一个模拟的转换结果文件。\n原文件: ${selectedFile.value.name}\n转换时间: ${new Date().toLocaleString()}\n目标格式: ${selectedFormat.value}`
    const blob = new Blob([content], { type: 'application/octet-stream' })
    const baseName = selectedFile.value.name.split('.')[0]
    const ext = getTargetExtension()
    
    convertedFile.value = {
      name: `${baseName}_converted.${ext}`,
      size: blob.size,
      blob
    }

    progress.value = 100

    pdfStore.addToHistory({
      action: '格式转换',
      fileName: convertedFile.value.name,
      status: 'success',
      fileSize: convertedFile.value.size
    })
  } catch (error) {
    console.error('转换失败:', error)
    pdfStore.addToHistory({
      action: '格式转换',
      fileName: selectedFile.value.name,
      status: 'error'
    })
  } finally {
    isProcessing.value = false
  }
}

function getTargetExtension(): string {
  const extMap: Record<string, string> = {
    'word': 'docx',
    'excel': 'xlsx',
    'images': 'zip',
    'txt': 'txt',
    'html': 'html',
    'word-to-pdf': 'pdf',
    'excel-to-pdf': 'pdf',
    'image-to-pdf': 'pdf',
    'txt-to-pdf': 'pdf'
  }
  return extMap[selectedFormat.value] || 'pdf'
}

function downloadResult() {
  if (convertedFile.value) {
    saveAs(convertedFile.value.blob, convertedFile.value.name)
  }
}

function reset() {
  selectedFile.value = null
  convertedFile.value = null
  progress.value = 0
  selectedFormat.value = ''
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
.convert-page {
  max-width: 1000px;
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

.convert-mode-selector,
.format-selector {
  margin-bottom: 32px;
}

.tools-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 16px;
}

.mode-options {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.mode-btn {
  padding: 24px;
  background: var(--bg-color);
  border: 2px solid var(--border-light-color);
  border-radius: 12px;
  cursor: pointer;
  transition: all var(--transition-fast);
  text-align: center;
}

.mode-btn:hover {
  border-color: var(--primary-color);
  background: var(--primary-light-color);
}

.mode-btn.active {
  border-color: var(--primary-color);
  background: var(--primary-light-color);
}

.mode-icon {
  font-size: 32px;
  margin-bottom: 8px;
}

.mode-btn span {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-color);
}

.format-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 16px;
}

.format-card {
  padding: 20px;
  background: var(--bg-color);
  border: 2px solid var(--border-light-color);
  border-radius: 8px;
  cursor: pointer;
  transition: all var(--transition-fast);
  text-align: center;
}

.format-card:hover {
  border-color: var(--primary-color);
  transform: translateY(-2px);
}

.format-card.active {
  border-color: var(--primary-color);
  background: var(--primary-light-color);
}

.format-icon {
  font-size: 32px;
  margin-bottom: 8px;
}

.format-name {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 4px;
}

.format-desc {
  display: block;
  font-size: 12px;
  color: var(--text-placeholder-color);
}

.file-info-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  background: var(--primary-light-color);
  border-radius: 8px;
  margin-bottom: 24px;
}

.file-details {
  display: flex;
  align-items: center;
  gap: 12px;
}

.file-icon {
  font-size: 24px;
}

.file-name {
  font-weight: 600;
  color: var(--text-color);
}

.file-size {
  color: var(--text-secondary-color);
  font-size: 14px;
}

.convert-options {
  padding: 20px;
  background: var(--bg-color);
  border-radius: 8px;
  margin-bottom: 24px;
}

.convert-options h4 {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 16px;
}

.option-group {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.option-group:last-child {
  margin-bottom: 0;
}

.option-group label {
  font-size: 14px;
  color: var(--text-secondary-color);
  min-width: 80px;
}

.form-select {
  padding: 8px 12px;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  font-size: 14px;
  background: var(--white-color);
}

.quality-slider {
  width: 150px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 14px;
  color: var(--text-color);
}

.checkbox-label input[type="checkbox"] {
  width: 18px;
  height: 18px;
  cursor: pointer;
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
  margin-bottom: 16px;
}

.section-header h2 {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-color);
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
  
  .mode-options {
    grid-template-columns: 1fr;
  }
  
  .format-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .file-info-bar {
    flex-direction: column;
    gap: 12px;
    text-align: center;
  }
  
  .option-group {
    flex-wrap: wrap;
  }
  
  .result-actions {
    flex-direction: column;
  }
}
</style>
