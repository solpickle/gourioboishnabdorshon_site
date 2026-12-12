const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const manifest = JSON.parse(fs.readFileSync('articles/manifest.json', 'utf8'));
const routes = ['/index.html', ...manifest.map(article => `/${article.path}`)];
const porbo4DiagramCount = (fs.readFileSync(manifest[3].source, 'utf8').match(/^```mermaid/gm) || []).length;

for (const width of [320, 360, 390, 430, 768, 1024, 1280, 1366, 1440]) {
  test(`all supplied pages fit viewport at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      if (route === '/index.html') {
        await page.getByRole('tab', { name: 'তত্ত্বদর্শন' }).click();
        await page.waitForTimeout(250);
      }
      await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
      const widths = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
      expect(widths.doc, `${route} has page-wide overflow at ${width}px: ${JSON.stringify(widths)}`).toBeLessThanOrEqual(widths.client + 1);
      if (route !== '/index.html') {
        await expect(page.locator('.article-toc a').first()).toBeVisible();
        await expect(page.locator('.article-toc a .toc-number').first()).toBeVisible();
        if (width <= 850) await expect(page.locator('.article-toc details')).toBeVisible();
        const layout = await page.evaluate(() => {
          const article = document.querySelector('#article').getBoundingClientRect();
          const images = [...document.querySelectorAll('#article img')].map(image => image.getBoundingClientRect());
          return { article: { left: article.left, right: article.right }, images: images.map(image => ({ left: image.left, right: image.right })) };
        });
        for (const image of layout.images) {
          expect(image.left).toBeGreaterThanOrEqual(layout.article.left - 1);
          expect(image.right).toBeLessThanOrEqual(layout.article.right + 1);
        }
      }
    }
  });
}

test('Mermaid chart preview scrolls locally and viewer supports zoom, pan, fit and close', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/articles/${manifest[3].path.split('/').pop()}`);
  const diagramIndex = await page.locator('.knowledge-diagram').evaluateAll(figures => figures.map((figure, index) => {
    const svg = figure.querySelector('svg');
    if (!svg) return { index, area: 0 };
    const box = svg.viewBox.baseVal;
    return { index, area: box.width * box.height };
  }).sort((a, b) => b.area - a.area)[0].index);
  const diagram = page.locator('.knowledge-diagram').nth(diagramIndex);
  await expect(diagram).toBeVisible({ timeout: 60_000 });
  const preview = diagram.locator('.mermaid');
  const dimensions = await preview.evaluate(element => ({ client: element.clientWidth, scroll: element.scrollWidth, font: getComputedStyle(element.querySelector('.nodeLabel') || element).fontSize }));
  expect(Number.parseFloat(dimensions.font)).toBeGreaterThanOrEqual(14);
  if (dimensions.scroll > dimensions.client + 2) {
    const scrolled = await preview.evaluate(element => { element.scrollTo({ left: element.scrollWidth, behavior: 'instant' }); return element.scrollLeft; });
    expect(scrolled).toBeGreaterThan(0);
  }
  await diagram.locator('[data-open-flowchart]').click();
  const viewer = page.locator('#flowchart-viewer');
  await expect(viewer).toHaveJSProperty('open', true);
  const stage = viewer.locator('.flowchart-stage');
  const before = await stage.evaluate(element => element.style.transform);
  await viewer.getByRole('button', { name: 'চিত্র বড় করুন' }).click();
  const zoomed = await stage.evaluate(element => element.style.transform);
  expect(zoomed).not.toBe(before);
  const viewport = viewer.locator('.flowchart-viewport');
  await viewport.focus();
  await expect(viewport).toBeFocused();
  await viewport.evaluate(element => element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })));
  const panned = await stage.evaluate(element => element.style.transform);
  expect(panned).not.toBe(zoomed);
  await viewer.getByRole('button', { name: 'ফিট' }).click();
  await viewer.getByRole('button', { name: 'বন্ধ' }).click();
  await expect(viewer).not.toHaveJSProperty('open', true);
  await expect(diagram.locator('[data-open-flowchart]')).toBeFocused();
});

test('large Mermaid charts can be reached at desktop and phone widths', async ({ page }) => {
  for (const width of [1280, 360, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/articles/${manifest[3].path.split('/').pop()}`);
    await expect.poll(() => page.locator('.knowledge-diagram svg').count()).toBe(porbo4DiagramCount);
    const wideIndex = await page.locator('.knowledge-diagram').evaluateAll(figures => figures.map((figure, index) => {
      const svg = figure.querySelector('svg');
      return { index, width: svg?.viewBox.baseVal.width || 0 };
    }).sort((a, b) => b.width - a.width)[0].index);
    const trigger = page.locator('.diagram-expand').nth(wideIndex);
    await expect(trigger).toBeEnabled({ timeout: 60_000 });
    await trigger.click();
    const viewport = page.locator('.flowchart-viewport');
    const stage = page.locator('.flowchart-stage');
    await page.locator('[data-fit]').click();
    const bounds = await page.evaluate(() => {
      const v = document.querySelector('.flowchart-viewport').getBoundingClientRect();
      const s = document.querySelector('.flowchart-stage svg').getBoundingClientRect();
      return { view: { left: v.left, top: v.top, right: v.right, bottom: v.bottom }, svg: { left: s.left, top: s.top, right: s.right, bottom: s.bottom } };
    });
    expect(bounds.svg.left).toBeGreaterThanOrEqual(bounds.view.left - 1);
    expect(bounds.svg.top).toBeGreaterThanOrEqual(bounds.view.top - 1);
    expect(bounds.svg.right).toBeLessThanOrEqual(bounds.view.right + 1);
    expect(bounds.svg.bottom).toBeLessThanOrEqual(bounds.view.bottom + 1);
    for (let zoom = 0; zoom < 4; zoom++) await page.locator('[data-zoom-in]').click();
    const beforePan = await stage.evaluate(element => element.style.transform);
    const box = await viewport.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - 80, box.y + box.height / 2 - 30, { steps: 4 });
    await page.mouse.up();
    await expect.poll(() => stage.evaluate(element => element.style.transform)).not.toBe(beforePan);
    if (width === 360) {
      const touch = await page.context().newCDPSession(page);
      await touch.send('Emulation.setTouchEmulationEnabled', { enabled: true });
      const beforeTouch = await stage.evaluate(element => element.style.transform);
      const point = { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2), id: 1 };
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...point, x: point.x - 45, y: point.y - 25 }] });
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await expect.poll(() => stage.evaluate(element => element.style.transform)).not.toBe(beforeTouch);
      await touch.detach();
    }
    await page.locator('[data-fit]').click();
    await page.keyboard.press('Escape');
    await expect(page.locator('#flowchart-viewer')).not.toHaveJSProperty('open', true);
  }
});

test('each manifest article renders every Mermaid diagram and keeps headings, tables and buttons contained', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const article of manifest) {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    const response = await page.goto(`/${article.path}`);
    expect(response.status(), article.path).toBe(200);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.fonts.check('16px "Noto Serif Bengali"'))).toBe(true);
    const expected = (fs.readFileSync(article.source, 'utf8').match(/^```mermaid/gm) || []).length;
    await expect.poll(async () => await page.locator('.knowledge-diagram svg').count() + await page.locator('.diagram-error').count(), { timeout: 60_000 }).toBe(expected);
    await expect(page.locator('.diagram-error')).toHaveCount(0);
    expect(errors, article.path).toEqual([]);
    const structure = await page.evaluate(() => {
      const articleBox = document.querySelector('#article').getBoundingClientRect();
      const ids = [...document.querySelectorAll('[id]')].map(node => node.id);
      const unresolved = [...document.querySelectorAll('a[href^="#"]')].filter(link => !document.getElementById(decodeURIComponent(link.hash.slice(1)))).map(link => link.href);
      const tables = [...document.querySelectorAll('.table-scroll')].map(box => ({ scroll: box.scrollWidth, client: box.clientWidth }));
      const textBlocks = [...document.querySelectorAll('#article h2, #article h3, #article h4, #article p, #article blockquote, #article .knowledge-diagram')].filter(element => !element.closest('.mermaid')).map(element => {
        const box = element.getBoundingClientRect();
        return { left: box.left >= articleBox.left - 1, right: box.right <= articleBox.right + 1 };
      });
      const diagramAlignment = [...document.querySelectorAll('.knowledge-diagram .mermaid')].map(box => {
        const svg = box.querySelector('svg');
        if (!svg) return true;
        const chart = svg.getBoundingClientRect(), container = box.getBoundingClientRect();
        return chart.width > box.clientWidth + 1 || Math.abs((chart.left + chart.right - container.left - container.right) / 2) <= 2;
      });
      const diagramButtons = [...document.querySelectorAll('.knowledge-diagram [data-open-flowchart]')].map(button => {
        const b = button.getBoundingClientRect(), f = button.closest('.knowledge-diagram').getBoundingClientRect();
        return { left: b.left >= f.left - 1, right: b.right <= f.right + 1, visible: b.width > 0 && b.height > 0 };
      });
      return { articleBox: { left: articleBox.left, right: articleBox.right }, ids, unresolved, tables, textBlocks, diagramAlignment, diagramButtons };
    });
    expect(new Set(structure.ids).size).toBe(structure.ids.length);
    expect(structure.unresolved).toEqual([]);
    expect(structure.textBlocks.every(block => block.left && block.right)).toBe(true);
    expect(structure.diagramAlignment.every(aligned => aligned)).toBe(true);
    expect(structure.diagramButtons.every(button => button.left && button.right && button.visible)).toBe(true);
    for (const table of structure.tables) expect(table.client).toBeGreaterThan(0);
  }
});

test('a Mermaid CDN failure does not disable tabs, search or navigation', async ({ page }) => {
  await page.route('**/mermaid.esm.min.mjs*', route => route.fulfill({ status: 503, body: 'Offline test response' }));
  await page.goto('/index.html');
  await expect(page.locator('.diagram-error').first()).toBeVisible({ timeout: 60_000 });
  await page.locator('.diagram-error button').first().click();
  await expect(page.locator('.diagram-error').first()).toBeVisible();
  await page.getByRole('tab', { name: 'তত্ত্বদর্শন' }).click();
  await expect(page.locator('.tattva-library-search input')).toBeVisible();
  await page.locator('.tattva-library-search input').fill('কৃষ্ণ');
  await expect(page.locator('.lesson-entry').first()).toBeVisible();
});

test('heading links resolve, active TOCs sync, sidebar search and reduced CSS viewport work', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/index.html#porichiti');
  await expect(page.getByRole('tab', { name: 'পরিচিতি' })).toHaveAttribute('aria-selected', 'true');
  const invalidHomeLinks = await page.locator('a[href^="#"]').evaluateAll(links => links.filter(link => !document.getElementById(decodeURIComponent(link.hash.slice(1)))).map(link => link.href));
  expect(invalidHomeLinks).toEqual([]);
  const firstChapter = page.locator('.porichoy-content .porichoy-chapter-heading').first();
  const chapterId = await firstChapter.getAttribute('id');
  await firstChapter.scrollIntoViewIfNeeded();
  await expect(page.locator(`.side a[href="#${chapterId}"]`).first()).toHaveClass(/active/);
  const linksBeforeSearch = await page.locator('.page.active .desktop-toc a:not([hidden])').count();
  await page.locator('.page.active .desktop-toc .search').fill('কৃষ্ণ');
  await expect.poll(() => page.locator('.page.active .desktop-toc a:not([hidden])').count()).toBeLessThan(linksBeforeSearch);
  await expect.poll(() => page.locator('.page.active .desktop-toc a:not([hidden])').count()).toBeGreaterThan(0);
  await page.goto('/index.html#tottodorshon');
  await expect(page.getByRole('tab', { name: 'তত্ত্বদর্শন' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'পরিচিতি' }).click();
  const homeDiagrams = (fs.readFileSync('00_porichiti.md', 'utf8').match(/^```mermaid/gm) || []).length;
  await expect.poll(async () => await page.locator('#porichiti .knowledge-diagram svg').count() + await page.locator('#porichiti .diagram-error').count(), { timeout: 60_000 }).toBe(homeDiagrams);
  await page.getByRole('tab', { name: 'তত্ত্বদর্শন' }).click();
  await page.locator('#tattva-search').fill('রামানন্দ');
  await expect(page.locator('.lesson-entry').filter({ hasText: 'রামানন্দ' })).toBeVisible();
  await page.setViewportSize({ width: 1024, height: 900 });
  const reduced = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, client: document.documentElement.clientWidth, inner: innerWidth }));
  expect(reduced.doc).toBeLessThanOrEqual(reduced.client + 1);
  expect(reduced.client).toBeLessThan(1280);
});
