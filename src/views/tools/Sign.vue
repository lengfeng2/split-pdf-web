<template>
  <div class="sign-page">
    <div class="page-header">
      <h1 class="page-title">PDF签名</h1>
      <p class="page-description">在PDF文件上添加电子签名，支持手写签名和图片签名</p>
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

      <div class="signature-section" v-else>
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

        <div class="signature-tools">
          <h3 class="tools-title">签名工具</h3>
          
          <div class="tools-container">
            <div class="tool-panel">
              <h4>选择签名类型</h4>
              <div class="signature-types">
                <button 
                  class="type-btn"
                  :class="{ active: signatureType === 'draw' }"
                  @click="signatureType = 'draw'"
                >
                  ✍️ 手写签名
                </button>
                <button 
                  class="type-btn"
                  :class="{ active: signatureType === 'text' }"
                  @click="signatureType = 'text'"
                >
                  📝 文本签名
                </button>
                <button 
                  class="type-btn"
                  :class="{ active: signatureType === 'image' }"
                  @click="signatureType = 'image'"
                >
                  🖼️ 图片签名
                </button>
              </div>
            </div>

            <div class="tool-panel position-panel">
              <h4>签名位置</h4>
              <div class="position-inputs">
                <div class="input-group">
                  <label>X 坐标:</label>
                  <input 
                    v-model.number="signatureX"
                    type="number"
                    min="0"
                    class="position-input"
                  />
                  <span class="unit">px</span>
                </div>
                <div class="input-group">
                  <label>Y 坐标:</label>
                  <input 
                    v-model.number="signatureY"
                    type="number"
                    min="0"
                    class="position-input"
                  />
                  <span class="unit">px</span>
                </div>
              </div>
              <p class="hint">提示：PDF坐标系原点在左下角，Y值越大越靠上</p>
            </div>

            <div class="tool-panel draw-panel" v-if="signatureType === 'draw'">
              <h4>绘制签名</h4>
              <div class="canvas-container">
                <canvas 
                  ref="canvasRef"
                  class="signature-canvas"
                  :width="400"
                  :height="150"
                  @mousedown="startDrawing"
                  @mousemove="draw"
                  @mouseup="stopDrawing"
                  @mouseleave="stopDrawing"
                  @touchstart="handleTouchStart"
                  @touchmove="handleTouchMove"
                  @touchend="stopDrawing"
                ></canvas>
                <div class="canvas-actions">
                  <button class="btn btn-secondary btn-sm" @click="clearCanvas">
                    清除
                  </button>
                  <button class="btn btn-primary btn-sm" @click="saveSignature">
                    应用签名
                  </button>
                </div>
              </div>
              <div class="stroke-settings">
                <label>画笔颜色:</label>
                <input 
                  v-model="strokeColor"
                  type="color"
                  class="color-picker"
                />
                <label>画笔粗细:</label>
                <input 
                  v-model.number="strokeWidth"
                  type="range"
                  min="1"
                  max="10"
                  class="width-slider"
                />
                <span>{{ strokeWidth }}px</span>
              </div>
            </div>

            <div class="tool-panel text-panel" v-if="signatureType === 'text'">
              <h4>文本签名</h4>
              <div class="text-input-area">
                <input 
                  v-model="signatureText"
                  type="text"
                  placeholder="请输入签名文本..."
                  class="signature-text-input"
                />
                <div class="text-settings">
                  <label>字体大小:</label>
                  <select v-model="fontSize" class="font-size-select">
                    <option :value="16">小</option>
                    <option :value="24">中</option>
                    <option :value="36">大</option>
                    <option :value="48">特大</option>
                  </select>
                  <label>字体颜色:</label>
                  <input 
                    v-model="textColor"
                    type="color"
                    class="color-picker"
                  />
                </div>
                <button class="btn btn-primary" @click="addTextSignature">
                  添加文本签名
                </button>
              </div>
            </div>

            <div class="tool-panel image-panel" v-if="signatureType === 'image'">
              <h4>图片签名</h4>
              <div class="image-upload-area" @click="triggerImageUpload">
                <input 
                  ref="imageInputRef"
                  type="file"
                  accept="image/*"
                  class="hidden-input"
                  @change="handleImageUpload"
                />
                <div v-if="!signatureImage" class="upload-hint">
                  <div class="upload-icon">📷</div>
                  <p>点击上传签名图片</p>
                  <p class="hint-text">支持 PNG、JPG 格式，建议使用透明背景</p>
                </div>
                <img v-else :src="signatureImage" class="preview-image" alt="签名预览" />
              </div>
              <div class="image-actions" v-if="signatureImage">
                <button class="btn btn-secondary btn-sm" @click="clearImage">
                  清除
                </button>
                <button class="btn btn-primary btn-sm" @click="addImageSignature">
                  添加图片签名
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="added-signatures" v-if="signatures.length > 0">
          <h3 class="tools-title">已添加的签名 ({{ signatures.length }})</h3>
          <div class="signature-list">
            <div 
              v-for="(sig, index) in signatures" 
              :key="index"
              class="signature-item"
            >
              <div class="sig-info">
                <span class="sig-type">{{ sig.type === 'draw' ? '✍️ 手写' : sig.type === 'text' ? '📝 文本' : '🖼️ 图片' }}</span>
                <span class="sig-preview" v-if="sig.type === 'text'">{{ sig.content }}</span>
                <span class="sig-position">位置: ({{ sig.x }}, {{ sig.y }})</span>
              </div>
              <div class="sig-actions">
                <button class="btn btn-secondary btn-sm" @click="moveSigUp(index)" v-if="index > 0">
                  ↑
                </button>
                <button class="btn btn-secondary btn-sm" @click="moveSigDown(index)" v-if="index < signatures.length - 1">
                  ↓
                </button>
                <button class="btn btn-danger btn-sm" @click="removeSignature(index)">
                  删除
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="action-section">
          <button 
            class="btn btn-primary btn-lg"
            :disabled="isProcessing || signatures.length === 0"
            @click="addSignaturesToPDF"
          >
            <span v-if="isProcessing">
              <span class="loading-spinner"></span>
              处理中...
            </span>
            <span v-else>💾 应用签名并保存</span>
          </button>
        </div>
      </div>

      <div class="result-section" v-if="signedFile">
        <div class="section-header">
          <h2>签名完成</h2>
        </div>
        <div class="result-card">
          <div class="result-info">
            <div class="result-icon">✅</div>
            <div class="result-details">
              <h3>{{ signedFile.name }}</h3>
              <p>已添加 {{ signatures.length }} 个签名</p>
              <p class="result-size">文件大小: {{ formatFileSize(signedFile.size) }}</p>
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
      description="请稍候，正在添加签名..."
      :show-progress="true"
      :progress="progress"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { PDFDocument, rgb } from 'pdf-lib'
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

interface Signature {
  type: 'draw' | 'text' | 'image'
  content: string
  data?: any
  x: number
  y: number
  fontSize?: number
  color?: string
}

const selectedFile = ref<SelectedFile | null>(null)
const pageCount = ref(0)
const signatureType = ref<'draw' | 'text' | 'image'>('draw')
const signatures = ref<Signature[]>([])
const isProcessing = ref(false)
const progress = ref(0)
const signedFile = ref<{ name: string; size: number; blob: Blob } | null>(null)

const canvasRef = ref<HTMLCanvasElement | null>(null)
const imageInputRef = ref<HTMLInputElement | null>(null)
const isDrawing = ref(false)
const lastX = ref(0)
const lastY = ref(0)
const strokeColor = ref('#000000')
const strokeWidth = ref(3)

const signatureText = ref('')
const fontSize = ref(24)
const textColor = ref('#000000')

const signatureImage = ref<string | null>(null)

const signatureX = ref(50)
const signatureY = ref(100)

let pdfDoc: PDFDocument | null = null

onMounted(() => {
  pdfStore.loadHistoryFromStorage()
})

watch(signatureType, () => {
  if (signatureType.value === 'draw') {
    clearCanvas()
  }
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

function startDrawing(e: MouseEvent) {
  if (!canvasRef.value) return
  const ctx = canvasRef.value.getContext('2d')
  if (!ctx) return
  
  isDrawing.value = true
  const rect = canvasRef.value.getBoundingClientRect()
  lastX.value = e.clientX - rect.left
  lastY.value = e.clientY - rect.top
  
  ctx.beginPath()
  ctx.moveTo(lastX.value, lastY.value)
}

function draw(e: MouseEvent) {
  if (!isDrawing.value || !canvasRef.value) return
  const ctx = canvasRef.value.getContext('2d')
  if (!ctx) return
  
  const rect = canvasRef.value.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  
  ctx.strokeStyle = strokeColor.value
  ctx.lineWidth = strokeWidth.value
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  
  ctx.beginPath()
  ctx.moveTo(lastX.value, lastY.value)
  ctx.lineTo(x, y)
  ctx.stroke()
  
  lastX.value = x
  lastY.value = y
}

function stopDrawing() {
  isDrawing.value = false
}

function handleTouchStart(e: TouchEvent) {
  e.preventDefault()
  if (!canvasRef.value) return
  const touch = e.touches[0]
  const mouseEvent = new MouseEvent('mousedown', {
    clientX: touch.clientX,
    clientY: touch.clientY
  })
  startDrawing(mouseEvent)
}

function handleTouchMove(e: TouchEvent) {
  e.preventDefault()
  if (!canvasRef.value) return
  const touch = e.touches[0]
  const mouseEvent = new MouseEvent('mousemove', {
    clientX: touch.clientX,
    clientY: touch.clientY
  })
  draw(mouseEvent)
}

function clearCanvas() {
  if (!canvasRef.value) return
  const ctx = canvasRef.value.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, canvasRef.value.width, canvasRef.value.height)
}

function saveSignature() {
  if (!canvasRef.value) return
  
  const tempCanvas = document.createElement('canvas')
  tempCanvas.width = canvasRef.value.width
  tempCanvas.height = canvasRef.value.height
  const tempCtx = tempCanvas.getContext('2d')
  
  if (!tempCtx) return
  
  tempCtx.fillStyle = 'rgba(255, 255, 255, 0)'
  tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height)
  tempCtx.drawImage(canvasRef.value, 0, 0)
  
  const dataUrl = tempCanvas.toDataURL('image/png')
  signatures.value.push({
    type: 'draw',
    content: '手写签名',
    data: dataUrl,
    x: signatureX.value,
    y: signatureY.value
  })
  clearCanvas()
}

function addTextSignature() {
  if (!signatureText.value.trim()) return
  
  signatures.value.push({
    type: 'text',
    content: signatureText.value,
    x: signatureX.value,
    y: signatureY.value,
    fontSize: fontSize.value,
    color: textColor.value
  })
  signatureText.value = ''
}

function triggerImageUpload() {
  imageInputRef.value?.click()
}

function handleImageUpload(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  
  const reader = new FileReader()
  reader.onload = (event) => {
    signatureImage.value = event.target?.result as string
  }
  reader.readAsDataURL(file)
}

function clearImage() {
  signatureImage.value = null
  if (imageInputRef.value) {
    imageInputRef.value.value = ''
  }
}

function addImageSignature() {
  if (!signatureImage.value) return
  
  signatures.value.push({
    type: 'image',
    content: '图片签名',
    data: signatureImage.value,
    x: signatureX.value,
    y: signatureY.value
  })
  clearImage()
}

function removeSignature(index: number) {
  signatures.value.splice(index, 1)
}

function moveSigUp(index: number) {
  if (index === 0) return
  const temp = signatures.value[index]
  signatures.value[index] = signatures.value[index - 1]
  signatures.value[index - 1] = temp
}

function moveSigDown(index: number) {
  if (index === signatures.value.length - 1) return
  const temp = signatures.value[index]
  signatures.value[index] = signatures.value[index + 1]
  signatures.value[index + 1] = temp
}

function createTextImage(text: string, size: number, color: string): string {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  
  if (!ctx) return ''
  
  canvas.width = text.length * size * 1.5 + 40
  canvas.height = size + 20
  
  ctx.fillStyle = 'rgba(255, 255, 255, 0)'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  
  ctx.font = `${size}px Arial, sans-serif`
  ctx.fillStyle = color
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 20, canvas.height / 2)
  
  return canvas.toDataURL('image/png')
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binaryString = atob(base64)
  const bytes = new Uint8Array(binaryString.length)
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i)
  }
  return bytes
}

async function addSignaturesToPDF() {
  if (!pdfDoc || !selectedFile.value || signatures.value.length === 0) return

  isProcessing.value = true
  progress.value = 0

  try {
    const pages = pdfDoc.getPages()
    const firstPage = pages[0]
    const { width, height } = firstPage.getSize()
    
    progress.value = 20

    for (let i = 0; i < signatures.value.length; i++) {
      const sig = signatures.value[i]
      
      let imageData: string | null = null
      
      if (sig.type === 'draw' || sig.type === 'image') {
        imageData = sig.data
      } else if (sig.type === 'text') {
        imageData = createTextImage(
          sig.content,
          sig.fontSize || 24,
          sig.color || '#000000'
        )
      }
      
      if (imageData) {
        try {
          const base64Data = imageData.split(',')[1]
          const bytes = base64ToUint8Array(base64Data)
          
          let image
          try {
            image = await pdfDoc.embedPng(bytes)
          } catch {
            image = await pdfDoc.embedJpg(bytes)
          }
          
          const imgWidth = Math.min(image.width * 0.8, 200)
          const imgHeight = Math.min(image.height * 0.8, 100)
          
          const actualX = Math.min(sig.x, width - imgWidth)
          const actualY = Math.min(sig.y, height - imgHeight)
          
          firstPage.drawImage(image, {
            x: actualX,
            y: actualY,
            width: imgWidth,
            height: imgHeight
          })
        } catch (e) {
          console.log('签名处理错误:', e)
        }
      }
      
      progress.value = 20 + Math.round((i + 1) / signatures.value.length * 60)
    }

    const pdfBytes = await pdfDoc.save()
    const blob = new Blob([pdfBytes], { type: 'application/pdf' })
    const baseName = selectedFile.value.name.replace('.pdf', '')
    
    signedFile.value = {
      name: `${baseName}_signed_${Date.now()}.pdf`,
      size: blob.size,
      blob
    }

    progress.value = 100

    pdfStore.addToHistory({
      action: 'PDF签名',
      fileName: signedFile.value.name,
      status: 'success',
      fileSize: signedFile.value.size
    })
  } catch (error) {
    console.error('签名失败:', error)
    pdfStore.addToHistory({
      action: 'PDF签名',
      fileName: selectedFile.value.name,
      status: 'error'
    })
  } finally {
    isProcessing.value = false
  }
}

function downloadResult() {
  if (signedFile.value) {
    saveAs(signedFile.value.blob, signedFile.value.name)
  }
}

function reset() {
  selectedFile.value = null
  pageCount.value = 0
  signatureType.value = 'draw'
  signatures.value = []
  signedFile.value = null
  progress.value = 0
  signatureText.value = ''
  signatureImage.value = null
  signatureX.value = 50
  signatureY.value = 100
  pdfDoc = null
  clearCanvas()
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
.sign-page {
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

.signature-tools {
  margin-bottom: 24px;
}

.tools-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 16px;
}

.tools-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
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

.signature-types {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.type-btn {
  padding: 12px 20px;
  background: var(--white-color);
  border: 2px solid var(--border-light-color);
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.type-btn:hover {
  border-color: var(--primary-color);
  background: var(--primary-light-color);
}

.type-btn.active {
  border-color: var(--primary-color);
  background: var(--primary-light-color);
  color: var(--primary-color);
  font-weight: 500;
}

.position-panel .position-inputs {
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
}

.position-panel .input-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.position-panel .input-group label {
  font-size: 13px;
  color: var(--text-secondary-color);
}

.position-input {
  width: 80px;
  padding: 6px 10px;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  font-size: 13px;
}

.unit {
  font-size: 12px;
  color: var(--text-placeholder-color);
}

.position-panel .hint {
  margin-top: 12px;
  font-size: 12px;
  color: var(--text-placeholder-color);
}

.canvas-container {
  margin-bottom: 16px;
}

.signature-canvas {
  border: 2px solid var(--border-color);
  border-radius: 8px;
  background: var(--white-color);
  cursor: crosshair;
  width: 100%;
  max-width: 400px;
}

.canvas-actions {
  display: flex;
  gap: 12px;
  margin-top: 12px;
}

.stroke-settings {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.stroke-settings label {
  font-size: 13px;
  color: var(--text-secondary-color);
}

.color-picker {
  width: 40px;
  height: 32px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.width-slider {
  width: 100px;
}

.text-input-area {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.signature-text-input {
  padding: 12px 16px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  font-size: 14px;
  width: 100%;
  max-width: 400px;
}

.text-settings {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.text-settings label {
  font-size: 13px;
  color: var(--text-secondary-color);
}

.font-size-select {
  padding: 8px 12px;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  font-size: 13px;
}

.image-upload-area {
  border: 2px dashed var(--border-color);
  border-radius: 8px;
  padding: 40px;
  text-align: center;
  cursor: pointer;
  transition: all var(--transition-fast);
  max-width: 400px;
}

.image-upload-area:hover {
  border-color: var(--primary-color);
  background: var(--primary-light-color);
}

.hidden-input {
  display: none;
}

.upload-hint {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.upload-icon {
  font-size: 48px;
}

.upload-hint p {
  font-size: 14px;
  color: var(--text-color);
}

.hint-text {
  font-size: 12px !important;
  color: var(--text-placeholder-color) !important;
}

.preview-image {
  max-width: 100%;
  max-height: 150px;
  object-fit: contain;
}

.image-actions {
  display: flex;
  gap: 12px;
  margin-top: 12px;
}

.added-signatures {
  margin-bottom: 24px;
  padding: 20px;
  background: var(--bg-color);
  border-radius: 8px;
}

.signature-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.signature-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: var(--white-color);
  border-radius: 6px;
  border: 1px solid var(--border-light-color);
}

.sig-info {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.sig-type {
  font-size: 13px;
  color: var(--text-secondary-color);
}

.sig-preview {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-color);
}

.sig-position {
  font-size: 12px;
  color: var(--primary-color);
  background: var(--primary-light-color);
  padding: 2px 8px;
  border-radius: 4px;
}

.sig-actions {
  display: flex;
  gap: 8px;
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
  
  .signature-types {
    flex-direction: column;
  }
  
  .type-btn {
    width: 100%;
    text-align: center;
  }
  
  .signature-canvas {
    max-width: 100%;
  }
  
  .position-panel .position-inputs {
    flex-direction: column;
    gap: 12px;
  }
  
  .signature-item {
    flex-direction: column;
    gap: 12px;
    align-items: flex-start;
  }
  
  .sig-info {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .sig-actions {
    width: 100%;
  }
  
  .sig-actions .btn {
    flex: 1;
  }
  
  .result-actions {
    flex-direction: column;
  }
}
</style>
