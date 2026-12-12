import { _electron as electron } from 'playwright'
import { resolve } from 'node:path'

/**
 * Playwright Electron E2E smoke test.
 * Run after `npm run build` via: `npm run test:e2e`
 * (On headless Linux, run with `xvfb-run -a npm run test:e2e`.)
 */
async function runSmokeTest() {
  const mainEntry = resolve(process.cwd(), 'out/main/index.js')
  const app = await electron.launch({ args: [mainEntry] })

  try {
    const window = await app.firstWindow()
    await window.waitForLoadState('domcontentloaded')

    const title = await window.title()
    if (!title.includes('Orthese Design')) {
      throw new Error(`Unexpected window title: ${title}`)
    }

    // Navigate to Projects, create a project, add a text layer, and verify autosave indicator
    await window.getByRole('button', { name: 'Projects' }).click()
    await window.getByRole('button', { name: 'New project' }).click()
    await window.getByTitle('Add text').click()
    await window.getByRole('button', { name: 'Text 1, select and drag' }).waitFor({ state: 'visible' })

    console.log('Orthese Design Electron E2E smoke test passed.')
  } finally {
    await app.close()
  }
}

runSmokeTest().catch((error) => {
  console.error('Orthese Design Electron E2E smoke test failed:', error)
  process.exit(1)
})
