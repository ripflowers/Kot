# 个人热量管理 PWA MVP 产品设计 v1.0

## 1. 产品定义

### 1.1 产品定位

一款 **Local-first 的个人热量管理 PWA**。

第一阶段只解决一个问题：

> 帮助用户低成本地记录每天吃了多少，并通过热量预算和体重趋势判断自己的饮食是否符合减脂、维持或增重目标。

产品不是医疗软件，也不是营养诊断工具。

MVP 不追求“精确计算每一卡路里”，而追求：

**足够准确 + 极低记录成本 + 长期趋势有效。**

---

# 2. 产品第一性原理

热量管理最终只有一个闭环：

用户目标

→ 确定初始热量预算

→ 记录真实饮食

→ 计算每日和每周摄入

→ 记录体重

→ 观察长期体重趋势

→ 判断热量预算是否合理

→ 调整预算

因此：

## MVP 必须解决

1. 我一天大概应该吃多少？
2. 我今天已经吃了多少？
3. 我今天还能吃多少？
4. 我这周总体吃得怎么样？
5. 我的体重到底是在下降、上升还是基本不变？

只要这 5 个问题能够低成本、持续、准确地回答，第一版产品就是成立的。

---

# 3. MVP 核心原则

## 原则一：记录优先于精确

错误设计：

用户必须找到完全正确的食品、重量、烹饪方式才能记录。

正确设计：

允许用户快速记录：

- 一根香蕉
- 一碗米饭
- 自定义牛肉面 750 kcal
- 直接记录 600 kcal

只要长期估算误差相对稳定，体重趋势就能够帮助系统进一步修正。

---

## 原则二：趋势优先于单日

单日吃多 300 kcal 没有太大意义。

因此系统同时维护：

- 今日热量
- 7 日平均热量
- 本周累计热量
- 7 日平均体重

默认不制造“今天失败了”的心理压力。

---

## 原则三：身体反馈优先于公式

TDEE 是预测。

食物热量也是预测。

真正反馈结果的是：

**长期体重趋势。**

后续产品必须能够逐渐从：

“理论 TDEE”

进化为：

“个人真实 TDEE”。

---

## 原则四：Local-first

核心功能不依赖服务器：

- 数据本地保存
- 离线可用
- 无账号也能使用
- 用户拥有自己的数据
- 网络服务失效不影响核心功能

服务器以后只承担：

- 多设备同步
- 云备份
- AI
- 公共食品库更新

而不是核心业务依赖。

---

# 4. MVP 用户范围

主要用户：

### A. 减脂用户

希望知道：

“我每天应该吃多少，最近是不是在正常减重？”

### B. 体重维持用户

希望控制饮食，不发生持续增重。

### C. 增重用户

希望保持一定热量盈余。

第一阶段不针对：

- 专业健美运动员
- 孕妇
- 儿童
- 临床营养治疗人群
- 特殊疾病饮食治疗

---

# 5. MVP 信息架构

整个产品只有三个一级导航：

## 今天

核心操作页。

## 趋势

判断结果。

## 我的

目标与设置。

结构：

```text
APP
│
├── 今天
│   ├── 今日热量
│   ├── 早餐
│   ├── 午餐
│   ├── 晚餐
│   ├── 加餐
│   ├── 添加饮食
│   └── 记录体重
│
├── 趋势
│   ├── 热量趋势
│   ├── 体重趋势
│   └── 记录情况
│
└── 我的
    ├── 当前目标
    ├── 身体数据
    ├── 热量目标
    ├── 食物管理
    ├── 数据导入导出
    └── 设置
```

---

# 6. 首次使用流程

首次打开产品，不要求注册账号。

流程：

```text
欢迎页
 ↓
选择目标
 ↓
身体基础信息
 ↓
活动程度
 ↓
生成初始热量目标
 ↓
进入首页
```

---

## 6.1 目标

选择：

- 减脂
- 保持
- 增重

---

## 6.2 基础数据

必须：

- 性别
- 出生年月或年龄
- 身高
- 当前体重

可选：

- 目标体重

---

## 6.3 活动程度

不使用复杂 MET。

给普通用户五档即可：

### 久坐

绝大部分时间坐着，很少运动。

### 轻度活动

偶尔运动或日常有较多步行。

### 中度活动

每周规律运动约 3～5 次。

### 高度活动

频繁训练或工作活动量明显较大。

### 极高活动

高强度训练或高体力工作。

界面必须附解释，不能只显示系数。

---

# 7. 初始热量计算

计算流程：

```text
基础信息
 ↓
BMR
 ↓
活动系数
 ↓
TDEE
 ↓
目标调整
 ↓
每日目标热量
```

具体公式封装在算法层，UI 不需要强制展示。

界面只告诉用户：

> 这是根据你的基础信息计算出的初始估算值，后续可以结合体重趋势调整。

---

# 8. 首页设计

首页承担整个 MVP 80% 以上的日常使用。

核心区域：

```text
8 月 11 日

今天

     1280
────────────
目标 1800 kcal

预计还可以吃
约 520 kcal
```

下面：

```text
早餐                     420 kcal

燕麦
牛奶
鸡蛋

＋ 添加
```

```text
午餐                     650 kcal

牛肉饭
青菜

＋ 添加
```

```text
晚餐                       0 kcal

＋ 添加晚餐
```

```text
加餐                     210 kcal

咖啡
饼干
```

---

页面底部：

```text
今天体重

69.4 kg

7 日平均
69.8 kg

[记录体重]
```

---

# 9. 饮食记录设计

这是 MVP 最重要的交互。

目标：

**大多数记录在 10 秒内完成。**

点击：

```text
＋ 记录饮食
```

进入统一记录页。

顶部直接显示：

```text
早餐 | 午餐 | 晚餐 | 加餐
```

系统根据时间自动预选。

---

# 10. 饮食记录方式

MVP 做四种方式。

## 10.1 最近吃过

默认第一优先级。

例如：

```text
最近

鸡蛋
70 kcal / 个

纯牛奶
130 kcal / 盒

米饭
230 kcal / 碗

香蕉
105 kcal / 根
```

用户点击即可添加。

---

## 10.2 常吃

系统根据：

- 使用次数
- 最近使用时间

自动生成。

用户也可以手工收藏。

例如：

```text
我的早餐

鸡蛋 ×2
牛奶 ×1
全麦面包 ×2

420 kcal

[整组添加]
```

这里建议支持：

**组合餐。**

因为现实生活中的饮食高度重复。

组合餐是降低记录成本的重要功能。

---

# 11. 食物搜索

用户输入：

```text
鸡胸肉
```

显示：

```text
鸡胸肉

165 kcal / 100g

常见份量

50g
83 kcal

100g
165 kcal

150g
248 kcal

200g
330 kcal
```

用户也可以输入重量。

---

# 12. 快速热量记录

必须存在。

入口：

```text
只记热量
```

输入：

```text
650 kcal
```

可选备注：

```text
公司聚餐
```

保存即可。

该功能解决：

- 外卖无法准确估算
- 聚餐
- 餐厅食品
- 找不到食品
- 用户嫌麻烦

这不是“低质量功能”，而是 MVP 非常重要的容错机制。

---

# 13. 自定义食物

用户可以创建：

```text
名称：
我常吃的牛肉面

热量：
720 kcal

默认份量：
1 碗
```

以后可以直接搜索或从最近记录中选择。

用户自己的数据库会随着使用逐渐建立。

---

# 14. 食品库

MVP 不需要一个巨大数据库。

产品内置：

**约 1000～2000 个高频基础食品。**

优先覆盖：

- 主食
- 肉类
- 蛋类
- 奶类
- 水果
- 蔬菜
- 坚果
- 饮料
- 常见中餐
- 常见早餐
- 常见快餐
- 常见零食

食品库的目标不是“拥有最多食品”。

而是覆盖用户 80% 以上的日常场景。

---

# 15. 每周热量预算

首页默认突出“今天”。

趋势页突出“周”。

例如：

```text
本周

目标
12,600 kcal

已摄入
9,870 kcal

剩余
2,730 kcal

还剩
2 天
```

并显示：

```text
平均摄入

1,974 kcal / 天

目标

1,800 kcal / 天
```

通过周维度降低单日波动产生的焦虑。

---

# 16. 体重记录

用户每天可以记录：

```text
69.4 kg
```

不要求每天记录。

建议提示：

> 尽量在相似时间和条件下称重。

产品默认弱化单日数字。

核心使用：

**7 日移动平均。**

---

# 17. 体重趋势

趋势页显示：

```text
当前体重

69.4 kg


7 日平均

69.8 kg


30 日变化

-1.6 kg
```

折线图默认：

- 原始体重：弱显示
- 7 日平均：主要趋势线

这样用户能够看到真实趋势，而不会因为水分变化造成焦虑。

---

# 18. 趋势页

只保留三个模块。

## 热量

显示：

- 7 天
- 30 天

核心：

```text
平均摄入
1786 kcal

目标
1800 kcal
```

---

## 体重

```text
最近 30 天

70.9 kg
↓
69.4 kg

变化
-1.5 kg
```

---

## 记录习惯

```text
最近 14 天

有饮食记录
12 天

记录率
86%
```

这里奖励：

**记录和观察行为。**

绝不奖励“吃得越少”。

---

# 19. 趣味性设计

MVP 不建立积分系统。

只做轻反馈。

## 19.1 每日完成

当天记录较完整后：

```text
今天基本记录完成 ✓

摄入
1780 kcal

目标
1800 kcal

今天和计划非常接近。
```

---

## 19.2 允许超标

例如：

```text
今天比目标高约 260 kcal。

过去 7 天平均摄入仍然接近目标。
不用因为一天改变整个计划。
```

避免：

```text
今日失败
```

或者红色警告。

---

# 20. 周报

每七天自动生成一次本地周报：

```text
这一周

平均每天摄入
1812 kcal

目标
1800 kcal

体重趋势
-0.3 kg

完整记录
6 / 7 天
```

一句总结：

```text
本周整体非常接近计划。
继续保持现在的饮食节奏即可。
```

周报全部可以本地计算，不需要 AI。

---

# 21. MVP 明确不做

必须冻结。

不实现：

- 登录注册
- 云同步
- 社区
- 好友
- 排行榜
- 积分
- 商城
- AI Chat
- AI 食谱
- AI 拍照识别
- 条形码
- HealthKit
- Apple Watch
- Google Fit
- GPS 运动
- 饮水
- 睡眠
- 心率
- 血氧
- 血压
- 血糖
- 微量元素
- 专业运动训练
- 医疗诊断

---

# 22. 技术架构

## 前端

推荐：

```text
Vue 3
TypeScript
Vite
PWA
```

或者：

```text
React
TypeScript
Vite
PWA
```

两者均可。

对于这个产品，框架不是关键竞争力。

---

# 23. Local-first 数据层

使用：

```text
IndexedDB
+
Dexie.js
```

架构：

```text
UI
 ↓
Application Service
 ↓
Repository
 ↓
Dexie
 ↓
IndexedDB
```

不要让 Vue/React 组件直接大量操作 IndexedDB。

这样以后增加：

```text
CloudRepository
```

可以无痛升级同步架构。

---

# 24. Service Worker

PWA 缓存：

- HTML
- JS
- CSS
- icons
- 内置食品数据库
- 字体
- 基础资源

用户断网以后：

核心功能全部正常。

---

# 25. MVP 数据实体

核心只保留 7 类。

```text
Profile
Goal
Food
FoodServing
MealEntry
WeightEntry
Setting
```

可增加：

```text
MealPreset
```

支持组合餐。

---

# 26. Profile

```typescript
interface Profile {
  id: 'current'

  sex: 'male' | 'female'

  birthDate: string

  heightCm: number

  createdAt: number
  updatedAt: number
}
```

---

# 27. Goal

```typescript
interface Goal {
  id: string

  type:
    | 'lose'
    | 'maintain'
    | 'gain'

  dailyCalorieTarget: number

  activityLevel:
    | 'sedentary'
    | 'light'
    | 'moderate'
    | 'high'
    | 'very_high'

  targetWeightKg?: number

  startDate: string

  active: boolean
}
```

---

# 28. Food

```typescript
interface Food {
  id: string

  name: string

  kcalPer100g?: number

  source:
    | 'builtin'
    | 'custom'

  favorite?: boolean

  usageCount: number

  lastUsedAt?: number

  createdAt: number
  updatedAt: number
}
```

---

# 29. FoodServing

```typescript
interface FoodServing {
  id: string

  foodId: string

  name: string

  grams?: number

  kcal: number
}
```

例如：

```text
香蕉

1根
105 kcal
```

---

# 30. MealEntry

建议最终热量值写入记录。

不要每次动态依赖 Food 当前数据。

```typescript
interface MealEntry {
  id: string

  date: string

  mealType:
    | 'breakfast'
    | 'lunch'
    | 'dinner'
    | 'snack'

  foodId?: string

  foodName: string

  servingName?: string

  amount?: number

  kcal: number

  note?: string

  createdAt: number
  updatedAt: number
}
```

这样以后修改食品热量：

历史数据不会变化。

---

# 31. WeightEntry

```typescript
interface WeightEntry {
  id: string

  date: string

  weightKg: number

  createdAt: number
}
```

每天允许多次记录，但默认趋势选择当天最后一次，或者后续设计统一规则。

MVP 可以限制：

一天一个正式体重记录。

---

# 32. MealPreset

```typescript
interface MealPreset {
  id: string

  name: string

  items: Array<{
    foodId?: string
    foodName: string
    kcal: number
  }>

  totalKcal: number

  usageCount: number
}
```

例如：

```text
工作日早餐

鸡蛋 ×2
牛奶
面包

420 kcal
```

点击一次完成记录。

---

# 33. 数据导出

因为 Local-first，因此 MVP 必须提供数据导出。

建议：

```text
导出所有数据
```

格式：

```text
JSON
```

例如：

```text
health-data-2026-08-11.json
```

以后支持导入。

这样即使：

- 更换浏览器
- 清理数据
- 产品停止服务

用户仍然拥有自己的健康记录。

---

# 34. 核心算法模块

不要散落在页面组件。

建立：

```text
domain/
  calorie/
  weight/
  trend/
```

例如：

```typescript
calculateBmr()
calculateTdee()
calculateDailyTarget()

calculateDailyIntake()
calculateWeeklyIntake()

calculateMovingAverageWeight()
calculateWeightTrend()
```

这层以后可以独立测试。

---

# 35. MVP 用户核心流程

最终应该做到：

```text
打开 PWA

↓ 1 秒

看到今天还可以吃多少

↓ 点击添加

看到最近吃过

↓ 点击

完成记录
```

整个过程：

**2～3 次操作。**

这是 MVP 成败最重要的体验标准。

---

# 36. MVP 验收指标

第一阶段不用追 DAU。

重点看：

## 指标一

添加一次“最近食物”：

**≤ 3 次点击**

---

## 指标二

完成普通食品记录：

**P50 < 10 秒**

---

## 指标三

断网状态：

**100% 核心功能可用**

---

## 指标四

用户 14 天中：

**至少 10 天有饮食记录**

作为早期产品有效性的核心观察指标。

---

# 37. 开发优先级

## Sprint 1

完成：

- PWA 基础框架
- IndexedDB
- Profile
- Goal
- 首次初始化
- 首页骨架

---

## Sprint 2

完成：

- Food
- FoodServing
- 食物搜索
- 饮食记录
- 今日热量
- 修改/删除记录

这是产品第一个真正可用版本。

---

## Sprint 3

完成：

- 最近吃过
- 常吃
- MealPreset
- 快速热量记录

重点优化：

**记录速度。**

---

## Sprint 4

完成：

- WeightEntry
- 7 日平均
- 趋势页
- 周热量
- 周总结

形成完整闭环。

---

## Sprint 5

完成：

- JSON 导入导出
- 离线测试
- PWA 安装
- 数据迁移机制
- 异常恢复
- UX 打磨

至此冻结 MVP。

---

# 38. MVP 完成的判断标准

不是“所有需求开发完了”。

而是一个真实用户可以连续使用两周，只完成如下动作：

```text
每天打开
↓
记录饮食
↓
看看剩余热量
↓
偶尔记录体重
↓
一周后看趋势
```

如果这套流程已经足够简单、稳定，并且用户愿意继续使用：

**MVP 就成立了。**

如果用户两三天就不再记录，那么最优先优化的也不是增加功能，而是继续降低记录成本。