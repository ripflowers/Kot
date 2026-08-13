import { createRouter, createWebHashHistory } from 'vue-router'
import { appState } from '../bootstrap'

const routes = [
  {
    path: '/',
    name: 'today',
    component: () => import('@/pages/today/Today.vue'),
    meta: { showNav: true }
  },
  {
    path: '/add',
    name: 'add',
    component: () => import('@/pages/add-food/AddFood.vue'),
    meta: { showNav: false }
  },
  {
    path: '/trends',
    name: 'trends',
    component: () => import('@/pages/trends/Trends.vue'),
    meta: { showNav: true }
  },
  {
    path: '/profile',
    name: 'profile',
    component: () => import('@/pages/profile/Profile.vue'),
    meta: { showNav: true }
  },
  {
    path: '/foods',
    name: 'foods',
    component: () => import('@/pages/food/FoodManagement.vue'),
    meta: { showNav: false }
  },
  {
    path: '/presets',
    name: 'presets',
    component: () => import('@/pages/food/Presets.vue'),
    meta: { showNav: false }
  },
  {
    path: '/data',
    name: 'data',
    component: () => import('@/pages/data-management/DataManagement.vue'),
    meta: { showNav: false }
  },
  {
    path: '/welcome',
    name: 'welcome',
    component: () => import('@/pages/onboarding/Welcome.vue'),
    meta: { showNav: false }
  },
  {
    path: '/onboarding',
    name: 'onboarding',
    component: () => import('@/pages/onboarding/Onboarding.vue'),
    meta: { showNav: false }
  },
  {
    path: '/goal-result',
    name: 'goalResult',
    component: () => import('@/pages/onboarding/GoalResult.vue'),
    meta: { showNav: false }
  },
  { path: '/:pathMatch(.*)*', redirect: '/' }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 })
})

const ONBOARD_ROUTES = ['/welcome', '/onboarding', '/goal-result']

router.beforeEach((to) => {
  if (!appState.ready) return true
  const isOnboard = ONBOARD_ROUTES.includes(to.path)
  if (!appState.firstLaunchCompleted && !isOnboard) return '/welcome'
  if (appState.firstLaunchCompleted && isOnboard) return '/'
  return true
})

export default router
