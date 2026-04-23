<template>
  <div class="history-page">
    <div class="page-header">
      <h1 class="page-title">历史记录</h1>
      <p class="page-description">查看您的PDF处理历史记录</p>
    </div>

    <div class="page-content">
      <div class="history-controls" v-if="pdfStore.history.length > 0">
        <div class="search-box">
          <input 
            v-model="searchTerm"
            type="text"
            placeholder="搜索文件名或操作类型..."
            class="search-input"
          />
        </div>
        <div class="filter-box">
          <select v-model="filterType" class="filter-select">
            <option value="all">全部操作</option>
            <option value="PDF合并">PDF合并</option>
            <option value="PDF拆分">PDF拆分</option>
            <option value="PDF编辑">PDF编辑</option>
            <option value="PDF签名">PDF签名</option>
            <option value="PDF脱敏">PDF脱敏</option>
            <option value="格式转换">格式转换</option>
            <option value="OCR识别">OCR识别</option>
            <option value="PDF压缩">PDF压缩</option>
            <option value="批处理">批处理</option>
          </select>
        </div>
        <button class="btn btn-danger btn-sm" @click="confirmClearHistory">
          清空历史
        </button>
      </div>

      <div class="empty-state" v-if="filteredHistory.length === 0">
        <div class="empty-icon">📋</div>
        <h3 v-if="pdfStore.history.length === 0">暂无历史记录</h3>
        <h3 v-else>没有找到匹配的记录</h3>
        <p v-if="pdfStore.history.length === 0">
          您的PDF处理记录将显示在这里
        </p>
        <p v-else>
          尝试调整搜索条件或筛选器
        </p>
        <router-link to="/" class="btn btn-primary" v-if="pdfStore.history.length === 0">
          开始使用
        </router-link>
      </div>

      <div class="history-list" v-else>
        <div 
          v-for="item in filteredHistory" 
          :key="item.id"
          class="history-item"
          :class="item.status"
        >
          <div class="history-icon">
            {{ getActionIcon(item.action) }}
          </div>
          <div class="history-details">
            <h4 class="history-action">{{ item.action }}</h4>
            <p class="history-filename">{{ item.fileName }}</p>
            <div class="history-meta">
              <span class="history-time">
                {{ formatDateTime(item.timestamp) }}
              </span>
              <span v-if="item.fileSize" class="history-size">
                {{ formatFileSize(item.fileSize) }}
              </span>
              <span class="history-status" :class="item.status">
                {{ item.status === 'success' ? '成功' : item.status === 'error' ? '失败' : '处理中' }}
              </span>
            </div>
          </div>
          <div class="history-actions">
            <button 
              class="btn btn-secondary btn-sm"
              v-if="item.status === 'success'"
              @click="goToTool(item.action)"
            >
              再次使用
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="modal-overlay" v-if="showConfirmModal">
      <div class="modal-content">
        <h3>确认清空历史记录</h3>
        <p>此操作将删除所有历史记录，且无法恢复。确定要继续吗？</p>
        <div class="modal-actions">
          <button class="btn btn-secondary" @click="showConfirmModal = false">
            取消
          </button>
          <button class="btn btn-danger" @click="clearHistory">
            确认清空
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { usePDFStore } from '@/stores/pdfStore'

const pdfStore = usePDFStore()
const router = useRouter()

const searchTerm = ref('')
const filterType = ref('all')
const showConfirmModal = ref(false)

const filteredHistory = computed(() => {
  let history = pdfStore.history.slice()
  
  if (searchTerm.value) {
    const term = searchTerm.value.toLowerCase()
    history = history.filter(item => 
      item.fileName.toLowerCase().includes(term) ||
      item.action.toLowerCase().includes(term)
    )
  }
  
  if (filterType.value !== 'all') {
    history = history.filter(item => item.action === filterType.value)
  }
  
  return history
})

onMounted(() => {
  pdfStore.loadHistoryFromStorage()
})

function getActionIcon(action: string): string {
  const icons: Record<string, string> = {
    'PDF合并': '➕',
    'PDF拆分': '✂️',
    'PDF编辑': '✏️',
    'PDF签名': '✍️',
    'PDF脱敏': '🔒',
    '格式转换': '🔄',
    'OCR识别': '📷',
    'PDF压缩': '📦',
    '批处理': '⚡'
  }
  return icons[action] || '📄'
}

function formatDateTime(date: Date): string {
  const d = new Date(date)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  
  if (diff < 60000) {
    return '刚刚'
  }
  
  if (diff < 3600000) {
    return `${Math.floor(diff / 60000)} 分钟前`
  }
  
  if (diff < 86400000) {
    return `${Math.floor(diff / 3600000)} 小时前`
  }
  
  if (diff < 604800000) {
    return `${Math.floor(diff / 86400000)} 天前`
  }
  
  return d.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

function confirmClearHistory() {
  showConfirmModal.value = true
}

function clearHistory() {
  pdfStore.clearHistory()
  showConfirmModal.value = false
}

function goToTool(action: string) {
  const routes: Record<string, string> = {
    'PDF合并': '/merge',
    'PDF拆分': '/split',
    'PDF编辑': '/edit',
    'PDF签名': '/sign',
    'PDF脱敏': '/redact',
    '格式转换': '/convert',
    'OCR识别': '/ocr',
    'PDF压缩': '/compress',
    '批处理': '/batch'
  }
  
  const route = routes[action]
  if (route) {
    router.push(route)
  }
}
</script>

<style scoped>
.history-page {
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

.history-controls {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
  align-items: center;
}

.search-box {
  flex: 1;
}

.search-input {
  width: 100%;
  padding: 10px 16px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  font-size: 14px;
  transition: border-color var(--transition-fast);
}

.search-input:focus {
  border-color: var(--primary-color);
  outline: none;
}

.filter-select {
  padding: 10px 16px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  font-size: 14px;
  background: var(--white-color);
  cursor: pointer;
}

.filter-select:focus {
  border-color: var(--primary-color);
  outline: none;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 20px;
  opacity: 0.5;
}

.empty-state h3 {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 8px;
}

.empty-state p {
  font-size: 14px;
  color: var(--text-secondary-color);
  margin-bottom: 24px;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.history-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background: var(--bg-color);
  border-radius: 8px;
  border: 1px solid var(--border-light-color);
  transition: all var(--transition-fast);
}

.history-item:hover {
  border-color: var(--primary-color);
  box-shadow: var(--shadow-sm);
}

.history-item.success {
  border-left: 3px solid var(--success-color);
}

.history-item.error {
  border-left: 3px solid var(--danger-color);
}

.history-item.processing {
  border-left: 3px solid var(--warning-color);
}

.history-icon {
  font-size: 32px;
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--white-color);
  border-radius: 8px;
  box-shadow: var(--shadow-sm);
}

.history-details {
  flex: 1;
  min-width: 0;
}

.history-action {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 2px;
}

.history-filename {
  font-size: 13px;
  color: var(--text-secondary-color);
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 300px;
}

.history-meta {
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: var(--text-placeholder-color);
}

.history-status {
  font-weight: 500;
}

.history-status.success {
  color: var(--success-color);
}

.history-status.error {
  color: var(--danger-color);
}

.history-status.processing {
  color: var(--warning-color);
}

.history-actions {
  flex-shrink: 0;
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

@media (max-width: 768px) {
  .page-content {
    padding: 20px;
  }
  
  .history-controls {
    flex-direction: column;
    align-items: stretch;
  }
  
  .history-item {
    flex-direction: column;
    align-items: flex-start;
    text-align: left;
  }
  
  .history-actions {
    width: 100%;
  }
  
  .history-actions .btn {
    width: 100%;
  }
}
</style>
