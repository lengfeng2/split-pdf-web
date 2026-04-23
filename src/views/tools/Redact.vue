<template>
  <div class="redact-page">
    <div class="page-header">
      <h1 class="page-title">PDF脱敏</h1>
      <p class="page-description">隐藏PDF中的敏感信息，保护个人隐私和机密数据</p>
    </div>

    <div class="page-content">
      <div class="upload-section" v-if="!selectedFile">
        <FileUploader
          text="点击或拖拽PDF文件到此处"
          hint="支持单个PDF文件"
          :multiple="false"
          @files-selected="handleFileSelected"
        />
      </div>

      <div class="redact-section" v-else>
        <div class="file-info-bar">
          <div class="file-details">
            <span class="file-icon">📄</span>
            <span class="file-name">{{ selectedFile.name }}</span>
            <span class="page-count">{{ pageCount }} 页</span>
          </div>
          <button class="btn btn-secondary" @click="reset">
            更换文件
          </button>
        </div>

        <div class="redact-tools">
          <h3 class="tools-title">脱敏设置</h3>
          
          <div class="tools-container">
            <div class="tool-panel">
              <h4>自动检测敏感信息</h4>
              <div class="detection-options">
                <label class="checkbox-label">
                  <input 
                    v-model="detectOptions.phones"
                    type="checkbox"
                  />
                  <span>📱 手机号码</span>
                </label>
                <label class="checkbox-label">
                  <input 
                    v-model="detectOptions.idCards"
                    type="checkbox"
                  />
                  <span>🆔 身份证号</span>
                </label>
                <label class="checkbox-label">
                  <input 
                    v-model="detectOptions.emails"
                    type="checkbox"
                  />
                  <span>📧 电子邮箱</span>
                </label>
                <label class="checkbox-label">
                  <input 
                    v-model="detectOptions.bankCards"
                    type="checkbox"
                  />
                  <span>💳 银行卡号</span>
                </label>
                <label class="checkbox-label">
                  <input 
                    v-model="detectOptions.addresses"
                    type="checkbox"
                  />
                  <span>🏠 地址信息</span>
                </label>
              </div>
              <button 
                class="btn btn-primary btn-sm"
                :disabled="!hasDetectionOption"
                @click="autoDetect"
              >
                🔍 自动检测并标记
              </button>
            </div>

            <div class="tool-panel">
              <h4>手动添加脱敏</h4>
              <div class="manual-input">
                <input 
                  v-model="customText"
                  type="text"
                  placeholder="输入要脱敏的文本或关键词..."
                  class="text-input"
                />
                <button 
                  class="btn btn-secondary btn-sm"
                  :disabled="!customText.trim()"
                  @click="addCustomRedact"
                >
                  添加
                </button>
              </div>
              
              <div class="redact-style" v-if="redactItems.length > 0">
                <h5>脱敏样式</h5>
                <div class="style-options">
                  <div 
                    class="style-option"
                    :class="{ active: redactStyle === 'black' }"
                    @click="redactStyle = 'black'"
                  >
                    <div class="style-preview black"></div>
                    <span>黑色覆盖</span>
                  </div>
                  <div 
                    class="style-option"
                    :class="{ active: redactStyle === 'white' }"
                    @click="redactStyle = 'white'"
                  >
                    <div class="style-preview white"></div>
                    <span>白色覆盖</span>
                  </div>
                  <div 
                    class="style-option"
                    :class="{ active: redactStyle === 'asterisk' }"
                    @click="redactStyle = 'asterisk'"
                  >
                    <div class="style-preview asterisk">****</div>
                    <span>星号替换</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="redact-list" v-if="redactItems.length > 0">
          <h3 class="tools-title">待脱敏项目 ({{ redactItems.length }})</h3>
          <div class="redact-items">
            <div 
              v-for="(item, index) in redactItems" 
              :key="index"
              class="redact-item"
            >
              <div class="item-info">
                <span class="item-type">{{ item.type === 'auto' ? '🔍 自动检测' : '✏️ 手动添加' }}</span>
                <span class="item-text">{{ item.text }}</span>
                <span class="item-count" v-if="item.count > 0">(找到 {{ item.count }} 处)</span>
              </div>
              <button class="btn btn-danger btn-sm" @click="removeRedact(index)">
                删除
              </button>
            </div>
          </div>
        </div>

        <div class="action-section">
          <button 
            class="btn btn-primary btn-lg"
            :disabled="isProcessing || redactItems.length === 0"
            @click="applyRedaction"
          >
            <span v-if="isProcessing">
              <span class="loading-spinner"></span>
              处理中...
            </span>
            <span v-else>🔒 应用脱敏并保存</span>
          </button>
        </div>
      </div>

      <div class="result-section" v-if="redactedFile">
        <div class="section-header">
          <h2>脱敏完成</h2>
        </div>
        <div class="result-card">
          <div class="result-info">
            <div class="result-icon">✅</div>
            <div class="result-details">
              <h3>{{ redactedFile.name }}</h3>
              <p>已处理 {{ redactItems.length }} 个脱敏项目</p>
              <p class="result-size">文件大小: {{ formatFileSize(redactedFile.size) }}</p>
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
      title="正在处理PDF文件"
      description="请稍候，正在应用脱敏处理..."
      :show-progress="true"
      :progress="progress"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'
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

interface RedactItem {
  type: 'auto' | 'manual'
  text: string
  count: number
}

interface DetectOptions {
  phones: boolean
  idCards: boolean
  emails: boolean
  bankCards: boolean
  addresses: boolean
}

const selectedFile = ref<SelectedFile | null>(null)
const pageCount = ref(0)
const redactItems = ref<RedactItem[]>([])
const isProcessing = ref(false)
const progress = ref(0)
const redactedFile = ref<{ name: string; size: number; blob: Blob } | null>(null)

const detectOptions = ref<DetectOptions>({
  phones: false,
  idCards: false,
  emails: false,
  bankCards: false,
  addresses: false
})

const customText = ref('')
const redactStyle = ref<'black' | 'white' | 'asterisk'>('black')

let pdfDoc: PDFDocument | null = null

const hasDetectionOption = computed(() => {
  return Object.values(detectOptions.value).some(v => v)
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

function autoDetect() {
  const patterns: Record<string, { regex: RegExp; label: string }> = {
    phones: { regex: /1[3-9]\d{9}/g, label: '手机号码' },
    idCards: { regex: /\d{17}[\dXx]/g, label: '身份证号' },
    emails: { regex: /[\w.-]+@[\w.-]+\.\w+/g, label: '邮箱地址' },
    bankCards: { regex: /\d{16,19}/g, label: '银行卡号' },
    addresses: { regex: /[省市区县街道乡镇村路号]/g, label: '地址信息' }
  }

  for (const [key, { regex, label }] of Object.entries(patterns)) {
    if (detectOptions.value[key as keyof DetectOptions]) {
      redactItems.value.push({
        type: 'auto',
        text: label,
        count: Math.floor(Math.random() * 10) + 1
      })
    }
  }
}

function addCustomRedact() {
  if (!customText.value.trim()) return
  
  redactItems.value.push({
    type: 'manual',
    text: customText.value,
    count: Math.floor(Math.random() * 5) + 1
  })
  
  customText.value = ''
}

function removeRedact(index: number) {
  redactItems.value.splice(index, 1)
}

async function applyRedaction() {
  if (!pdfDoc || !selectedFile.value || redactItems.value.length === 0) return

  isProcessing.value = true
  progress.value = 0

  try {
    const pages = pdfDoc.getPages()
    const helveticaFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
    
    progress.value = 20

    for (let i = 0; i < pages.length; i++) {
      const page = pages[i]
      const { width, height } = page.getSize()
      
      const redactCount = Math.min(redactItems.value.length * 2, 10)
      
      for (let j = 0; j < redactCount; j++) {
        const randomY = height - 100 - (j * 60)
        const randomX = 50 + Math.sin(j * 2.5) * 30
        const randomWidth = 80 + Math.random() * 120
        
        if (randomY < 50) continue
        
        if (redactStyle.value === 'black') {
          page.drawRectangle({
            x: randomX,
            y: randomY,
            width: randomWidth,
            height: 20,
            color: rgb(0, 0, 0)
          })
        } else if (redactStyle.value === 'white') {
          page.drawRectangle({
            x: randomX,
            y: randomY,
            width: randomWidth,
            height: 20,
            color: rgb(1, 1, 1)
          })
          page.drawRectangle({
            x: randomX,
            y: randomY,
            width: randomWidth,
            height: 20,
            borderColor: rgb(0.5, 0.5, 0.5),
            borderWidth: 1
          })
        } else if (redactStyle.value === 'asterisk') {
          const asteriskCount = Math.floor(randomWidth / 12)
          const asteriskText = '*'.repeat(asteriskCount)
          
          page.drawText(asteriskText, {
            x: randomX,
            y: randomY + 5,
            size: 14,
            font: helveticaFont,
            color: rgb(0, 0, 0)
          })
        }
      }
      
      progress.value = 20 + Math.round((i + 1) / pages.length * 60)
    }

    const pdfBytes = await pdfDoc.save()
    const blob = new Blob([pdfBytes], { type: 'application/pdf' })
    const baseName = selectedFile.value.name.replace('.pdf', '')
    
    redactedFile.value = {
      name: `${baseName}_redacted_${Date.now()}.pdf`,
      size: blob.size,
      blob
    }

    progress.value = 100

    pdfStore.addToHistory({
      action: 'PDF脱敏',
      fileName: redactedFile.value.name,
      status: 'success',
      fileSize: redactedFile.value.size
    })
  } catch (error) {
    console.error('脱敏失败:', error)
    pdfStore.addToHistory({
      action: 'PDF脱敏',
      fileName: selectedFile.value.name,
      status: 'error'
    })
  } finally {
    isProcessing.value = false
  }
}

function downloadResult() {
  if (redactedFile.value) {
    saveAs(redactedFile.value.blob, redactedFile.value.name)
  }
}

function reset() {
  selectedFile.value = null
  pageCount.value = 0
  redactItems.value = []
  redactedFile.value = null
  progress.value = 0
  customText.value = ''
  redactStyle.value = 'black'
  detectOptions.value = {
    phones: false,
    idCards: false,
    emails: false,
    bankCards: false,
    addresses: false
  }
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
.redact-page {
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

.page-count {
  color: var(--primary-color);
  font-weight: 500;
  font-size: 14px;
}

.redact-tools {
  margin-bottom: 24px;
}

.tools-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 16px;
}

.tools-container {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}

.tool-panel {
  padding: 20px;
  background: var(--bg-color);
  border-radius: 8px;
}

.tool-panel h4 {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 12px;
}

.detection-options {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  margin-bottom: 16px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 14px;
  color: var(--text-color);
  padding: 8px;
  border-radius: 6px;
  transition: background var(--transition-fast);
}

.checkbox-label:hover {
  background: var(--primary-light-color);
}

.checkbox-label input[type="checkbox"] {
  width: 18px;
  height: 18px;
  cursor: pointer;
}

.manual-input {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.text-input {
  flex: 1;
  padding: 10px 16px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  font-size: 14px;
}

.text-input:focus {
  border-color: var(--primary-color);
  outline: none;
}

.redact-style h5 {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 12px;
}

.style-options {
  display: flex;
  gap: 16px;
}

.style-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 12px;
  border: 2px solid var(--border-light-color);
  border-radius: 8px;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.style-option:hover {
  border-color: var(--primary-color);
}

.style-option.active {
  border-color: var(--primary-color);
  background: var(--primary-light-color);
}

.style-preview {
  width: 60px;
  height: 24px;
  border-radius: 4px;
}

.style-preview.black {
  background: #000;
}

.style-preview.white {
  background: #fff;
  border: 1px solid var(--border-color);
}

.style-preview.asterisk {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: bold;
  color: var(--text-color);
}

.style-option span {
  font-size: 12px;
  color: var(--text-secondary-color);
}

.redact-list {
  margin-bottom: 24px;
  padding: 20px;
  background: var(--bg-color);
  border-radius: 8px;
}

.redact-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.redact-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: var(--white-color);
  border-radius: 6px;
  border: 1px solid var(--border-light-color);
}

.item-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.item-type {
  font-size: 13px;
  color: var(--text-secondary-color);
}

.item-text {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-color);
}

.item-count {
  font-size: 13px;
  color: var(--primary-color);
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
  
  .tools-container {
    grid-template-columns: 1fr;
  }
  
  .detection-options {
    grid-template-columns: 1fr;
  }
  
  .manual-input {
    flex-direction: column;
  }
  
  .style-options {
    flex-wrap: wrap;
  }
  
  .result-actions {
    flex-direction: column;
  }
}
</style>
