const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const { once } = require('node:events');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright-core');

const root = path.join(__dirname, '..');
const qa = path.join(root, '.qa');
const content = require('../src/contenido.json');
const { layout } = require('../src/layout');

async function verify() {
  await fs.mkdir(qa, { recursive: true });
  const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.pdf': 'application/pdf', '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation' };
  const server = http.createServer(async (request, response) => {
    const fullPath = path.resolve(root, '.' + new URL(request.url, 'http://127.0.0.1').pathname);
    const type = types[path.extname(fullPath)];
    if (!fullPath.startsWith(root + path.sep) || !type) {
      response.writeHead(404).end();
      return;
    }
    try {
      const data = await fs.readFile(fullPath);
      response.writeHead(200, { 'Content-Type': type }).end(data);
    } catch {
      response.writeHead(404).end();
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const html = 'http://127.0.0.1:' + server.address().port + '/index.html';
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' });
    const page = await browser.newPage({ viewport: { width: 1312, height: 820 }, acceptDownloads: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(html);
    await page.locator('#actual').waitFor();
    assert.equal(await page.locator('.slide').count(), 24);
    assert.equal(await page.locator('.slide:visible').count(), 1);
    assert.equal(await page.locator('#anterior').isDisabled(), true);
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#actual').inputValue(), '1');
    await page.locator('#anterior').click();
    assert.equal(await page.locator('#actual').inputValue(), '0');
    await page.locator('#siguiente').click();
    assert.equal(await page.locator('#actual').inputValue(), '1');
    await page.locator('#actual').selectOption({ value: '23' });
    assert.equal(await page.locator('#siguiente').isDisabled(), true);
    assert.match(page.url(), /#diapositiva-24$/);
    await page.reload();
    assert.equal(await page.locator('#actual').inputValue(), '23');
    await page.locator('#pantalla').click();
    await page.waitForFunction(() => Boolean(document.fullscreenElement));
    await page.locator('#pantalla').click();
    await page.waitForFunction(() => !document.fullscreenElement);

    for (const name of ['Presentacion_Etica.pptx', 'Presentacion_Etica.pdf']) {
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.locator('a[download][href="' + name + '"]').click(),
      ]);
      assert.equal(await download.failure(), null);
      assert.equal(download.suggestedFilename(), name);
      const [actual, expected] = await Promise.all([
        fs.readFile(await download.path()), fs.readFile(path.join(root, name)),
      ]);
      assert.deepEqual(actual, expected);
    }

    for (const width of [390, 1312]) {
      await page.setViewportSize({ width, height: 820 });
      for (let index = 0; index < 24; index++) {
        await page.locator('#actual').selectOption({ value: String(index) });
        const slide = page.locator('.slide:visible');
        const bounds = await slide.boundingBox();
        assert.ok(Math.abs(bounds.width / bounds.height - 16 / 9) < 0.005);
        assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= width + 1, 'El lienzo rebasa la pantalla');
        const bad = await slide.evaluate(element => {
          const slideBox = element.getBoundingClientRect();
          const tolerance = 1.5;
          const issues = [];
          for (const box of element.querySelectorAll('.text, table')) {
            const target = box.getBoundingClientRect();
            const range = document.createRange();
            range.selectNodeContents(box);
            const glyphs = range.getBoundingClientRect();
            if (glyphs.bottom > target.bottom + tolerance || glyphs.right > target.right + tolerance ||
                glyphs.left < slideBox.left - tolerance || glyphs.right > slideBox.right + tolerance ||
                glyphs.bottom > slideBox.bottom + tolerance) issues.push(box.textContent.trim());
          }
          for (const img of element.querySelectorAll('img')) {
            if (!img.complete || img.naturalWidth < 1) issues.push(img.getAttribute('src'));
          }
          return issues;
        });
        if (bad.length) errors.push(width + ' px, diapositiva ' + (index + 1) + ': ' + bad.join(' | '));
        if (width === 1312) await slide.screenshot({ path: path.join(qa, 'html-' + String(index + 1).padStart(2, '0') + '.png') });
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server.close();
  }

  const pdf = path.join(root, 'Presentacion_Etica.pdf');
  const info = execFileSync('pdfinfo', [pdf], { encoding: 'utf8' });
  assert.match(info, /^Pages:\s+24$/m);
  assert.match(info, /^Page size:\s+960(?:\.\d+)? x 540 pts/m);
  const normalize = (value) => value.normalize('NFC').replace(/\s/g, '');
  const pdfPages = execFileSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' }).split('\f');
  for (const [i, data] of content.entries()) {
    const text = normalize(pdfPages[i]);
    const searchable = layout(data).filter(o => o.type === 'text' && o.value.length > 12);
    for (const o of searchable) {
      const words = o.value.split(/\s+/).filter(word => word.length > 5);
      const missing = words.filter(word => !text.includes(normalize(word)));
      assert.ok(!missing.length, 'PDF ' + data.n + ': ' + missing.join(', '));
    }
  }
  execFileSync('pdftoppm', ['-r', '60', '-png', pdf, path.join(qa, 'ppt')]);
  execFileSync('python3', [path.join(root, 'scripts', 'verificar_pptx.py')], { stdio: 'inherit' });
  console.log('24 diapositivas · navegador móvil y escritorio · navegación, pantalla completa y descargas · PDF 16:9.');
}

verify().catch(error => { console.error(error); process.exitCode = 1; });
