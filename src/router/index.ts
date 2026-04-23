import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router'
import Home from '@/views/Home.vue'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'Home',
    component: Home,
    meta: { title: '首页 - PDF工具平台' }
  },
  {
    path: '/merge',
    name: 'Merge',
    component: () => import('@/views/tools/Merge.vue'),
    meta: { title: 'PDF合并 - PDF工具平台' }
  },
  {
    path: '/split',
    name: 'Split',
    component: () => import('@/views/tools/Split.vue'),
    meta: { title: 'PDF拆分 - PDF工具平台' }
  },
  {
    path: '/edit',
    name: 'Edit',
    component: () => import('@/views/tools/Edit.vue'),
    meta: { title: 'PDF编辑 - PDF工具平台' }
  },
  {
    path: '/sign',
    name: 'Sign',
    component: () => import('@/views/tools/Sign.vue'),
    meta: { title: 'PDF签名 - PDF工具平台' }
  },
  {
    path: '/redact',
    name: 'Redact',
    component: () => import('@/views/tools/Redact.vue'),
    meta: { title: 'PDF脱敏 - PDF工具平台' }
  },
  {
    path: '/convert',
    name: 'Convert',
    component: () => import('@/views/tools/Convert.vue'),
    meta: { title: 'PDF格式转换 - PDF工具平台' }
  },
  {
    path: '/ocr',
    name: 'OCR',
    component: () => import('@/views/tools/OCR.vue'),
    meta: { title: 'PDF OCR - PDF工具平台' }
  },
  {
    path: '/compress',
    name: 'Compress',
    component: () => import('@/views/tools/Compress.vue'),
    meta: { title: 'PDF压缩 - PDF工具平台' }
  },
  {
    path: '/batch',
    name: 'Batch',
    component: () => import('@/views/tools/Batch.vue'),
    meta: { title: 'PDF批处理 - PDF工具平台' }
  },
  {
    path: '/history',
    name: 'History',
    component: () => import('@/views/History.vue'),
    meta: { title: '历史记录 - PDF工具平台' }
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    } else {
      return { top: 0 }
    }
  }
})

router.beforeEach((to, _from, next) => {
  document.title = to.meta.title as string || 'PDF工具平台'
  next()
})

export default router
