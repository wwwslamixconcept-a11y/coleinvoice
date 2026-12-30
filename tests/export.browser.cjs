// Optional browser integration test. Run after installing Playwright and its browsers.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { chromium, webkit, devices } = require('playwright')

;(async () => {
  const { createServer } = await import('vite')
  const server = await createServer({ server: { host: '127.0.0.1', port: 4187, strictPort: true } })
  await server.listen()
  try {
    for (const name of (process.env.TEST_BROWSER || 'chromium,webkit').split(',')) {
      const browser = await ({ chromium, webkit })[name].launch(process.env.TEST_BROWSER_PATH ? { executablePath: process.env.TEST_BROWSER_PATH, args: ['--no-sandbox'] } : {})
      try {
        const page = await browser.newPage({ ...devices[name === 'webkit' ? 'iPhone 13' : 'Pixel 7'], defaultBrowserType: name })
        await page.goto('http://127.0.0.1:4187/tests/export-fixture.html')
        await page.waitForFunction(() => typeof window.render === 'function')
        for (const template of await page.evaluate(() => window.templates)) {
          await page.evaluate(t => window.render(t), template)
          const capture = await page.evaluate(() => window.capture())
          assert.ok(capture.width && capture.height && capture.nonWhite > 1000, `${template}: paper is not blank`)
          assert.ok(capture.pink > 100, `${template}: embedded logo is present`)
        }
        // The real view generates files while a modal share sheet is open.
        await page.evaluate(async () => { await window.render('classic', 'paid'); window.openShareDialog() })
        const files = await page.evaluate(() => window.files())
        assert.equal(files.pdfHeader, '%PDF-')
        assert.ok(files.image > 1000 && files.pdf > 1000)
        assert.equal(files.imageName, 'Client Example.png')
        assert.equal(files.pdfName, 'Client Example.pdf')
        if (process.env.TEST_PDF_PATH) fs.writeFileSync(process.env.TEST_PDF_PATH, Buffer.from(files.pdfBytes))
        console.log(`${name}: 20 template/logo checks and PNG/PDF generation with share dialog passed`)
      } finally { await browser.close() }
    }
  } finally { await server.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
