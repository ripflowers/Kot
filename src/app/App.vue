<script setup lang="ts">
import { computed, inject } from 'vue'
import { useRoute } from 'vue-router'
import BottomNav from '@/components/common/BottomNav.vue'
import ToastHost from '@/components/common/ToastHost.vue'
import OfflineBar from '@/components/common/OfflineBar.vue'
import UpdateBar from '@/components/common/UpdateBar.vue'
import { appState } from './bootstrap'

const route = useRoute()
const showNav = computed(() => route.meta.showNav === true && appState.firstLaunchCompleted)

// updateSW is provided by main.ts
const updateSW = inject<() => Promise<void>>('updateSW', async () => {})
function doUpdate() {
  updateSW().then(() => location.reload())
}
</script>

<template>
  <div class="app-shell">
    <OfflineBar />
    <UpdateBar @update="doUpdate" />
    <router-view v-slot="{ Component }">
      <transition name="page" mode="out-in">
        <component :is="Component" />
      </transition>
    </router-view>
    <BottomNav v-if="showNav" />
    <ToastHost />
  </div>
</template>
