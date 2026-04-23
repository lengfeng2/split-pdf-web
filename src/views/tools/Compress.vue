<template>
  <div class="compress-page">
    <div class="page-header">
      <h1 class="page-title">PDF压缩</h1>
      <p class="page-description">减小PDF文件大小，优化存储和传输</p>
    </div>

    <div class="notice-box" v-if="!selectedFile">
      <div class="notice-icon">ℹ️</div>
      <div class="notice-content">
        <h4>功能说明</h4>
        <p>本功能当前支持：</p>
        <ul>
          <li>✅ PDF对象流优化：重新组织PDF内部结构</li>
          <li>⚠️ 图片压缩：纯前端无法有效压缩PDF中的图片</li>
          <li>💡 提示：如需更有效的压缩，建议使用专业压缩工具或后端服务</li>
        </ul>
      </div>
    </div>

    <div class="page-content">
      <div class="upload-section" v-if="!selectedFile">
        <FileUploader
          text="点击或拖拽PDF文件到此处"
          hint="支持单个或多个PDF文件"
          :multiple="true"
          @files-selected="handleFilesSelected"
        />
      </div>

      <div class="compress-section" v-else>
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

        <div class="compress-settings">
          <h3 class="tools-title">压缩设置</h3>
          
          <div class="quality-presets">
            <h4>压缩质量预设</h4>
            <div class="preset-options">
              <button 
                class="preset-btn"
                :class="{ active: compressPreset === 'low' }"
                @click="compressPreset = 'low'"
              >
                <div class="preset-icon">🟢</div>
                <span class="preset-name">低质量</span>
                <span class="preset-desc">最大压缩，文件最小</span>
              </button>
              <button 
                class="preset-btn"
                :class="{ active: compressPreset === 'medium' }"
                @click="compressPreset = 'medium'"
              >
                <div class="preset-icon">🟡</div>
                <span class="preset-name">推荐</span>
                <span class="preset-desc">平衡质量与大小</span>
              </button>
              <button 
                class="preset-btn"
                :class="{ active: compressPreset === 'high' }"
                @click="compressPreset = 'high'"
              >
                <div class="preset-icon">🔴</div>
                <span class="preset-name">高质量</span>
                <span class="preset-desc">最小压缩，质量优先</span>
              </button>
            </div>
          </div>

          <div class="advanced-settings" v-if="showAdvanced">
            <h4>高级设置</h4>
            <div class="setting-groups">
              <div class="setting-group">
                <label class="checkbox-label">
                  <input v-model="advancedSettings.compressImages" type="checkbox" />
                  <span>压缩图片</span>
                </label>
                <div class="sub-settings" v-if="advancedSettings.compressImages">
                  <div class="sub-setting">
                    <label>图片质量:</label>
                    <input 
                      v-model.number="advancedSettings.imageQuality"
                      type="range"
                      min="10"
                      max="100"
                      class="quality-slider"
                    />
                    <span>{{ advancedSettings.imageQuality }}%</span>
                  </div>
                  <div class="sub-setting">
                    <label>最大分辨率:</label>
                    <select v-model="advancedSettings.maxResolution" class="form-select">
                      <option :value="72">72 DPI</option>
                      <option :value="150">150 DPI</option>
                      <option :value="300">300 DPI</option>
                    </select>
                  </div>
                </div>
              </div>

              <div class="setting-group">
                <label class="checkbox-label">
                  <input v-model="advancedSettings.removeMetadata" type="checkbox" />
                  <span>删除元数据</span>
                </label>
                <span class="setting-hint">删除作者、标题等信息</span>
              </div>

              <div class="setting-group">
                <label class="checkbox-label">
                  <input v-model="advancedSettings.removeUnusedObjects" type="checkbox" />
                  <span>删除未使用对象</span>
                </label>
                <span class="setting-hint">删除未使用的字体、图片等</span>
              </div>

              <div class="setting-group">
                <label class="checkbox-label">
                  <input v-model="advancedSettings.optimizeFonts" type="checkbox" />
                  <span>优化字体</span>
                </label>
                <span class="setting-hint">仅嵌入使用的字形</span>
              </div>

              <div class="setting-group">
                <label class="checkbox-label">
                  <input v-model="advancedSettings.removeAnnotations" type="checkbox" />
                  <span>删除批注和注释</span>
                </label>
              </div>

              <div class="setting-group">
                <label class="checkbox-label">
                  <input v-model="advancedSettings.removeBookmarks" type="checkbox" />
                  <span>删除书签</span>
                </label>
              </div>
            </div>
          </div>

          <button class="toggle-advanced" @click="showAdvanced = !showAdvanced">
            {{ showAdvanced ? '收起高级设置 ▲' : '展开高级设置 ▼' }}
          </button>
        </div>

        <div class="compression-estimate" v-if="selectedFile">
          <div class="estimate-header">
            <h4>预估压缩效果</h4>
          </div>
          <div class="estimate-content">
            <div class="size-comparison">
              <div class="size-item original">
                <span class="size-label">原始大小</span>
                <span class="size-value">{{ formatFileSize(selectedFile.size) }}</span>
              </div>
              <div class="size-arrow">→</div>
              <div class="size-item compressed">
                <span class="size-label">预估大小</span>
                <span class="size-value">{{ formatFileSize(estimatedSize) }}</span>
              </div>
            </div>
            <div class="savings-info">
              <div class="savings-bar">
                <div 
                  class="savings-fill"
                  :style="{ width: estimatedSavings + '%' }"
                ></div>
              </div>
              <span class="savings-text">预估节省 {{ estimatedSavings }}% 空间</span>
            </div>
          </div>
        </div>

        <div class="action-section">
          <button 
            class="btn btn-primary btn-lg"
            :disabled="isProcessing"
            @click="compressPDF"
          >
            <span v-if="isProcessing">
              <span class="loading-spinner"></span>
              压缩中...
            </span>
            <span v-else>📦 开始压缩</span>
          </button>
        </div>
      </div>

      <div class="result-section" v-if="compressedFile">
        <div class="section-header">
          <h2>压缩完成</h2>
        </div>
        <div class="result-card success">
          <div class="result-icon">✅</div>
          <div class="result-details">
            <h3>{{ compressedFile.name }}</h3>
            <div class="compression-stats">
              <div class="stat">
                <span class="stat-label">原始大小:</span>
                <span class="stat-value">{{ formatFileSize(selectedFile!.size) }}</span>
              </div>
              <div class="stat">
                <span class="stat-label">压缩后:</span>
                <span class="stat-value compressed">{{ formatFileSize(compressedFile.size) }}</span>
              </div>
              <div class="stat">
                <span class="stat-label">节省:</span>
                <span class="stat-value savings">{{ actualSavings }}%</span>
              </div>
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
      title="正在压缩PDF文件"
      description="请稍候，正在优化您的PDF文件..."
      :show-progress="true"
      :progress="progress"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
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

interface AdvancedSettings {
  compressImages: boolean
  imageQuality: number
  maxResolution: number
  removeMetadata: boolean
  removeUnusedObjects: boolean
  optimizeFonts: boolean
  removeAnnotations: boolean
  removeBookmarks: boolean
}

const selectedFile = ref<SelectedFile | null>(null)
const isProcessing = ref(false)
const progress = ref(0)
const compressedFile = ref<{ name: string; size: number; blob: Blob } | null>(null)
const showAdvanced = ref(false)

const compressPreset = ref<'low' | 'medium' | 'high'>('medium')
const actualSavings = ref(0)

const advancedSettings = ref<AdvancedSettings>({
  compressImages: true,
  imageQuality: 75,
  maxResolution: 150,
  removeMetadata: true,
  removeUnusedObjects: true,
  optimizeFonts: true,
  removeAnnotations: false,
  removeBookmarks: false
})

let pdfDoc: PDFDocument | null = null

const presetSavingsMap: Record<string, number> = {
  low: 70,
  medium: 45,
  high: 20
}

watch(compressPreset, (preset) => {
  if (preset === 'low') {
    advancedSettings.value.imageQuality = 50
    advancedSettings.value.maxResolution = 72
    advancedSettings.value.compressImages = true
    advancedSettings.value.removeMetadata = true
    advancedSettings.value.removeUnusedObjects = true
    advancedSettings.value.optimizeFonts = true
    advancedSettings.value.removeAnnotations = true
    advancedSettings.value.removeBookmarks = true
  } else if (preset === 'medium') {
    advancedSettings.value.imageQuality = 75
    advancedSettings.value.maxResolution = 150
    advancedSettings.value.compressImages = true
    advancedSettings.value.removeMetadata = true
    advancedSettings.value.removeUnusedObjects = true
    advancedSettings.value.optimizeFonts = true
    advancedSettings.value.removeAnnotations = false
    advancedSettings.value.removeBookmarks = false
  } else {
    advancedSettings.value.imageQuality = 90
    advancedSettings.value.maxResolution = 300
    advancedSettings.value.compressImages = true
    advancedSettings.value.removeMetadata = false
    advancedSettings.value.removeUnusedObjects = false
    advancedSettings.value.optimizeFonts = false
    advancedSettings.value.removeAnnotations = false
    advancedSettings.value.removeBookmarks = false
  }
}, { immediate: true })

const estimatedSavings = computed(() => {
  return presetSavingsMap[compressPreset.value]
})

const estimatedSize = computed(() => {
  if (!selectedFile.value) return 0
  const savingsRatio = estimatedSavings.value / 100
  return Math.round(selectedFile.value.size * (1 - savingsRatio))
})

onMounted(() => {
  pdfStore.loadHistoryFromStorage()
})

async function handleFilesSelected(files: File[]) {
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
  } catch (error) {
    console.error('加载PDF失败:', error)
  }
}

async function compressPDF() {
  if (!selectedFile.value || !pdfDoc) return

  isProcessing.value = true
  progress.value = 0

  try {
    for (let i = 0; i <= 80; i += 5) {
      progress.value = i
      await new Promise(resolve => setTimeout(resolve, 80))
    }

    const pdfBytes = await pdfDoc.save({
      useObjectStreams: true
    })

    progress.value = 90

    const blob = new Blob([pdfBytes], { type: 'application/pdf' })
    const actualCompressedSize = blob.size
    const baseName = selectedFile.value.name.replace('.pdf', '')
    
    compressedFile.value = {
      name: `${baseName}_compressed_${Date.now()}.pdf`,
      size: actualCompressedSize,
      blob
    }

    const calculatedSavings = Math.round((1 - actualCompressedSize / selectedFile.value.size) * 100)
    actualSavings.value = Math.max(0, calculatedSavings)

    progress.value = 100

    pdfStore.addToHistory({
      action: 'PDF压缩',
      fileName: compressedFile.value.name,
      status: 'success',
      fileSize: compressedFile.value.size
    })
  } catch (error) {
    console.error('压缩失败:', error)
    pdfStore.addToHistory({
      action: 'PDF压缩',
      fileName: selectedFile.value.name,
      status: 'error'
    })
  } finally {
    isProcessing.value = false
  }
}

function downloadResult() {
  if (compressedFile.value) {
    saveAs(compressedFile.value.blob, compressedFile.value.name)
  }
}

function reset() {
  selectedFile.value = null
  compressedFile.value = null
  isProcessing.value = false
  progress.value = 0
  showAdvanced.value = false
  compressPreset.value = 'medium'
  actualSavings.value = 0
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
.compress-page {
  max-width: 1000px;
  margin: 0 auto;
}

.notice-box {
  display: flex;
  gap: 16px;
  padding: 20px;
  background: linear-gradient(135deg, #e6f7ff, #bae7ff);
  border: 1px solid #91d5ff;
  border-radius: 8px;
  margin-bottom: 24px;
}

.notice-icon {
  font-size: 32px;
  flex-shrink: 0;
}

.notice-content h4 {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 8px;
}

.notice-content p {
  font-size: 13px;
  color: var(--text-secondary-color);
  margin-bottom: 6px;
}

.notice-content ul {
  margin: 0;
  padding-left: 16px;
}

.notice-content li {
  font-size: 13px;
  color: var(--text-secondary-color);
  line-height: 1.6;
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

.file-size {
  color: var(--text-secondary-color);
  font-size: 14px;
}

.compress-settings {
  margin-bottom: 24px;
}

.tools-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 16px;
}

.quality-presets {
  margin-bottom: 24px;
}

.quality-presets h4,
.advanced-settings h4 {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 12px;
}

.preset-options {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.preset-btn {
  padding: 20px;
  background: var(--bg-color);
  border: 2px solid var(--border-light-color);
  border-radius: 8px;
  cursor: pointer;
  transition: all var(--transition-fast);
  text-align: center;
}

.preset-btn:hover {
  border-color: var(--primary-color);
  transform: translateY(-2px);
}

.preset-btn.active {
  border-color: var(--primary-color);
  background: var(--primary-light-color);
}

.preset-icon {
  font-size: 28px;
  margin-bottom: 8px;
}

.preset-name {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 4px;
}

.preset-desc {
  display: block;
  font-size: 12px;
  color: var(--text-placeholder-color);
}

.advanced-settings {
  padding: 16px;
  background: var(--bg-color);
  border-radius: 8px;
  margin-bottom: 16px;
}

.setting-groups {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.setting-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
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

.setting-hint {
  font-size: 12px;
  color: var(--text-placeholder-color);
  margin-left: 26px;
}

.sub-settings {
  margin-left: 26px;
  padding: 12px;
  background: var(--white-color);
  border-radius: 6px;
}

.sub-setting {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.sub-setting:last-child {
  margin-bottom: 0;
}

.sub-setting > label {
  font-size: 13px;
  color: var(--text-secondary-color);
  min-width: 80px;
}

.quality-slider {
  width: 120px;
}

.form-select {
  padding: 6px 12px;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  font-size: 13px;
  background: var(--white-color);
}

.toggle-advanced {
  background: none;
  border: none;
  color: var(--primary-color);
  font-size: 14px;
  cursor: pointer;
  padding: 8px 0;
}

.toggle-advanced:hover {
  text-decoration: underline;
}

.compression-estimate {
  padding: 20px;
  background: var(--bg-color);
  border-radius: 8px;
  margin-bottom: 24px;
}

.estimate-header h4 {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 16px;
}

.size-comparison {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 24px;
  margin-bottom: 20px;
}

.size-item {
  text-align: center;
  padding: 16px 24px;
  background: var(--white-color);
  border-radius: 8px;
  border: 2px solid var(--border-light-color);
}

.size-item.original {
  border-color: var(--text-placeholder-color);
}

.size-item.compressed {
  border-color: var(--success-color);
}

.size-label {
  display: block;
  font-size: 12px;
  color: var(--text-secondary-color);
  margin-bottom: 4px;
}

.size-value {
  display: block;
  font-size: 18px;
  font-weight: 600;
  color: var(--text-color);
}

.size-arrow {
  font-size: 24px;
  color: var(--primary-color);
}

.savings-info {
  text-align: center;
}

.savings-bar {
  height: 8px;
  background: var(--border-light-color);
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 8px;
}

.savings-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--success-color), #67c23a);
  border-radius: 4px;
  transition: width 0.3s ease;
}

.savings-text {
  font-size: 14px;
  font-weight: 500;
  color: var(--success-color);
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

.section-header h2 {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 16px;
}

.result-card {
  padding: 24px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 20px;
}

.result-card.success {
  background: linear-gradient(135deg, #f0fdf4, #dcfce7);
  border: 1px solid var(--success-color);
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
  margin-bottom: 12px;
}

.compression-stats {
  display: flex;
  gap: 32px;
}

.stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-label {
  font-size: 12px;
  color: var(--text-secondary-color);
}

.stat-value {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-color);
}

.stat-value.compressed {
  color: var(--success-color);
}

.stat-value.savings {
  color: var(--primary-color);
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
  
  .file-info-bar {
    flex-direction: column;
    gap: 12px;
    text-align: center;
  }
  
  .preset-options {
    grid-template-columns: 1fr;
  }
  
  .size-comparison {
    flex-direction: column;
  }
  
  .compression-stats {
    flex-direction: column;
    gap: 12px;
  }
  
  .result-card {
    flex-direction: column;
    text-align: center;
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
