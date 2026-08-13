import puppeteer from 'puppeteer-core'

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const URL = 'http://localhost:4173/'

const errors = []
function fail(msg) {
  console.error('SMOKE FAIL:', msg)
  process.exitCode = 1
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-setuid-sandbox']
})

// Wait until a #app button whose text matches `re` exists, then click it.
async function clickButton(page, re) {
  await page.waitForFunction(
    (src) => {
      const r = new RegExp(src)
      return [...document.querySelectorAll('#app button')].some((b) => r.test(b.innerText))
    },
    { timeout: 8000 },
    re.source
  )
  await page.evaluate((src) => {
    const r = new RegExp(src)
    const b = [...document.querySelectorAll('#app button')].find((x) => r.test(x.innerText))
    b && b.click()
  }, re.source)
}

try {
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console.error: ${m.text()}`)
  })
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('requestfailed', (r) =>
    errors.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`)
  )

  await page.goto(URL, { waitUntil: 'networkidle0' })
  await page.evaluate(async () => {
    await new Promise((res) => {
      const req = indexedDB.deleteDatabase('personal-calorie-pwa')
      req.onsuccess = req.onerror = req.onblocked = () => res()
    })
  })
  await page.reload({ waitUntil: 'networkidle0' })
  await page.waitForFunction(() => document.querySelectorAll('#app button').length > 0, { timeout: 10000 })

  // 1) Welcome -> onboarding
  await clickButton(page, /开始设置/)
  await page.waitForFunction(() => location.hash.includes('onboarding'), { timeout: 8000 })
  await page.waitForFunction(() => document.querySelectorAll('#app input').length >= 4, { timeout: 8000 })
  console.log('Step welcome->onboarding OK')

  // 2) Fill the form (goal/sex/activity defaults are valid)
  await page.evaluate(() => {
    const inputs = [...document.querySelectorAll('#app input')]
    const setVal = (el, v) => {
      const proto = Object.getPrototypeOf(el)
      const desc = Object.getOwnPropertyDescriptor(proto, 'value')
      desc.set.call(el, String(v))
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }
    if (inputs[0]) setVal(inputs[0], 30)
    if (inputs[1]) setVal(inputs[1], 175)
    if (inputs[2]) setVal(inputs[2], 70)
    if (inputs[3]) setVal(inputs[3], 65)
  })

  // 3) Continue -> goal result
  await clickButton(page, /计算我的目标/)
  await page.waitForFunction(
    () => location.hash.includes('goal') && document.body.innerText.includes('你的初始计划'),
    { timeout: 8000 }
  )
  await new Promise((r) => setTimeout(r, 300))
  const goalText = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 120))
  console.log('Step onboarding->goal OK. Goal:', goalText)
  if (!/kcal/.test(goalText)) fail('Goal result missing kcal target')

  // 4) Start recording -> today
  await clickButton(page, /开始记录/)
  await page.waitForFunction(
    () => location.hash === '#/' || document.body.innerText.includes('今日'),
    { timeout: 8000 }
  )
  await new Promise((r) => setTimeout(r, 900))
  const today = await page.evaluate(() => ({
    hasSvg: !!document.querySelector('#app svg'),
    hasKcal: /kcal/.test(document.body.innerText),
    hasMeal: /早餐|午餐|晚餐|加餐/.test(document.body.innerText)
  }))
  console.log('Step goal->today OK. svg=', today.hasSvg, 'kcal=', today.hasKcal, 'meal=', today.hasMeal)
  if (!today.hasSvg) fail('Today page missing calorie ring SVG')
  if (!today.hasKcal) fail('Today page missing kcal value')

  // 5) Add a food entry: FAB -> add page -> search a builtin -> quick-add
  await page.evaluate(() => {
    const fab = [...document.querySelectorAll('#app button')].find(
      (b) => /添加|记一餐/.test(b.innerText) || b.getAttribute('aria-label') === 'add'
    )
    fab && fab.click()
  })
  await page.waitForFunction(() => location.hash.includes('add'), { timeout: 8000 })
  await new Promise((r) => setTimeout(r, 500))
  // Type a search query to surface builtin foods.
  await page.evaluate(() => {
    const inp = document.querySelector('#app .s-input')
    if (!inp) return
    const proto = Object.getPrototypeOf(inp)
    const desc = Object.getOwnPropertyDescriptor(proto, 'value')
    desc.set.call(inp, '鸡')
    inp.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await page.waitForFunction(() => !!document.querySelector('#app .food-add'), { timeout: 8000 })
  await page.evaluate(() => {
    const add = document.querySelector('#app .food-add')
    add && add.click()
  })
  await new Promise((r) => setTimeout(r, 800))
  const addedBar = await page.evaluate(() => !!document.querySelector('#app .added-bar'))
  console.log('Food quick-added. added-bar shown:', addedBar)
  if (!addedBar) fail('Adding a food did not show the added confirmation bar')
  await page.evaluate(() => { location.hash = '#/' })
  await new Promise((r) => setTimeout(r, 900))
  const after = await page.evaluate(() => ({
    kcal: /kcal/.test(document.body.innerText),
    hasIntake: /\d[\d,]*\s*kcal/.test(document.body.innerText.replace('目标', '')),
    body: document.body.innerText.replace(/\s+/g, ' ').slice(0, 160)
  }))
  console.log('After add->today. snippet:', after.body.slice(0, 150))

  // 6) Mount Trends and Profile
  for (const h of ['#/trends', '#/profile']) {
    await page.evaluate((hh) => { location.hash = hh }, h)
    await new Promise((r) => setTimeout(r, 700))
    const ok = await page.evaluate(() => document.body.innerText.length > 5)
    console.log(`Nav ${h}: mounted=${ok}`)
  }

  if (errors.length) {
    console.error('\n=== RUNTIME ERRORS ===')
    for (const e of errors) console.error(' -', e)
    fail(`${errors.length} runtime error(s)`)
  } else {
    console.log('\nSMOKE PASS: full flow reachable, no console/page errors.')
  }
} catch (e) {
  fail('Exception: ' + (e && e.message ? e.message : e))
  if (errors.length) for (const er of errors) console.error(' -', er)
} finally {
  await browser.close()
}
