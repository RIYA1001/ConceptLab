import { test, expect } from '@playwright/test'

test('chemical input, theme, exports, catalog and offline navigation', async ({ page,context }) => {
  await page.emulateMedia({ colorScheme:'dark' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-theme','light')
  await page.getByRole('button',{name:'Use dark theme'}).click()
  await page.goto('/molecular-lab')
  await expect(page.getByRole('heading',{name:'Benzene',exact:true})).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('button',{name:'SVG',exact:true}).click()
  expect((await download).suggestedFilename()).toMatch(/\.svg$/)
  await page.getByRole('button',{name:/C169,719/}).click()
  await expect(page.getByText('3816038.875 g/mol')).toBeVisible()
  await page.reload()
  await expect(page.getByText('539,022',{exact:true})).toBeVisible()
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await page.goto('/reference')
  await page.getByRole('button',{name:'Fe, atomic number 26',exact:true}).first().click()
  await expect(page.getByRole('heading',{name:'Iron',exact:true})).toBeVisible()
  await page.goto('/molecular-lab?input=Ethanol')
  await expect(page.getByRole('heading',{name:'Ethanol',exact:true})).toBeVisible()
  await page.getByRole('button',{name:'3D',exact:true}).click()
  await expect(page.getByText(/Approximate conformer generated/)).toBeVisible()
})

test('guided pathways, mechanism stages and structure editing',async ({ page }) => {
  await page.goto('/demo')
  await page.getByRole('button',{name:'Next',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Reaction pathway',exact:true})).toBeVisible()
  await page.goto('/mechanisms')
  await page.getByRole('button',{name:'Next',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Substitution products'})).toBeVisible()
  await page.goto('/structure-builder')
  await page.getByRole('button',{name:'Benzene',exact:true}).last().click()
  await page.getByRole('group',{name:'Draw molecular structure'}).click({position:{x:170,y:140}})
  await page.getByRole('button',{name:'Validate structure'}).click()
  await expect(page.getByText(/Valid structure · C6H6/)).toBeVisible()
  await page.getByRole('button',{name:'Undo',exact:true}).click()
  await expect(page.getByRole('button',{name:'Validate structure'})).toBeDisabled()
})

for (const width of [320,768,1440]) {
  test('workspace layouts at ' + width + ' px',async ({ page }) => {
    await page.setViewportSize({ width,height:850 })
    for (const path of ['/','/molecular-lab','/transformations','/mechanisms','/structure-builder','/learn','/reference','/demo']) {
      await page.goto(path)
      await expect(page.getByRole('heading',{level:1})).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth),path).toBeLessThanOrEqual(width)
    }
  })
}
