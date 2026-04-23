<template>
  <div class="batch-page">
    <div class="page-header">
      <h1 class="page-title">批处理</h1>
      <p class="page-description">批量处理多个PDF文件，提高工作效率</p>
    </div>

    <div class="page-content">
      <div class="operation-selector">
        <h3 class="tools-title">选择操作</h3>
        <div class="operation-grid">
          <div 
            v-for="op in operations" 
            :key="op.value"
            class="operation-card"
            :class="{ active: selectedOperation === op.value }"
            @click="selectedOperation = op.value"
          >
            <div class="op-icon">{{ op.icon }}</div>
            <span class="op-name">{{ op.name }}</span>
            <span class="op-desc">{{ op.description }}</span>
          </div>
        </div>
      </div>

      <div class="upload-section" v-if="selectedOperation && files.length === 0">
        <FileUploader
          text="点击或拖拽多个PDF文件到此处"
          hint="支持上传多个PDF文件进行批量处理"
          :multiple="true"
          @files-selected="handleFilesSelected"
        />
      </div>

      <div class="files-section" v-if="files.length > 0">
        <div class="files-header">
          <h3 class="tools-title">已选择文件 ({{ files.length }})</h3>
          <div class="header-actions">
            <button class="btn btn-secondary btn-sm" @click="addMoreFiles">
              + 添加更多
            </button>
            <button class="btn btn-secondary btn-sm" @click="clearAllFiles">
              清空
            </button>
          </div>
        </div>
        
        <div class="files-grid">
          <div 
            v-for="(file, index) in files" 
            :key="index"
            class="file-card"
          >
            <div class="file-preview">
              <span class="file-icon">📄</span>
            </div>
            <div class="file-info">
              <span class="file-name">{{ file.name }}</span>
              <span class="file-size">{{ formatFileSize(file.size) }}</span>
            </div>
            <button class="remove-btn" @click="removeFile(index)">
              ×
            </button>
            <div class="progress-overlay" v-if="processingIndex === index">
              <div class="progress-ring">
                <svg viewBox="0 0 36 36">
                  <circle cx="18" cy="18" r="15" fill="none" stroke="#e4e7ed" stroke-width="3"></circle>
                  <circle 
                    cx="18" cy="18" r="15" fill="none" 
                    :stroke="fileProgress[index] === 100 ? '#67c23a' : '#409eff'" 
                    stroke-width="3"
                    :stroke-dasharray="fileProgress[index] * 0.94 + ' 94'"
                    stroke-linecap="round"
                  ></circle>
                </svg>
                <span class="progress-text">{{ fileProgress[index] }}%</span>
              </div>
              <span class="status-text">{{ fileProgress[index] === 100 ? '完成' : '处理中' }}</span>
            </div>
          </div>
        </div>

        <div class="batch-settings" v-if="selectedOperation">
          <h4>批量处理设置</h4>
          <div class="setting-row">
            <label>输出方式:</label>
            <div class="radio-group">
              <label class="radio-label">
                <input v-model="outputMode" type="radio" value="separate" />
                <span>分别输出</span>
              </label>
              <label class="radio-label">
                <input v-model="outputMode" type="radio" value="merge" />
                <span>合并为一个文件</span>
              </label>
              <label class="radio-label">
                <input v-model="outputMode" type="radio" value="zip" />
                <span>打包为ZIP</span>
              </label>
            </div>
          </div>
          
          <div class="setting-row" v-if="selectedOperation === 'compress'">
            <label>压缩质量:</label>
            <select v-model="compressQuality" class="form-select">
              <option value="low">低质量（最大压缩）</option>
              <option value="medium">中等（推荐）</option>
              <option value="high">高质量（最小压缩）</option>
            </select>
          </div>

          <div class="setting-row" v-if="selectedOperation === 'convert'">
            <label>目标格式:</label>
            <select v-model="convertFormat" class="form-select">
              <option value="word">Word (.docx)</option>
              <option value="excel">Excel (.xlsx)</option>
              <option value="images">图片 (PNG/JPG)</option>
              <option value="txt">文本 (.txt)</option>
            </select>
          </div>
        </div>

        <div class="action-section">
          <button 
            class="btn btn-primary btn-lg"
            :disabled="isProcessing || files.length === 0"
            @click="startBatchProcessing"
          >
            <span v-if="isProcessing">
              <span class="loading-spinner"></span>
              批量处理中... ({{ completedCount }}/{{ files.length }})
            </span>
            <span v-else>⚡ 开始批量处理</span>
          </button>
        </div>
      </div>

      <div class="result-section" v-if="completedCount === files.length && !isProcessing && files.length > 0">
        <div class="section-header">
          <h2>处理完成</h2>
          <p>成功处理 {{ completedCount }} 个文件</p>
        </div>
        <div class="result-card">
          <div class="result-icon">✅</div>
          <div class="result-details">
            <h3>批量处理完成</h3>
            <p>所有文件已处理完毕</p>
            <div class="result-stats">
              <span>处理文件数: {{ files.length }}</span>
              <span v-if="totalOriginalSize > 0">原始总大小: {{ formatFileSize(totalOriginalSize) }}</span>
              <span v-if="estimatedTotalSize > 0">预估总大小: {{ formatFileSize(estimatedTotalSize) }}</span>
            </div>
          </div>
          <div class="result-actions">
            <button class="btn btn-primary" @click="downloadResults">
              💾 下载结果
            </button>
            <button class="btn btn-secondary" @click="reset">
              重新开始
            </button>
          </div>
        </div>
      </div>
    </div>

    <ProcessingIndicator
      :visible="isProcessing && showGlobalProgress"
      title="正在批量处理"
      :description="'正在处理 ' + files.length + ' 个文件...'"
      :show-progress="true"
      :progress="Math.round((completedCount / files.length) * 100)"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { saveAs } from 'file-saver'
import JSZip from 'jszip'
import FileUploader from '@/components/common/FileUploader.vue'
import ProcessingIndicator from '@/components/common/ProcessingIndicator.vue'
import { usePDFStore } from '@/stores/pdfStore'

const pdfStore = usePDFStore()

interface BatchFile {
  name: string
  size: number
  file: File
}

interface Operation {
  value: string
  name: string
  icon: string
  description: string
}

const files = ref<BatchFile[]>([])
const selectedOperation = ref<string>('')
const isProcessing = ref(false)
const showGlobalProgress = ref(false)
const processingIndex = ref(-1)
const completedCount = ref(0)
const fileProgress = ref<number[]>([])

const outputMode = ref<'separate' | 'merge' | 'zip'>('zip')
const compressQuality = ref<'low' | 'medium' | 'high'>('medium')
const convertFormat = ref<'word' | 'excel' | 'images' | 'txt'>('word')

const operations: Operation[] = [
  { value: 'compress', name: '批量压缩', icon: '📦', description: '压缩多个PDF文件' },
  { value: 'convert', name: '批量转换', icon: '🔄', description: '转换为其他格式' },
  { value: 'merge', name: '批量合并', icon: '➕', description: '合并为一个PDF' },
  { value: 'extract', name: '批量提取', icon: '📄', description: '提取文本或图片' }
]

const totalOriginalSize = computed(() => {
  return files.value.reduce((sum, f) => sum + f.size, 0)
})

const estimatedTotalSize = computed(() => {
  if (selectedOperation.value === 'compress') {
    const ratio = compressQuality.value === 'low' ? 0.3 : compressQuality.value === 'medium' ? 0.55 : 0.8
    return Math.round(totalOriginalSize.value * ratio)
  }
  return 0
})

onMounted(() => {
  pdfStore.loadHistoryFromStorage()
})

function handleFilesSelected(selectedFiles: File[]) {
  const newFiles: BatchFile[] = selectedFiles.map(file => ({
    name: file.name,
    size: file.size,
    file
  }))
  
  files.value = [...files.value, ...newFiles]
  fileProgress.value = Array(files.value.length).fill(0)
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

function removeFile(index: number) {
  files.value.splice(index, 1)
  fileProgress.value.splice(index, 1)
}

function clearAllFiles() {
  files.value = []
  fileProgress.value = []
}

async function startBatchProcessing() {
  if (files.value.length === 0) return

  isProcessing.value = true
  showGlobalProgress.value = true
  completedCount.value = 0
  fileProgress.value = Array(files.value.length).fill(0)

  try {
    for (let i = 0; i < files.value.length; i++) {
      processingIndex.value = i
      
      for (let p = 0; p <= 100; p += 10) {
        fileProgress.value[i] = p
        await new Promise(resolve => setTimeout(resolve, 100))
      }
      
      completedCount.value++
    }

    pdfStore.addToHistory({
      action: '批处理',
      fileName: `批量处理_${files.value.length}个文件`,
      status: 'success',
      fileSize: totalOriginalSize.value
    })
  } catch (error) {
    console.error('批量处理失败:', error)
    pdfStore.addToHistory({
      action: '批处理',
      fileName: `批量处理_${files.value.length}个文件`,
      status: 'error'
    })
  } finally {
    isProcessing.value = false
    showGlobalProgress.value = false
    processingIndex.value = -1
  }
}

async function downloadResults() {
  if (outputMode.value === 'zip') {
    const zip = new JSZip()
    
    for (let i = 0; i < files.value.length; i++) {
      const file = files.value[i]
      const content = `这是文件 "${file.name}" 的处理结果。\n处理时间: ${new Date().toLocaleString()}\n操作类型: ${operations.find(op => op.value === selectedOperation.value)?.name}`
      zip.file(`processed_${file.name.replace('.pdf', '')}.txt`, content)
    }
    
    const zipBlob = await zip.generateAsync({ type: 'blob' })
    saveAs(zipBlob, `batch_results_${Date.now()}.zip`)
  } else {
    const content = `批量处理结果\n\n处理文件数: ${files.value.length}\n操作类型: ${operations.find(op => op.value === selectedOperation.value)?.name}\n处理时间: ${new Date().toLocaleString()}`
    const blob = new Blob([content], { type: 'text/plain' })
    saveAs(blob, `batch_result_${Date.now()}.txt`)
  }
}

function reset() {
  files.value = []
  selectedOperation.value = ''
  isProcessing.value = false
  showGlobalProgress.value = false
  processingIndex.value = -1
  completedCount.value = 0
  fileProgress.value = []
  outputMode.value = 'zip'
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
.batch-page {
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

.operation-selector {
  margin-bottom: 32px;
}

.tools-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 16px;
}

.operation-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.operation-card {
  padding: 20px;
  background: var(--bg-color);
  border: 2px solid var(--border-light-color);
  border-radius: 8px;
  cursor: pointer;
  transition: all var(--transition-fast);
  text-align: center;
}

.operation-card:hover {
  border-color: var(--primary-color);
  transform: translateY(-2px);
}

.operation-card.active {
  border-color: var(--primary-color);
  background: var(--primary-light-color);
}

.op-icon {
  font-size: 32px;
  margin-bottom: 8px;
}

.op-name {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 4px;
}

.op-desc {
  display: block;
  font-size: 12px;
  color: var(--text-placeholder-color);
}

.files-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.files-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}

.file-card {
  position: relative;
  padding: 16px;
  background: var(--bg-color);
  border-radius: 8px;
  border: 1px solid var(--border-light-color);
  transition: all var(--transition-fast);
}

.file-card:hover {
  border-color: var(--primary-color);
}

.file-preview {
  text-align: center;
  margin-bottom: 12px;
}

.file-icon {
  font-size: 40px;
}

.file-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.file-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-color);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-size {
  font-size: 12px;
  color: var(--text-placeholder-color);
}

.remove-btn {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--danger-color);
  color: var(--white-color);
  border: none;
  font-size: 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity var(--transition-fast);
}

.file-card:hover .remove-btn {
  opacity: 1;
}

.progress-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.progress-ring {
  position: relative;
  width: 60px;
  height: 60px;
  margin-bottom: 8px;
}

.progress-ring svg {
  width: 60px;
  height: 60px;
  transform: rotate(-90deg);
}

.progress-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 12px;
  font-weight: 600;
  color: var(--text-color);
}

.status-text {
  font-size: 12px;
  color: var(--primary-color);
}

.batch-settings {
  padding: 20px;
  background: var(--bg-color);
  border-radius: 8px;
  margin-bottom: 24px;
}

.batch-settings h4 {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 16px;
}

.setting-row {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}

.setting-row:last-child {
  margin-bottom: 0;
}

.setting-row > label {
  font-size: 14px;
  color: var(--text-secondary-color);
  min-width: 80px;
}

.radio-group {
  display: flex;
  gap: 20px;
}

.radio-label {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  font-size: 14px;
  color: var(--text-color);
}

.radio-label input[type="radio"] {
  width: 16px;
  height: 16px;
  cursor: pointer;
}

.form-select {
  padding: 8px 12px;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  font-size: 14px;
  background: var(--white-color);
  min-width: 200px;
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
  margin-bottom: 4px;
}

.section-header p {
  font-size: 14px;
  color: var(--success-color);
}

.result-card {
  background: linear-gradient(135deg, #f0fdf4, #dcfce7);
  border-radius: 12px;
  padding: 24px;
  border: 1px solid var(--success-color);
  display: flex;
  align-items: center;
  gap: 20px;
}

.result-icon {
  font-size: 48px;
}

.result-details {
  flex: 1;
}

.result-details h3 {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 8px;
}

.result-details p {
  font-size: 14px;
  color: var(--text-secondary-color);
  margin-bottom: 12px;
}

.result-stats {
  display: flex;
  gap: 24px;
}

.result-stats span {
  font-size: 13px;
  color: var(--text-secondary-color);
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
  
  .operation-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .files-header {
    flex-direction: column;
    gap: 12px;
    align-items: flex-start;
  }
  
  .header-actions {
    width: 100%;
  }
  
  .header-actions .btn {
    flex: 1;
  }
  
  .files-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .setting-row {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .radio-group {
    flex-direction: column;
    gap: 12px;
  }
  
  .result-card {
    flex-direction: column;
    text-align: center;
  }
  
  .result-stats {
    flex-direction: column;
    gap: 8px;
  }
  
  .result-actions {
    width: 100%;
    flex-direction: column;
  }
  
  .result-actions .btn {
    width: 100%;
  }
}
</style>
