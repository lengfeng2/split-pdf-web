import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { PDFDocument, PDFPage } from 'pdf-lib'

export interface PDFFile {
  id: string
  name: string
  file: File
  size: number
  pageCount: number
  pages: PDFPage[] | null
  doc: PDFDocument | null
  thumbnail: string | null
}

export interface HistoryItem {
  id: string
  action: string
  fileName: string
  timestamp: Date
  status: 'success' | 'error' | 'processing'
  fileSize?: number
  resultUrl?: string
}

export const usePDFStore = defineStore('pdf', () => {
  const files = ref<PDFFile[]>([])
  const currentAction = ref<string>('')
  const isProcessing = ref(false)
  const progress = ref(0)
  const history = ref<HistoryItem[]>([])
  const error = ref<string | null>(null)

  const fileCount = computed(() => files.value.length)
  const totalSize = computed(() => files.value.reduce((sum, f) => sum + f.size, 0))

  function addFile(file: PDFFile) {
    files.value.push(file)
  }

  function removeFile(id: string) {
    const index = files.value.findIndex(f => f.id === id)
    if (index !== -1) {
      files.value.splice(index, 1)
    }
  }

  function clearFiles() {
    files.value = []
  }

  function updateFile(id: string, updates: Partial<PDFFile>) {
    const file = files.value.find(f => f.id === id)
    if (file) {
      Object.assign(file, updates)
    }
  }

  function setCurrentAction(action: string) {
    currentAction.value = action
  }

  function startProcessing() {
    isProcessing.value = true
    progress.value = 0
    error.value = null
  }

  function stopProcessing(success: boolean, errorMessage?: string) {
    isProcessing.value = false
    if (!success && errorMessage) {
      error.value = errorMessage
    }
  }

  function setProgress(value: number) {
    progress.value = Math.min(100, Math.max(0, value))
  }

  function addToHistory(item: Omit<HistoryItem, 'id' | 'timestamp'>) {
    const historyItem: HistoryItem = {
      id: Date.now().toString(),
      timestamp: new Date(),
      ...item
    }
    history.value.unshift(historyItem)
    
    if (history.value.length > 100) {
      history.value = history.value.slice(0, 100)
    }
    
    saveHistoryToStorage()
  }

  function clearHistory() {
    history.value = []
    localStorage.removeItem('pdf-history')
  }

  function loadHistoryFromStorage() {
    const stored = localStorage.getItem('pdf-history')
    if (stored) {
      try {
        const parsed = JSON.parse(stored)
        history.value = parsed.map((item: any) => ({
          ...item,
          timestamp: new Date(item.timestamp)
        }))
      } catch {
        history.value = []
      }
    }
  }

  function saveHistoryToStorage() {
    localStorage.setItem('pdf-history', JSON.stringify(history.value))
  }

  function clearError() {
    error.value = null
  }

  return {
    files,
    currentAction,
    isProcessing,
    progress,
    history,
    error,
    fileCount,
    totalSize,
    addFile,
    removeFile,
    clearFiles,
    updateFile,
    setCurrentAction,
    startProcessing,
    stopProcessing,
    setProgress,
    addToHistory,
    clearHistory,
    loadHistoryFromStorage,
    saveHistoryToStorage,
    clearError
  }
})
