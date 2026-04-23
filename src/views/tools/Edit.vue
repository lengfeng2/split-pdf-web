<template>
  <div class="edit-page">
    <div class="page-header">
      <h1 class="page-title">PDF编辑</h1>
      <p class="page-description">添加、删除、旋转PDF页面，重新排列页面顺序</p>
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

      <div class="editor-section" v-else>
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

        <div class="toolbar">
          <div class="tool-group">
            <button 
              class="btn btn-secondary btn-sm"
              :disabled="selectedPages.length === 0"
              @click="rotateSelected(90)"
            >
              🔄 顺时针旋转
            </button>
            <button 
              class="btn btn-secondary btn-sm"
              :disabled="selectedPages.length === 0"
              @click="rotateSelected(-90)"
            >
              🔄 逆时针旋转
            </button>
            <button 
              class="btn btn-danger btn-sm"
              :disabled="selectedPages.length === 0 || selectedPages.length >= pageCount"
              @click="confirmDeletePages"
            >
              🗑️ 删除选中
            </button>
          </div>
          <div class="tool-group">
            <button 
              class="btn btn-secondary btn-sm"
              :disabled="selectedPages.length !== 1"
              @click="movePageUp"
            >
              ↑ 上移
            </button>
            <button 
              class="btn btn-secondary btn-sm"
              :disabled="selectedPages.length !== 1"
              @click="movePageDown"
            >
              ↓ 下移
            </button>
          </div>
          <div class="tool-group">
            <button 
              class="btn btn-secondary btn-sm"
              @click="selectAll"
            >
              全选
            </button>
            <button 
              class="btn btn-secondary btn-sm"
              @click="deselectAll"
            >
              取消全选
            </button>
          </div>
        </div>

        <div class="pages-grid">
          <div 
            v-for="(page, index) in pages" 
            :key="index"
            class="page-thumbnail"
            :class="{ 
              selected: selectedPages.includes(index),
              rotating: page.rotating 
            }"
            @click="togglePageSelection(index)"
          >
            <div class="page-number">{{ index + 1 }}</div>
            <div class="page-preview">
              <div class="page-placeholder" :style="{ transform: 'rotate(' + (page.rotation || 0) + 'deg)' }">
                <div class="page-content-placeholder"></div>
              </div>
            </div>
            <div class="page-actions">
              <button 
                class="action-btn"
                @click.stop="rotatePage(index, 90)"
                title="顺时针旋转"
              >
                🔄
              </button>
              <button 
                class="action-btn"
                @click.stop="deletePage(index)"
                title="删除"
              >
                🗑️
              </button>
            </div>
          </div>
        </div>

        <div class="action-section">
          <button 
            class="btn btn-primary btn-lg"
            :disabled="isProcessing || (selectedPages.length === 0 && !hasChanges)"
            @click="saveChanges"
          >
            <span v-if="isProcessing">
              <span class="loading-spinner"></span>
              处理中...
            </span>
            <span v-else>💾 保存更改</span>
          </button>
        </div>
      </div>

      <div class="result-section" v-if="editedFile">
        <div class="section-header">
          <h2>编辑完成</h2>
        </div>
        <div class="result-card">
          <div class="result-info">
            <div class="result-icon">✅</div>
            <div class="result-details">
              <h3>{{ editedFile.name }}</h3>
              <p>编辑完成！共 {{ pages.length }} 页</p>
              <p class="result-size">文件大小: {{ formatFileSize(editedFile.size) }}</p>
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
      description="请稍候，正在保存您的更改..."
      :show-progress="true"
      :progress="progress"
    />

    <div class="modal-overlay" v-if="showDeleteConfirm">
      <div class="modal-content">
        <h3>确认删除</h3>
        <p>确定要删除选中的 {{ selectedPages.length }} 页吗？此操作无法撤销。</p>
        <div class="modal-actions">
          <button class="btn btn-secondary" @click="showDeleteConfirm = false">
            取消
          </button>
          <button class="btn btn-danger" @click="deleteSelectedPages">
            确认删除
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { PDFDocument, degrees } from 'pdf-lib'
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

interface PageInfo {
  rotation: number
  rotating: boolean
}

const selectedFile = ref<SelectedFile | null>(null)
const pageCount = ref(0)
const pages = ref<PageInfo[]>([])
const selectedPages = ref<number[]>([])
const isProcessing = ref(false)
const progress = ref(0)
const editedFile = ref<{ name: string; size: number; blob: Blob } | null>(null)
const showDeleteConfirm = ref(false)
const hasChanges = ref(false)
let pdfDoc: PDFDocument | null = null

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
    
    pages.value = Array.from({ length: pageCount.value }, () => ({
      rotation: 0,
      rotating: false
    }))
    
    hasChanges.value = false
  } catch (error) {
    console.error('加载PDF失败:', error)
  }
}

function togglePageSelection(index: number) {
  const idx = selectedPages.value.indexOf(index)
  if (idx === -1) {
    selectedPages.value.push(index)
  } else {
    selectedPages.value.splice(idx, 1)
  }
}

function selectAll() {
  selectedPages.value = pages.value.map((_, i) => i)
}

function deselectAll() {
  selectedPages.value = []
}

function rotatePage(index: number, angleDegrees: number) {
  if (!pdfDoc) return
  
  pages.value[index].rotating = true
  
  setTimeout(() => {
    const page = pdfDoc!.getPage(index)
    const currentRotation = page.getRotation().angle
    const newRotation = (currentRotation + angleDegrees + 360) % 360
    page.setRotation(degrees(newRotation))
    
    pages.value[index].rotation = newRotation
    pages.value[index].rotating = false
    hasChanges.value = true
  }, 200)
}

function rotateSelected(degrees: number) {
  selectedPages.value.forEach(index => {
    rotatePage(index, degrees)
  })
}

function deletePage(index: number) {
  if (pages.value.length <= 1) return
  
  if (!confirm('确定要删除第 ' + (index + 1) + ' 页吗？')) return
  
  pages.value.splice(index, 1)
  pageCount.value--
  hasChanges.value = true
  
  selectedPages.value = selectedPages.value
    .filter(i => i !== index)
    .map(i => i > index ? i - 1 : i)
}

function confirmDeletePages() {
  if (selectedPages.value.length === 0) return
  showDeleteConfirm.value = true
}

function deleteSelectedPages() {
  showDeleteConfirm.value = false
  
  const sortedIndices = [...selectedPages.value].sort((a, b) => b - a)
  
  sortedIndices.forEach(index => {
    pages.value.splice(index, 1)
    pageCount.value--
  })
  
  selectedPages.value = []
  hasChanges.value = true
}

function movePageUp() {
  if (selectedPages.value.length !== 1) return
  
  const index = selectedPages.value[0]
  if (index === 0) return
  
  const temp = pages.value[index]
  pages.value[index] = pages.value[index - 1]
  pages.value[index - 1] = temp
  
  selectedPages.value[0] = index - 1
  hasChanges.value = true
}

function movePageDown() {
  if (selectedPages.value.length !== 1) return
  
  const index = selectedPages.value[0]
  if (index === pages.value.length - 1) return
  
  const temp = pages.value[index]
  pages.value[index] = pages.value[index + 1]
  pages.value[index + 1] = temp
  
  selectedPages.value[0] = index + 1
  hasChanges.value = true
}

async function saveChanges() {
  if (!pdfDoc || !selectedFile.value) return

  isProcessing.value = true
  progress.value = 0

  try {
    const newPdf = await PDFDocument.create()
    const originalPages = pdfDoc.getPages()
    
    for (let i = 0; i < pages.value.length; i++) {
      const pageInfo = pages.value[i]
      const originalPageIndex = i
      
      if (originalPageIndex < originalPages.length) {
        const [copiedPage] = await newPdf.copyPages(pdfDoc, [originalPageIndex])
        
        if (pageInfo.rotation !== 0) {
          copiedPage.setRotation(degrees(pageInfo.rotation))
        }
        
        newPdf.addPage(copiedPage)
      }
      
      progress.value = Math.round(((i + 1) / pages.value.length) * 100)
    }

    const pdfBytes = await newPdf.save()
    const blob = new Blob([pdfBytes], { type: 'application/pdf' })
    const baseName = selectedFile.value.name.replace('.pdf', '')
    
    editedFile.value = {
      name: `${baseName}_edited_${Date.now()}.pdf`,
      size: blob.size,
      blob
    }

    pdfStore.addToHistory({
      action: 'PDF编辑',
      fileName: editedFile.value.name,
      status: 'success',
      fileSize: editedFile.value.size
    })
  } catch (error) {
    console.error('保存失败:', error)
    pdfStore.addToHistory({
      action: 'PDF编辑',
      fileName: selectedFile.value.name,
      status: 'error'
    })
  } finally {
    isProcessing.value = false
  }
}

function downloadResult() {
  if (editedFile.value) {
    saveAs(editedFile.value.blob, editedFile.value.name)
  }
}

function reset() {
  selectedFile.value = null
  pageCount.value = 0
  pages.value = []
  selectedPages.value = []
  editedFile.value = null
  progress.value = 0
  hasChanges.value = false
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
.edit-page {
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
  margin-bottom: 20px;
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

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 24px;
  padding: 16px;
  background: var(--bg-color);
  border-radius: 8px;
}

.tool-group {
  display: flex;
  gap: 8px;
  border-right: 1px solid var(--border-color);
  padding-right: 16px;
}

.tool-group:last-child {
  border-right: none;
  padding-right: 0;
}

.pages-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}

.page-thumbnail {
  position: relative;
  padding: 8px;
  background: var(--white-color);
  border: 2px solid var(--border-light-color);
  border-radius: 8px;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.page-thumbnail:hover {
  border-color: var(--primary-color);
  box-shadow: var(--shadow-sm);
}

.page-thumbnail.selected {
  border-color: var(--primary-color);
  background: var(--primary-light-color);
}

.page-number {
  position: absolute;
  top: 4px;
  left: 4px;
  background: var(--primary-color);
  color: var(--white-color);
  width: 24px;
  height: 24px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 600;
  z-index: 10;
}

.page-preview {
  aspect-ratio: 3 / 4;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-color);
  border-radius: 4px;
  overflow: hidden;
}

.page-placeholder {
  width: 80%;
  height: 90%;
  background: var(--white-color);
  border: 1px solid var(--border-color);
  transition: transform 0.3s ease;
}

.page-content-placeholder {
  height: 100%;
  background: linear-gradient(
    to bottom,
    transparent 0%,
    var(--border-light-color) 20%,
    transparent 20%,
    transparent 25%,
    var(--border-light-color) 25%,
    transparent 25%,
    transparent 40%,
    var(--border-light-color) 40%,
    transparent 40%,
    transparent 45%,
    var(--border-light-color) 45%,
    transparent 45%,
    transparent 60%,
    var(--border-light-color) 60%,
    transparent 60%,
    transparent 65%,
    var(--border-light-color) 65%,
    transparent 65%
  );
}

.page-actions {
  position: absolute;
  top: 4px;
  right: 4px;
  display: flex;
  gap: 4px;
  z-index: 10;
}

.action-btn {
  width: 24px;
  height: 24px;
  border-radius: 4px;
  background: var(--white-color);
  border: 1px solid var(--border-color);
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all var(--transition-fast);
}

.action-btn:hover {
  background: var(--primary-light-color);
  border-color: var(--primary-color);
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

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.modal-content {
  background: var(--white-color);
  border-radius: 12px;
  padding: 32px;
  max-width: 400px;
  width: 90%;
  text-align: center;
  box-shadow: var(--shadow-lg);
}

.modal-content h3 {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 12px;
}

.modal-content p {
  font-size: 14px;
  color: var(--text-secondary-color);
  margin-bottom: 24px;
}

.modal-actions {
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
  
  .toolbar {
    flex-direction: column;
  }
  
  .tool-group {
    border-right: none;
    border-bottom: 1px solid var(--border-color);
    padding-right: 0;
    padding-bottom: 12px;
  }
  
  .tool-group:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }
  
  .pages-grid {
    grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
    gap: 8px;
  }
  
  .result-actions,
  .modal-actions {
    flex-direction: column;
  }
}
</style>
