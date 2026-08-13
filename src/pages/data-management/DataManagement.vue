<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import BottomSheet from '@/components/common/BottomSheet.vue'
import { exportData, importData, resetApplication, type ExportEnvelope } from '@/application/use-cases/data'
import { todayString } from '@/utils/date'
import { addToast, refreshData } from '@/store'
import { appState } from '@/app/bootstrap'

const router = useRouter()
const fileInput = ref<HTMLInputElement | null>(null)
const importOpen = ref(false)
const importSummary = ref<ExportEnvelope | null>(null)
const importing = ref(false)

const resetOpen = ref(false)
const resetText = ref('')
const resetting = ref(false)

async function doExport() {
  const data = await exportData()
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `health-data-${todayString()}.json`
  a.click()
  URL.revokeObjectURL(url)
  addToast('已导出数据', { type: 'success' })
}

function pickFile() {
  fileInput.value?.click()
}

async function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    const text = await file.text()
    const json = JSON.parse(text)
    importSummary.value = json as ExportEnvelope
    importOpen.value = true
  } catch (err) {
    addToast('文件无法解析，请选择本应用导出的备份', { type: 'error' })
  } finally {
    input.value = ''
  }
}

async function confirmImport() {
  if (!importSummary.value) return
  importing.value = true
  try {
    await importData(importSummary.value)
    refreshData()
    importOpen.value = false
    addToast('已从备份恢复', { type: 'success' })
  } catch (err) {
    addToast((err as Error).message || '导入失败', { type: 'error' })
  } finally {
    importing.value = false
  }
}

async function confirmReset() {
  if (resetText.value !== '删除') return
  resetting.value = true
  try {
    await resetApplication()
    appState.firstLaunchCompleted = false
    resetOpen.value = false
    addToast('已清除全部数据', { type: 'info' })
    router.replace('/welcome')
  } finally {
    resetting.value = false
  }
}
</script>

<template>
  <div class="page data">
    <header class="d-head">
      <button class="back" @click="router.back()">‹</button>
      <h2>数据管理</h2>
    </header>

    <p class="d-intro">所有健康数据默认保存在当前设备。导出后可备份，或更换浏览器 / 设备时恢复。</p>

    <section class="card">
      <h3 class="sec-title">备份与恢复</h3>
      <button class="row-btn" @click="doExport">
        <span class="rb-ico">⬇️</span>
        <span class="rb-text">
          <b>导出数据</b>
          <small>下载为 JSON 文件</small>
        </span>
        <span class="rb-arrow">›</span>
      </button>
      <button class="row-btn" @click="pickFile">
        <span class="rb-ico">⬆️</span>
        <span class="rb-text">
          <b>从备份恢复</b>
          <small>导入此前导出的 JSON</small>
        </span>
        <span class="rb-arrow">›</span>
      </button>
      <input ref="fileInput" type="file" accept="application/json,.json" hidden @change="onFile" />
    </section>

    <section class="card danger">
      <h3 class="sec-title">危险操作</h3>
      <button class="row-btn danger-btn" @click="resetOpen = true">
        <span class="rb-ico">🗑️</span>
        <span class="rb-text">
          <b>清除全部数据</b>
          <small>此操作不可恢复</small>
        </span>
        <span class="rb-arrow">›</span>
      </button>
    </section>

    <!-- Import confirm -->
    <BottomSheet :open="importOpen" title="恢复数据" @close="importOpen = false">
      <div class="imp" v-if="importSummary">
        <p class="imp-note">
          这将用备份中的全部数据<strong>替换</strong>当前设备数据。若备份中有
          {{ importSummary.data.mealEntries.length }} 条饮食、
          {{ importSummary.data.weightEntries.length }} 条体重记录。
        </p>
        <p class="imp-meta">导出版本：{{ importSummary.appVersion }} · {{ new Date(importSummary.exportedAt).toLocaleString() }}</p>
      </div>
      <template #footer>
        <div class="foot">
          <button class="btn btn--ghost" @click="importOpen = false">取消</button>
          <button class="btn btn--primary" :disabled="importing" @click="confirmImport">
            {{ importing ? '恢复中…' : '确认恢复' }}
          </button>
        </div>
      </template>
    </BottomSheet>

    <!-- Reset confirm -->
    <BottomSheet :open="resetOpen" title="清除全部数据" @close="resetOpen = false">
      <div class="rst">
        <p class="rst-warn">
          这会删除本机所有饮食、体重、目标与自定义食物。Local-first 没有服务器帮你恢复，请先导出备份。
        </p>
        <div class="field-block">
          <label class="label">请输入「删除」以确认</label>
          <input class="field" type="text" v-model="resetText" placeholder="删除" />
        </div>
      </div>
      <template #footer>
        <button class="btn btn--danger btn--block btn--lg" :disabled="resetText !== '删除' || resetting" @click="confirmReset">
          {{ resetting ? '清除中…' : '确认清除' }}
        </button>
      </template>
    </BottomSheet>
  </div>
</template>

<style scoped>
.data {
  padding-top: calc(14px + var(--safe-top));
}
.d-head {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}
.back {
  font-size: 26px;
  color: var(--text-2);
  width: 34px;
}
.d-head h2 {
  font-size: 22px;
  flex: 1;
}
.d-intro {
  font-size: 13px;
  color: var(--muted);
  line-height: 1.6;
  margin-bottom: 16px;
}
.card {
  margin-bottom: 14px;
  animation: fadeUp 0.4s ease both;
}
.card:nth-of-type(1) {
  animation-delay: 0.05s;
}
.card:nth-of-type(2) {
  animation-delay: 0.12s;
}
.sec-title {
  font-size: 14px;
  margin-bottom: 6px;
}
.row-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 13px 4px;
  border-bottom: 1px solid var(--surface-2);
  text-align: left;
  transition: background 0.15s ease;
  border-radius: 8px;
}
.row-btn:active {
  background: var(--surface-2);
}
.row-btn:last-child {
  border-bottom: none;
}
.rb-ico {
  font-size: 20px;
}
.rb-text {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.rb-text b {
  font-size: 15px;
}
.rb-text small {
  font-size: 12px;
  color: var(--muted);
}
.rb-arrow {
  color: var(--faint);
  font-size: 20px;
}
.danger-btn .rb-text b {
  color: var(--danger);
}
.imp-note {
  font-size: 14px;
  line-height: 1.7;
  color: var(--text-2);
}
.imp-meta {
  margin-top: 10px;
  font-size: 12.5px;
  color: var(--muted);
}
.foot {
  display: flex;
  gap: 12px;
}
.foot .btn--primary {
  flex: 1;
}
.rst-warn {
  font-size: 14px;
  line-height: 1.7;
  color: var(--danger);
  background: var(--danger-soft);
  padding: 12px 14px;
  border-radius: 12px;
}
.field-block {
  display: flex;
  flex-direction: column;
  margin-top: 16px;
}
:deep(.btn--danger) {
  background: var(--danger);
  color: #fff;
}
</style>
