<template>
  <header class="header">
    <div class="header-container">
      <router-link to="/" class="logo">
        <span class="logo-icon">📄</span>
        <span class="logo-text">PDF工具平台</span>
      </router-link>
      <nav class="nav-menu">
        <router-link 
          v-for="item in navItems" 
          :key="item.path"
          :to="item.path"
          :class="{ active: $route.path === item.path }"
          class="nav-item"
        >
          <span class="nav-icon">{{ item.icon }}</span>
          <span class="nav-label">{{ item.label }}</span>
        </router-link>
      </nav>
      <div class="header-actions">
        <router-link to="/history" class="nav-item">
          <span class="nav-icon">📋</span>
          <span class="nav-label">历史记录</span>
        </router-link>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
const navItems = [
  { path: '/', label: '首页', icon: '🏠' },
  { path: '/merge', label: '合并', icon: '➕' },
  { path: '/split', label: '拆分', icon: '✂️' },
  { path: '/edit', label: '编辑', icon: '✏️' },
  { path: '/sign', label: '签名', icon: '✍️' },
  { path: '/redact', label: '脱敏', icon: '🔒' },
  { path: '/convert', label: '转换', icon: '🔄' },
  { path: '/ocr', label: 'OCR', icon: '📷' },
  { path: '/compress', label: '压缩', icon: '📦' },
  { path: '/batch', label: '批处理', icon: '⚡' }
]
</script>

<style scoped>
.header {
  background-color: var(--white-color);
  border-bottom: 1px solid var(--border-light-color);
  box-shadow: var(--shadow-sm);
  position: sticky;
  top: 0;
  z-index: 1000;
}

.header-container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 20px;
  height: var(--header-height);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.logo {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 20px;
  font-weight: 600;
  color: var(--text-color);
}

.logo-icon {
  font-size: 28px;
}

.logo-text {
  background: linear-gradient(135deg, var(--primary-color), #667eea);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.nav-menu {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 1;
  justify-content: center;
  overflow-x: auto;
  padding: 0 20px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 13px;
  color: var(--text-secondary-color);
  transition: all var(--transition-fast);
  white-space: nowrap;
}

.nav-item:hover {
  background-color: var(--primary-light-color);
  color: var(--primary-color);
}

.nav-item.active {
  background-color: var(--primary-light-color);
  color: var(--primary-color);
  font-weight: 500;
}

.nav-icon {
  font-size: 14px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

@media (max-width: 1024px) {
  .header-container {
    padding: 0 10px;
  }
  
  .nav-menu {
    gap: 2px;
    padding: 0 10px;
  }
  
  .nav-item {
    padding: 6px 8px;
    font-size: 12px;
  }
  
  .nav-label {
    display: none;
  }
}

@media (max-width: 768px) {
  .nav-menu {
    display: none;
  }
  
  .logo-text {
    font-size: 16px;
  }
}
</style>
