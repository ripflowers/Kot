<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'

const router = useRouter()
const route = useRoute()

const items = [
  { name: 'today', path: '/', label: '今天', icon: 'home' },
  { name: 'trends', path: '/trends', label: '趋势', icon: 'chart' },
  { name: 'profile', path: '/profile', label: '我的', icon: 'user' }
]

function go(path: string) {
  if (route.path !== path) router.push(path)
}
</script>

<template>
  <nav class="bottom-nav">
    <button
      v-for="it in items"
      :key="it.name"
      class="nav-btn"
      :class="{ 'nav-btn--active': route.path === it.path || (it.path === '/' && route.path === '/') }"
      @click="go(it.path)"
    >
      <span class="nav-ico" :class="`ico-${it.icon}`" aria-hidden="true"></span>
      <span class="nav-label">{{ it.label }}</span>
    </button>
  </nav>
</template>

<style scoped>
.bottom-nav {
  position: fixed;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: 480px;
  display: flex;
  justify-content: space-around;
  align-items: stretch;
  padding: 8px 12px calc(8px + var(--safe-bottom));
  background: color-mix(in srgb, var(--surface) 88%, transparent);
  backdrop-filter: saturate(180%) blur(18px);
  -webkit-backdrop-filter: saturate(180%) blur(18px);
  border-top: 1px solid var(--surface-3);
  z-index: 50;
}
.nav-btn {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 6px 0;
  border-radius: 14px;
  color: var(--muted);
  transition: color 0.2s ease, transform 0.15s ease;
}
.nav-btn:active {
  transform: scale(0.92);
}
.nav-btn--active {
  color: var(--brand-strong);
}
.nav-ico {
  width: 24px;
  height: 24px;
  display: block;
  background: currentColor;
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}
.nav-btn--active .nav-ico {
  transform: translateY(-1px) scale(1.05);
}
.nav-label {
  font-size: 11px;
  font-weight: 600;
}
.ico-home {
  -webkit-mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='black' d='M12 3l9 8h-3v9h-4v-6h-4v6H6v-9H3z'/></svg>")
    center / contain no-repeat;
  mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='black' d='M12 3l9 8h-3v9h-4v-6h-4v6H6v-9H3z'/></svg>")
    center / contain no-repeat;
}
.ico-chart {
  -webkit-mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='black' d='M4 20V10h4v10zm6 0V4h4v16zm6 0v-7h4v7z'/></svg>")
    center / contain no-repeat;
  mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='black' d='M4 20V10h4v10zm6 0V4h4v16zm6 0v-7h4v7z'/></svg>")
    center / contain no-repeat;
}
.ico-user {
  -webkit-mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='black' d='M12 12a4 4 0 100-8 4 4 0 000 8zm0 2c-4 0-8 2-8 5v1h16v-1c0-3-4-5-8-5z'/></svg>")
    center / contain no-repeat;
  mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='black' d='M12 12a4 4 0 100-8 4 4 0 000 8zm0 2c-4 0-8 2-8 5v1h16v-1c0-3-4-5-8-5z'/></svg>")
    center / contain no-repeat;
}
</style>
