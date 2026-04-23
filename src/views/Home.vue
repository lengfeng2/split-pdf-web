<template>
  <div class="home-page">
    <section class="hero-section">
      <div class="hero-content">
        <h1 class="hero-title">
          专业的<span class="highlight">在线PDF</span>处理工具
        </h1>
        <p class="hero-description">
          无需安装任何软件，直接在浏览器中完成PDF合并、拆分、编辑、签名、转换等操作。
          所有处理均在本地完成，保护您的数据安全。
        </p>
        <div class="hero-features">
          <div class="feature-item">
            <span class="feature-icon">🔒</span>
            <span class="feature-text">本地处理，数据安全</span>
          </div>
          <div class="feature-item">
            <span class="feature-icon">⚡</span>
            <span class="feature-text">极速处理，无需等待</span>
          </div>
          <div class="feature-item">
            <span class="feature-icon">💰</span>
            <span class="feature-text">完全免费，无限制使用</span>
          </div>
        </div>
      </div>
      <div class="hero-visual">
        <div class="pdf-preview">
          <div class="pdf-page page-1"></div>
          <div class="pdf-page page-2"></div>
          <div class="pdf-page page-3"></div>
        </div>
      </div>
    </section>

    <section class="tools-section">
      <h2 class="section-title">核心功能</h2>
      <p class="section-subtitle">选择您需要的PDF处理功能，开始高效工作</p>
      
      <div class="tools-grid">
        <router-link 
          v-for="tool in tools" 
          :key="tool.path"
          :to="tool.path"
          class="tool-card"
        >
          <div class="tool-icon" :style="{ backgroundColor: tool.color }">
            {{ tool.icon }}
          </div>
          <h3 class="tool-title">{{ tool.title }}</h3>
          <p class="tool-description">{{ tool.description }}</p>
        </router-link>
      </div>
    </section>

    <section class="how-it-works-section">
      <h2 class="section-title">如何使用</h2>
      <p class="section-subtitle">简单三步，完成PDF处理</p>
      
      <div class="steps-container">
        <div class="step-item">
          <div class="step-number">1</div>
          <div class="step-icon">📁</div>
          <h3 class="step-title">上传文件</h3>
          <p class="step-description">将PDF文件拖放到上传区域，或点击选择文件</p>
        </div>
        <div class="step-arrow">→</div>
        <div class="step-item">
          <div class="step-number">2</div>
          <div class="step-icon">⚙️</div>
          <h3 class="step-title">设置选项</h3>
          <p class="step-description">根据需要配置处理参数，如页码范围、质量等级等</p>
        </div>
        <div class="step-arrow">→</div>
        <div class="step-item">
          <div class="step-number">3</div>
          <div class="step-icon">💾</div>
          <h3 class="step-title">下载结果</h3>
          <p class="step-description">处理完成后，点击下载按钮保存到本地</p>
        </div>
      </div>
    </section>

    <section class="features-section">
      <h2 class="section-title">为什么选择我们</h2>
      <p class="section-subtitle">专业、安全、高效的PDF解决方案</p>
      
      <div class="features-grid">
        <div class="feature-card">
          <div class="feature-icon-large">🔒</div>
          <h3 class="feature-card-title">数据安全</h3>
          <p class="feature-card-description">
            所有PDF处理均在浏览器本地完成，文件不会上传到服务器，
            您的敏感数据绝对安全。
          </p>
        </div>
        <div class="feature-card">
          <div class="feature-icon-large">🚀</div>
          <h3 class="feature-card-title">极速处理</h3>
          <p class="feature-card-description">
            采用先进的WebAssembly技术，处理速度媲美桌面软件，
            大文件也能轻松应对。
          </p>
        </div>
        <div class="feature-card">
          <div class="feature-icon-large">💻</div>
          <h3 class="feature-card-title">跨平台</h3>
          <p class="feature-card-description">
            支持Windows、Mac、Linux等所有主流操作系统，
            只要有浏览器就能使用。
          </p>
        </div>
        <div class="feature-card">
          <div class="feature-icon-large">🎯</div>
          <h3 class="feature-card-title">专业功能</h3>
          <p class="feature-card-description">
            提供合并、拆分、编辑、签名、脱敏、转换、OCR、压缩等
            全套专业PDF处理功能。
          </p>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
const tools = [
  {
    path: '/merge',
    icon: '➕',
    title: 'PDF合并',
    description: '将多个PDF文件合并成一个文件',
    color: '#409eff'
  },
  {
    path: '/split',
    icon: '✂️',
    title: 'PDF拆分',
    description: '将一个PDF文件拆分成多个文件',
    color: '#67c23a'
  },
  {
    path: '/edit',
    icon: '✏️',
    title: 'PDF编辑',
    description: '添加、删除、旋转PDF页面',
    color: '#e6a23c'
  },
  {
    path: '/sign',
    icon: '✍️',
    title: 'PDF签名',
    description: '在PDF文件上添加电子签名',
    color: '#f56c6c'
  },
  {
    path: '/redact',
    icon: '🔒',
    title: 'PDF脱敏',
    description: '隐藏PDF中的敏感信息',
    color: '#909399'
  },
  {
    path: '/convert',
    icon: '🔄',
    title: '格式转换',
    description: 'PDF与Word、Excel、图片等格式互转',
    color: '#409eff'
  },
  {
    path: '/ocr',
    icon: '📷',
    title: 'OCR识别',
    description: '将扫描版PDF转换为可编辑文本',
    color: '#67c23a'
  },
  {
    path: '/compress',
    icon: '📦',
    title: 'PDF压缩',
    description: '减小PDF文件大小，优化存储',
    color: '#e6a23c'
  },
  {
    path: '/batch',
    icon: '⚡',
    title: '批处理',
    description: '批量处理多个PDF文件',
    color: '#f56c6c'
  }
]
</script>

<style scoped>
.home-page {
  padding-bottom: 60px;
}

.hero-section {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 60px;
  padding: 60px 0;
  align-items: center;
}

.hero-title {
  font-size: 42px;
  font-weight: 700;
  line-height: 1.2;
  margin-bottom: 20px;
  color: var(--text-color);
}

.highlight {
  background: linear-gradient(135deg, var(--primary-color), #667eea);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.hero-description {
  font-size: 16px;
  color: var(--text-secondary-color);
  line-height: 1.8;
  margin-bottom: 30px;
}

.hero-features {
  display: flex;
  gap: 30px;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: var(--text-secondary-color);
}

.feature-icon {
  font-size: 20px;
}

.hero-visual {
  display: flex;
  justify-content: center;
  align-items: center;
}

.pdf-preview {
  position: relative;
  width: 300px;
  height: 400px;
}

.pdf-page {
  position: absolute;
  width: 200px;
  height: 280px;
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  border-radius: 8px;
  box-shadow: var(--shadow-md);
  border: 1px solid var(--border-light-color);
}

.page-1 {
  top: 0;
  left: 0;
  z-index: 3;
  transform: rotate(-5deg);
}

.page-2 {
  top: 40px;
  left: 50px;
  z-index: 2;
  transform: rotate(2deg);
}

.page-3 {
  top: 80px;
  left: 100px;
  z-index: 1;
  transform: rotate(-3deg);
}

.section-title {
  font-size: 32px;
  font-weight: 700;
  text-align: center;
  margin-bottom: 12px;
  color: var(--text-color);
}

.section-subtitle {
  font-size: 16px;
  text-align: center;
  color: var(--text-secondary-color);
  margin-bottom: 40px;
}

.tools-section {
  padding: 60px 0;
}

.tools-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
}

.tool-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 30px 20px;
  background: var(--white-color);
  border-radius: 12px;
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--border-light-color);
  transition: all var(--transition-normal);
}

.tool-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-lg);
  border-color: var(--primary-color);
}

.tool-icon {
  width: 64px;
  height: 64px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  margin-bottom: 20px;
}

.tool-title {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 8px;
  color: var(--text-color);
}

.tool-description {
  font-size: 14px;
  color: var(--text-secondary-color);
  line-height: 1.6;
}

.how-it-works-section {
  padding: 60px 0;
}

.steps-container {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 40px;
}

.step-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 30px;
  background: var(--white-color);
  border-radius: 12px;
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--border-light-color);
  max-width: 250px;
  position: relative;
}

.step-number {
  position: absolute;
  top: -15px;
  left: 50%;
  transform: translateX(-50%);
  width: 30px;
  height: 30px;
  background: linear-gradient(135deg, var(--primary-color), #667eea);
  color: var(--white-color);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 14px;
}

.step-icon {
  font-size: 48px;
  margin-bottom: 20px;
}

.step-title {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 12px;
  color: var(--text-color);
}

.step-description {
  font-size: 14px;
  color: var(--text-secondary-color);
  line-height: 1.6;
}

.step-arrow {
  font-size: 32px;
  color: var(--primary-color);
  font-weight: 300;
}

.features-section {
  padding: 60px 0;
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 24px;
}

.feature-card {
  padding: 30px 24px;
  background: var(--white-color);
  border-radius: 12px;
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--border-light-color);
  text-align: center;
  transition: all var(--transition-normal);
}

.feature-card:hover {
  box-shadow: var(--shadow-md);
  border-color: var(--primary-color);
}

.feature-icon-large {
  font-size: 48px;
  margin-bottom: 20px;
}

.feature-card-title {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 12px;
  color: var(--text-color);
}

.feature-card-description {
  font-size: 14px;
  color: var(--text-secondary-color);
  line-height: 1.8;
}

@media (max-width: 1024px) {
  .hero-section {
    grid-template-columns: 1fr;
    gap: 40px;
    text-align: center;
  }
  
  .hero-title {
    font-size: 32px;
  }
  
  .hero-features {
    justify-content: center;
    flex-wrap: wrap;
  }
  
  .tools-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .steps-container {
    flex-direction: column;
  }
  
  .step-arrow {
    transform: rotate(90deg);
  }
  
  .features-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .hero-title {
    font-size: 28px;
  }
  
  .hero-description {
    font-size: 14px;
  }
  
  .tools-grid {
    grid-template-columns: 1fr;
  }
  
  .features-grid {
    grid-template-columns: 1fr;
  }
  
  .section-title {
    font-size: 24px;
  }
}
</style>
