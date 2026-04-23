<template>
  <div class="processing-overlay" v-if="visible">
    <div class="processing-content">
      <div class="processing-spinner">
        <div class="spinner"></div>
      </div>
      <div class="processing-text">
        <h3>{{ title }}</h3>
        <p>{{ description }}</p>
      </div>
      <div class="progress-section" v-if="showProgress">
        <div class="progress-bar">
          <div class="progress-fill" :style="{ width: progress + '%' }"></div>
        </div>
        <div class="progress-text">{{ progress }}%</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  visible: boolean
  title?: string
  description?: string
  showProgress?: boolean
  progress?: number
}

withDefaults(defineProps<Props>(), {
  title: '处理中...',
  description: '请稍候，正在处理您的文件',
  showProgress: false,
  progress: 0
})
</script>

<style scoped>
.processing-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  backdrop-filter: blur(4px);
}

.processing-content {
  background-color: var(--white-color);
  border-radius: 12px;
  padding: 40px 60px;
  text-align: center;
  box-shadow: var(--shadow-lg);
  max-width: 400px;
  width: 90%;
}

.processing-spinner {
  margin-bottom: 24px;
}

.spinner {
  width: 48px;
  height: 48px;
  border: 4px solid var(--border-light-color);
  border-top-color: var(--primary-color);
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.processing-text h3 {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 8px;
}

.processing-text p {
  font-size: 14px;
  color: var(--text-secondary-color);
  margin-bottom: 24px;
}

.progress-section {
  margin-top: 20px;
}

.progress-bar {
  height: 8px;
  background-color: var(--border-light-color);
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 8px;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--primary-color), #667eea);
  border-radius: 4px;
  transition: width 0.3s ease;
}

.progress-text {
  font-size: 14px;
  font-weight: 500;
  color: var(--primary-color);
}
</style>
