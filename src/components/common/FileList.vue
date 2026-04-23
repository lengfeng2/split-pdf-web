<template>
  <div class="file-list" v-if="files.length > 0">
    <div class="file-list-header">
      <h3>已上传文件 ({{ files.length }})</h3>
      <button class="btn btn-secondary btn-sm" @click="$emit('clear-all')">
        清空全部
      </button>
    </div>
    <div class="file-items">
      <div 
        v-for="(file, index) in files" 
        :key="file.id || index"
        class="file-item"
        :class="{ draggable: draggable }"
      >
        <div class="file-info">
          <div class="file-drag-handle" v-if="draggable">
            <span>⋮⋮</span>
          </div>
          <div class="file-icon">📄</div>
          <div class="file-details">
            <div class="file-name">{{ file.name }}</div>
            <div class="file-meta">
              <span class="file-size">{{ formatFileSize(file.size) }}</span>
              <span class="file-order" v-if="showOrder">第 {{ index + 1 }} 个</span>
            </div>
          </div>
        </div>
        <div class="file-actions">
          <button 
            class="btn btn-secondary btn-sm" 
            @click="$emit('move-up', index)"
            v-if="draggable && index > 0"
            title="上移"
          >
            ↑
          </button>
          <button 
            class="btn btn-secondary btn-sm" 
            @click="$emit('move-down', index)"
            v-if="draggable && index < files.length - 1"
            title="下移"
          >
            ↓
          </button>
          <button 
            class="btn btn-danger btn-sm" 
            @click="$emit('remove', index)"
            title="删除"
          >
            ×
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
interface FileItem {
  id?: string
  name: string
  size: number
  [key: string]: any
}

interface Props {
  files: FileItem[]
  draggable?: boolean
  showOrder?: boolean
}

withDefaults(defineProps<Props>(), {
  draggable: false,
  showOrder: false
})

defineEmits<{
  (e: 'remove', index: number): void
  (e: 'move-up', index: number): void
  (e: 'move-down', index: number): void
  (e: 'clear-all'): void
}>()

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}
</script>

<style scoped>
.file-list {
  margin-top: 24px;
}

.file-list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.file-list-header h3 {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-color);
}

.file-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.file-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background-color: var(--white-color);
  border-radius: 8px;
  border: 1px solid var(--border-light-color);
  transition: all var(--transition-fast);
}

.file-item:hover {
  border-color: var(--primary-color);
  box-shadow: var(--shadow-sm);
}

.file-item.draggable {
  cursor: grab;
}

.file-info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 0;
}

.file-drag-handle {
  color: var(--text-placeholder-color);
  cursor: grab;
  font-size: 12px;
  user-select: none;
}

.file-icon {
  font-size: 24px;
  flex-shrink: 0;
}

.file-details {
  min-width: 0;
}

.file-name {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-color);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 300px;
}

.file-meta {
  display: flex;
  gap: 12px;
  margin-top: 2px;
}

.file-size,
.file-order {
  font-size: 12px;
  color: var(--text-placeholder-color);
}

.file-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}
</style>
