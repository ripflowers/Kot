# 个人热量管理 PWA
## MVP 开发规格冻结 v1.0

---

# 1. 本阶段冻结的技术决策

MVP 正式采用：

```text
Vue 3
TypeScript
Vite
Vue Router

Dexie
IndexedDB

vite-plugin-pwa
Service Worker

纯 Local-first
无后端
无登录
无云同步
```

第一版不引入：

```text
Pinia
GraphQL
Axios
后端 API
Redis
PostgreSQL
微服务
SSR
Nuxt
AI SDK
```

原则：

> 能在浏览器本地完成的事情，不引入服务器。

---

# 2. 系统架构

最终结构：

```text
┌───────────────────────────────┐
│             UI                │
│ Vue Pages / Components        │
└───────────────┬───────────────┘
                ↓
┌───────────────────────────────┐
│      Application Layer        │
│ Use Cases                     │
│                               │
│ AddMealEntry                  │
│ RecordWeight                  │
│ CreateGoal                    │
│ ExportData                    │
└───────────────┬───────────────┘
                ↓
┌───────────────────────────────┐
│         Domain Layer          │
│                               │
│ Calorie                       │
│ Weight                        │
│ Trend                         │
│ Food Recommendation           │
└───────────────┬───────────────┘
                ↓
┌───────────────────────────────┐
│       Repository Layer        │
└───────────────┬───────────────┘
                ↓
┌───────────────────────────────┐
│            Dexie              │
│          IndexedDB            │
└───────────────────────────────┘
```

最重要的约束：

> Vue 页面不得直接编写业务计算逻辑。

页面负责：

- 展示
- 输入
- 用户交互

Domain 负责：

- 热量计算
- 趋势计算
- 推荐计算

Repository 负责：

- 数据读取
- 数据保存

---

# 3. 日期设计

这是 Local-first 应用非常容易踩坑的地方。

采用两个时间概念。

## 业务日期

```text
YYYY-MM-DD
```

例如：

```text
2026-08-11
```

用于：

- 早餐属于哪一天
- 体重属于哪一天
- 周统计
- 趋势

始终按照用户本地时区生成。

---

## 精确时间

使用：

```typescript
number
```

保存 Unix timestamp milliseconds。

例如：

```typescript
createdAt: Date.now()
```

用于：

- 排序
- 最近使用
- 数据修改时间

禁止使用 UTC 日期直接判断用户“今天”。

---

# 4. ID 规则

所有业务 ID：

```typescript
crypto.randomUUID()
```

不使用数据库自增 ID。

原因是未来加入：

```text
云同步
多设备
导入导出
```

时 UUID 更容易处理。

---

# 5. 最终数据库表

MVP 保留 7 张表：

```text
profiles
goals
foods
mealEntries
weightEntries
mealPresets
settings
```

不单独建立：

```text
foodServings
dailySummary
weeklySummary
trend
```

这些属于：

**派生数据。**

可以实时计算。

避免出现：

```text
原始数据修改了
↓
summary 没同步
↓
数据不一致
```

---

# 6. Profile

整个设备当前只有一个用户：

```typescript
export interface Profile {
  id: 'current'

  sex: 'male' | 'female'

  birthDate: string

  heightCm: number

  activityLevel:
    | 'sedentary'
    | 'light'
    | 'moderate'
    | 'high'
    | 'veryHigh'

  createdAt: number
  updatedAt: number
}
```

为什么不保存：

```text
当前体重
```

因为体重应该来自：

```text
WeightEntry
```

避免两套体重数据。

---

# 7. Goal

目标必须保留历史。

不能只保存：

```text
dailyTarget = 1800
```

因为假设 9 月 1 日用户改成：

```text
2000 kcal
```

8 月的数据不能跟着变成 2000。

因此：

```typescript
export interface Goal {
  id: string

  type:
    | 'lose'
    | 'maintain'
    | 'gain'

  startDate: string

  endDate?: string

  estimatedRee: number

  estimatedTdee: number

  dailyCalorieTarget: number

  targetWeightKg?: number

  source:
    | 'system'
    | 'custom'

  createdAt: number
}
```

修改目标时：

```text
旧 Goal
endDate = 昨天

↓

创建新的 Goal
startDate = 今天
```

历史不会变化。

---

# 8. Food

MVP 将 Serving 直接嵌入 Food。

没有必要单建表。

```typescript
export interface FoodServing {
  id: string

  name: string

  grams?: number

  kcal: number
}
```

Food：

```typescript
export interface Food {
  id: string

  name: string

  aliases?: string[]

  kcalPer100g?: number

  servings: FoodServing[]

  source:
    | 'builtin'
    | 'custom'

  favorite: boolean

  catalogVersion?: number

  createdAt: number
  updatedAt: number
}
```

例如：

```json
{
  "name": "香蕉",
  "kcalPer100g": 89,
  "servings": [
    {
      "name": "1根",
      "grams": 118,
      "kcal": 105
    }
  ]
}
```

---

# 9. MealEntry

这是最重要的数据。

```typescript
export interface MealEntry {
  id: string

  date: string

  mealType:
    | 'breakfast'
    | 'lunch'
    | 'dinner'
    | 'snack'

  entryType:
    | 'food'
    | 'quick'

  foodId?: string

  foodName: string

  servingName?: string

  grams?: number

  quantity?: number

  kcal: number

  note?: string

  createdAt: number
  updatedAt: number
}
```

必须保存：

```text
foodName
kcal
```

快照。

不能只保存：

```text
foodId
```

否则以后食品数据库修改：

```text
牛奶
120 → 130 kcal
```

历史数据也会跟着变化。

这是不可接受的。

---

# 10. 快速热量记录

例如用户输入：

```text
火锅
1200 kcal
```

生成：

```typescript
{
  entryType: 'quick',
  foodName: '火锅',
  kcal: 1200
}
```

如果没有备注：

```typescript
foodName: '快速记录'
```

这与普通 Food 完全共用 MealEntry。

不需要建立另一张表。

---

# 11. WeightEntry

MVP：

**每天最多一个正式体重。**

```typescript
export interface WeightEntry {
  id: string

  date: string

  weightKg: number

  createdAt: number
  updatedAt: number
}
```

`date` 必须建立 UNIQUE INDEX。

如果用户当天再次记录：

默认行为：

> 更新今天的体重。

而不是增加第二条。

---

# 12. MealPreset

```typescript
export interface MealPresetItem {
  foodId?: string

  foodName: string

  servingName?: string

  grams?: number

  quantity?: number

  kcal: number
}
```

组合餐：

```typescript
export interface MealPreset {
  id: string

  name: string

  defaultMealType?: MealType

  items: MealPresetItem[]

  createdAt: number
  updatedAt: number
}
```

不保存：

```text
totalKcal
```

因为：

```typescript
items.reduce(...)
```

即可得到。

避免重复数据。

---

# 13. Settings

```typescript
export interface Settings {
  id: 'app'

  unitSystem: 'metric'

  calorieDisplayPrecision: 10

  firstLaunchCompleted: boolean

  pwaInstallPromptDismissed?: boolean

  createdAt: number
  updatedAt: number
}
```

第一版只支持：

```text
kg
cm
kcal
```

不要为了未来国际化提前增加复杂度。

---

# 14. Dexie Schema v1

```typescript
db.version(1).stores({
  profiles:
    'id',

  goals:
    'id, startDate, endDate',

  foods:
    'id, name, source, favorite',

  mealEntries:
    'id, date, mealType, foodId, createdAt, [date+mealType]',

  weightEntries:
    'id, &date, createdAt',

  mealPresets:
    'id, name',

  settings:
    'id'
})
```

其中：

```text
&date
```

保证每天只有一个体重。

```text
[date+mealType]
```

用于快速读取：

```text
2026-08-11 午餐
```

---

# 15. 数据库升级原则

未来任何表结构修改：

```text
db.version(1)
↓
db.version(2)
```

禁止：

> 发布新版本后直接删除用户 IndexedDB 重建。

用户的数据就是这个产品最重要的资产。

数据库 migration 必须作为正式功能开发。

---

# 16. 食品数据库初始化

内置食品：

```text
src/data/foods.zh-CN.v1.json
```

首次运行：

```text
检查是否存在 builtin catalog
↓
不存在
↓
导入 IndexedDB
```

以后：

```text
v1
↓
v2
```

仅更新：

```text
source = builtin
```

的数据。

绝不能覆盖：

```text
source = custom
```

的数据。

---

# 17. 食品数据库版本

保存：

```typescript
catalogVersion = 1
```

Settings 保存：

```typescript
builtinFoodCatalogVersion: 1
```

启动时：

```text
App catalog = 2

Local catalog = 1

↓

执行食品数据库升级
```

整个过程本地完成。

---

# 18. 静息能量算法

内部统一使用：

```text
REE
Resting Energy Expenditure
```

而不是错误地统一叫 BMR。

MVP 使用 Mifflin–St Jeor。

男性：

```typescript
REE =
10 * weightKg +
6.25 * heightCm -
5 * age +
5
```

女性：

```typescript
REE =
10 * weightKg +
6.25 * heightCm -
5 * age -
161
```

函数：

```typescript
calculateREE({
  sex,
  age,
  heightCm,
  weightKg
})
```

---

# 19. 当前体重来源

计算 Goal 时：

取：

```text
最近一条 WeightEntry
```

如果首次建档：

用户输入体重后立即创建：

```text
WeightEntry(today)
```

因此：

Profile 中不再保存 currentWeight。

---

# 20. TDEE 初始估算

采用：

```typescript
TDEE = REE * activityFactor
```

MVP 参数配置：

```typescript
const ACTIVITY_FACTORS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  high: 1.725,
  veryHigh: 1.9
}
```

重要：

这些值必须放：

```text
domain/calorie/config.ts
```

不能散落在 UI。

以后可以调整。

---

# 21. 初始目标算法

MVP 使用保守默认值。

### 减脂

```typescript
target = TDEE * 0.85
```

即：

约 15% 缺口。

### 保持

```typescript
target = TDEE
```

### 增重

```typescript
target = TDEE * 1.10
```

即：

约 10% 盈余。

这是产品初始估算参数，不作为医疗处方。

---

# 22. 自动目标保护

系统自动产生目标时：

```typescript
recommendedTarget =
Math.max(calculatedTarget, estimatedREE)
```

也就是说：

> MVP 不主动自动推荐低于估算静息消耗的摄入目标。

如果用户手动设置更低：

允许保存，但显示明显提示：

```text
这个目标明显低于系统估算的基础能量需求。

如果计划长期采用较低摄入，
建议先获得专业营养或医疗建议。
```

系统不阻止成年人管理自己的数据。

但不主动鼓励极端目标。

---

# 23. MVP 使用人群限制

如果：

```text
age < 18
```

不生成热量减重目标。

显示：

```text
当前版本的热量目标算法仅面向成年人设计。
```

第一版也明确不针对：

```text
孕期
哺乳期
专业运动训练
临床营养治疗
```

无需采集这些敏感健康信息。

只在首次设置说明使用范围。

---

# 24. 热量取整

所有系统推荐热量：

```typescript
roundToNearest10()
```

例如：

```text
1817
↓
1820 kcal
```

不要制造：

```text
1817 kcal
```

这种虚假精度。

UI：

```text
约 1,820 kcal
```

---

# 25. 今日摄入算法

```typescript
dailyIntake(date) =
SUM(
  MealEntry.kcal
  WHERE MealEntry.date = date
)
```

今日剩余：

```typescript
remaining =
dailyTarget(date) - dailyIntake(date)
```

如果：

```text
remaining >= 0
```

显示：

```text
预计还可以吃约 520 kcal
```

如果：

```text
remaining < 0
```

显示：

```text
今天比参考目标高约 220 kcal
```

不要显示：

```text
-220 kcal
```

作为主要数字。

---

# 26. 缺失数据与 0 必须严格区分

这是统计系统的关键。

如果某天：

```text
MealEntry = 0 条
```

含义：

```text
没有数据
```

不是：

```text
摄入 0 kcal
```

所以趋势绝对不能：

```text
Mon 1800
Tue 0
Wed 1700
```

然后平均：

```text
1166 kcal
```

这是严重错误。

---

# 27. 周平均摄入

定义：

```typescript
trackedDays =
days where mealEntryCount > 0
```

平均：

```typescript
averageIntake =
sum(intake of trackedDays)
/
trackedDays.length
```

同时始终显示：

```text
记录覆盖
6 / 7 天
```

不能隐藏数据完整度。

---

# 28. 什么时候输出趋势判断

如果最近 7 天：

```text
trackedDays < 5
```

只显示数字：

```text
当前记录 3 / 7 天
```

不生成：

```text
摄入稳定
摄入偏高
非常接近计划
```

因为证据不够。

当：

```text
trackedDays >= 5
```

才允许进行弱判断。

---

# 29. 周热量预算

定义一周：

```text
周一 → 周日
```

系统根据每一天对应的 Goal 计算：

```typescript
weeklyTarget =
SUM(
  dailyTarget(each day)
)
```

这样周中修改目标也不会破坏历史。

本周摄入：

```typescript
weeklyIntake =
SUM(MealEntry.kcal)
```

本周剩余：

```typescript
weeklyRemaining =
weeklyTarget - weeklyIntake
```

仍然必须同时显示：

```text
已记录 5 / 7 天
```

---

# 30. 体重 7 日平均

不要简单：

```text
今天体重 - 昨天体重
```

主要趋势使用：

```typescript
weight7d =
average(
  weight entries
  from date - 6 days
  through date
)
```

但至少需要：

```text
3 个体重点
```

否则：

```text
趋势数据不足
```

---

# 31. 30 日体重变化

不要使用：

```text
30天前某一天
vs
今天某一天
```

而使用：

```text
前段 7 日平均
vs
最近 7 日平均
```

例如：

```text
前7日平均
71.2 kg

最近7日平均
69.8 kg

↓

30日趋势约
-1.4 kg
```

减少水分波动造成的噪声。

---

# 32. 不做体重预测

MVP 不显示：

```text
预计 32 天后达到 68kg
```

因为：

- 热量估算有误差
- 体重变化不是简单线性
- 用户记录可能不完整

V1 只展示：

> 已经发生的趋势。

---

# 33. 食物“最近吃过”

查询：

```text
最近 30 天 MealEntry
```

按照：

```text
foodId
```

去重。

排序：

```text
lastUsedAt DESC
```

取：

```text
Top 20
```

这完全不需要 AI。

---

# 34. 高频推荐算法

不要维护：

```text
Food.usageCount
Food.lastUsedAt
```

这些是派生数据。

直接从 MealEntry 计算。

推荐评分：

```typescript
score =
frequencyScore
+
recencyScore
+
mealMatchScore
+
favoriteScore
```

---

# 35. frequencyScore

最近 30 天：

```typescript
frequencyScore =
min(useCount, 10)
```

最高 10 分。

---

# 36. recencyScore

```text
今天吃过      +5

≤ 3 天        +4

≤ 7 天        +3

≤ 14 天       +2

≤ 30 天       +1
```

---

# 37. mealMatchScore

例如当前正在添加：

```text
早餐
```

查看这个食品最近 30 天：

作为早餐出现次数。

```typescript
mealMatchScore =
min(
  breakfastUseCount * 2,
  10
)
```

因此：

每天早餐吃鸡蛋的人：

打开早餐页面，

鸡蛋自然会出现在前面。

---

# 38. favoriteScore

收藏食品：

```typescript
+3
```

最终：

```typescript
score =
frequency
+
recency
+
mealMatch
+
favorite
```

排序：

```text
score DESC
```

足以完成 MVP 个性化。

---

# 39. 推荐算法不要保存结果

每次打开添加食品页：

根据最近记录计算。

用户的数据量非常有限。

不需要：

```text
推荐服务
Redis
Embedding
Vector DB
AI
```

---

# 40. 状态管理

MVP 不引入 Pinia。

状态分成：

## Persistent State

全部来自：

```text
IndexedDB
```

例如：

```text
Profile
Goal
Food
MealEntry
Weight
```

## UI State

Vue `ref/reactive`：

```text
当前日期
当前餐次
搜索关键词
BottomSheet 是否打开
Toast
表单输入
```

原则：

> 能从数据库重新得到的数据，不重复存进全局 Store。

---

# 41. Repository Interface

例如：

```typescript
interface MealEntryRepository {

  findByDate(
    date: LocalDate
  ): Promise<MealEntry[]>

  findByDateAndMeal(
    date: LocalDate,
    mealType: MealType
  ): Promise<MealEntry[]>

  save(
    entry: MealEntry
  ): Promise<void>

  delete(
    id: string
  ): Promise<void>
}
```

Vue 页面只能通过：

```text
UseCase / Repository
```

操作数据。

---

# 42. Application Use Cases

第一版明确建立：

```text
InitializeApp

CompleteOnboarding

CreateGoal
UpdateGoal

AddMealEntry
UpdateMealEntry
DeleteMealEntry

CreateCustomFood
UpdateCustomFood
DeleteCustomFood

CreateMealPreset
DeleteMealPreset

RecordWeight

GetTodaySummary
GetWeekSummary
GetTrendSummary

ExportData
ImportData
ResetApplication
```

---

# 43. 一个关键原则

例如：

```text
Today.vue
```

里面绝对不出现：

```typescript
entries.reduce(...)
```

这种业务逻辑。

应该：

```typescript
const summary =
  await getTodaySummary.execute(date)
```

返回：

```typescript
{
  intake: 1280,
  target: 1800,
  remaining: 520,
  mealTotals: {...}
}
```

---

# 44. 项目目录正式冻结

```text
src/

├── app/
│   ├── router/
│   ├── App.vue
│   └── bootstrap.ts
│
├── pages/
│   ├── onboarding/
│   ├── today/
│   ├── add-food/
│   ├── trends/
│   ├── profile/
│   └── data-management/
│
├── components/
│   ├── calorie/
│   ├── food/
│   ├── meal/
│   ├── weight/
│   ├── charts/
│   └── common/
│
├── domain/
│   ├── profile/
│   ├── goal/
│   ├── calorie/
│   ├── food/
│   ├── meal/
│   ├── weight/
│   └── trend/
│
├── application/
│   └── use-cases/
│
├── infrastructure/
│   ├── db/
│   │   ├── database.ts
│   │   ├── schema.ts
│   │   └── repositories/
│   │
│   ├── foods/
│   └── pwa/
│
├── composables/
│
├── data/
│   └── foods.zh-CN.v1.json
│
├── utils/
│   ├── date.ts
│   ├── number.ts
│   └── uuid.ts
│
├── styles/
│
└── tests/
    ├── domain/
    ├── application/
    └── infrastructure/
```

---

# 45. PWA 缓存策略

MVP 没有 API。

因此非常简单。

Precache：

```text
HTML
JS
CSS

App Icons

Fonts

builtin foods JSON
```

所有核心代码下载一次以后：

离线运行。

---

# 46. PWA 更新策略

使用：

```text
Prompt Update
```

不要自动强制刷新。

当发现新版本：

```text
发现新版本

更新不会影响已保存的数据。

[立即更新]
[稍后]
```

原因：

用户可能正在：

```text
填写体重
创建食物
录入一顿饭
```

不应该突然刷新页面。

---

# 47. 数据导出格式

```json
{
  "format": "personal-health-pwa",
  "schemaVersion": 1,
  "appVersion": "1.0.0",
  "exportedAt": "...",

  "data": {
    "profiles": [],
    "goals": [],
    "foods": [],
    "mealEntries": [],
    "weightEntries": [],
    "mealPresets": [],
    "settings": []
  }
}
```

---

# 48. 导入策略

MVP：

只做：

> 完整恢复。

不做：

```text
智能合并
去重
冲突解决
```

流程：

```text
选择 JSON
↓
Schema 校验
↓
数据合法性校验
↓
显示摘要
↓
二次确认
↓
IndexedDB Transaction
↓
替换本地数据
```

整个恢复必须：

**事务化。**

任何一步失败：

旧数据保持不变。

---

# 49. 数据删除

清除所有数据：

必须：

```text
第一次确认
↓
输入“删除”
↓
删除
```

原因不是后端安全，而是：

Local-first 没有服务器帮用户恢复。

---

# 50. 核心单元测试

Domain Layer 必须测试。

至少包括：

### REE

```text
男性
女性
边界数据
```

### TDEE

```text
五种活动级别
```

### Goal

```text
减脂
保持
增重
取整
目标保护
```

### Daily Calories

```text
正常记录
无记录
跨日期
```

### Weekly Calories

最重要测试：

```text
没记录 ≠ 0 kcal
```

### Weight

```text
7 日窗口
记录不足
缺失日期
30 日变化
```

### Recommendation

```text
最近食物
高频食物
餐次偏好
收藏
```

---

# 51. E2E 必测场景

## 场景 1

新用户：

```text
首次打开
→ 建档
→ 获得目标
→ 首页
```

---

## 场景 2

早餐：

```text
添加鸡蛋
添加牛奶
完成
```

首页立即：

```text
420 kcal
```

---

## 场景 3

未知餐厅：

```text
快速记录
750 kcal
```

---

## 场景 4

无网络：

```text
关闭网络
→ 打开 PWA
→ 添加食物
→ 记录体重
→ 查看趋势
```

全部成功。

---

## 场景 5

浏览器重启：

```text
关闭
↓
重新打开
```

所有数据存在。

---

## 场景 6

导出：

```text
导出 JSON
↓
清空数据
↓
导入
```

数据完全恢复。

---

# 52. 当前 MVP 的完整领域模型

最终实际上非常简单：

```text
                 Profile
                    │
                    ↓
WeightEntry ───→ Goal
                    │
                    ↓
              Daily Target
                    │
                    │
Food ──────→ MealEntry
                    │
                    ↓
              Daily Intake
                    │
                    ↓
               Comparison
                    │
                    ↓
                 Trend
                    ↑
                    │
              WeightEntry
```

---

# 53. 最核心的数据闭环

第一阶段只有：

```text
人体基础信息
↓
初始能量估算
↓
热量目标
↓
饮食记录
↓
实际摄入
↓
体重记录
↓
长期趋势
```

没有任何模块应该绕开这条主线。

---

# 54. 第一版禁止加入的代码

如果开发过程中出现：

```text
ai/
chat/
community/
social/
workout/
sleep/
water/
payment/
subscription/
```

全部停止。

它们不属于 MVP。

---

# 55. Definition of Done

MVP 开发完成必须满足：

### 1

无服务器：

产品完整可用。

### 2

无网络：

核心功能完整可用。

### 3

普通常吃食物：

10 秒以内完成一餐记录。

### 4

没有食品：

可以 5～8 秒通过“快速热量”完成记录。

### 5

没有饮食记录的日期：

绝对不会被统计成 0 kcal。

### 6

修改热量目标：

历史目标保持不变。

### 7

修改食品数据：

历史 MealEntry 热量保持不变。

### 8

体重趋势：

不使用单日变化制造主要反馈。

### 9

刷新浏览器：

数据不丢。

### 10

PWA 更新：

数据不丢。

### 11

导出 → 清空 → 导入：

能够完整恢复。

满足这 11 个条件：

**第一版技术 MVP 才算真正完成。**

---

# 56. 从现在开始停止继续“设计功能”

到这一层：

```text
产品边界
✓

页面
✓

交互
✓

数据模型
✓

算法
✓

本地架构
✓

PWA
✓

异常策略
✓

测试标准
✓
```

已经足以进入编码阶段。

下一阶段的工作性质应该从：

**“设计这个 App”**

正式切换为：

**“实现这个 App”。**