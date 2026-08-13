<script setup lang="ts">
import { useRouter } from 'vue-router'
const router = useRouter()
</script>

<template>
  <div class="welcome">
    <div class="bg-orbs">
      <span class="orb orb-1"></span>
      <span class="orb orb-2"></span>
      <span class="orb orb-3"></span>
    </div>

    <div class="welcome-body">
      <div class="logo">
        <span class="logo-flame">🔥</span>
      </div>
      <h1 class="title">吃多少，<br />心里有数</h1>
      <p class="sub">
        记录每天的饮食与体重，<br />看清真正长期的趋势。
      </p>

      <ul class="points">
        <li style="--i: 0"><span>🍱</span> 10 秒记一餐，极低记录成本</li>
        <li style="--i: 1"><span>📉</span> 用热量预算与体重趋势判断方向</li>
        <li style="--i: 2"><span>🔒</span> 数据默认保存在本机，离线可用</li>
      </ul>
    </div>

    <div class="welcome-foot">
      <button class="btn btn--primary btn--block btn--lg" @click="router.push('/onboarding')">
        开始设置我的目标
      </button>
      <p class="privacy">数据默认保存在这台设备中，不上传云端。</p>
    </div>
  </div>
</template>

<style scoped>
.welcome {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  padding: calc(40px + var(--safe-top)) 28px calc(28px + var(--safe-bottom));
  position: relative;
  overflow-x: hidden;
  overflow-y: auto;
}
.bg-orbs {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
}
.orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(8px);
  opacity: 0.5;
  animation: floatY 6s ease-in-out infinite;
}
.orb-1 {
  width: 160px;
  height: 160px;
  background: var(--brand-soft);
  top: -30px;
  right: -40px;
}
.orb-2 {
  width: 120px;
  height: 120px;
  background: rgba(108, 123, 255, 0.14);
  bottom: 120px;
  left: -40px;
  animation-delay: 1.5s;
}
.orb-3 {
  width: 90px;
  height: 90px;
  background: rgba(240, 120, 182, 0.14);
  top: 40%;
  right: -20px;
  animation-delay: 3s;
}
.welcome-body {
  position: relative;
  z-index: 1;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  animation: fadeUp 0.6s ease both;
}
.logo {
  width: 76px;
  height: 76px;
  border-radius: 24px;
  background: linear-gradient(135deg, var(--brand), var(--brand-strong));
  display: grid;
  place-items: center;
  box-shadow: 0 12px 30px rgba(15, 185, 143, 0.36);
  margin-bottom: 26px;
  animation: logoIn 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.logo-flame {
  font-size: 38px;
  animation: flamePulse 3.2s ease-in-out infinite;
  transform-origin: bottom center;
}
.title {
  font-size: 38px;
  line-height: 1.15;
  font-weight: 800;
  letter-spacing: -0.02em;
}
.sub {
  margin-top: 16px;
  font-size: 16px;
  color: var(--text-2);
  line-height: 1.6;
}
.points {
  margin-top: 32px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.points li {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 15px;
  color: var(--text-2);
  font-weight: 500;
  animation: fadeUp 0.5s ease both;
  animation-delay: calc(0.55s + var(--i) * 0.09s);
}
.points li span {
  font-size: 20px;
  flex-shrink: 0;
}
@keyframes logoIn {
  from {
    opacity: 0;
    transform: scale(0.8) translateY(-8px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}
@keyframes flamePulse {
  0%,
  100% {
    transform: scale(1) rotate(0deg);
  }
  50% {
    transform: scale(1.12) rotate(-3deg);
  }
}
.welcome-foot {
  position: relative;
  z-index: 1;
}
.privacy {
  text-align: center;
  font-size: 12px;
  color: var(--muted);
  margin-top: 12px;
}
</style>
