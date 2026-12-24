// The pictures messengers show with a link: one for the first page, one for each job, taken from the built pages themselves
// (npm run build first, then npm run cards). They are kept in public/cards and are the same until a picture or a name
// changes. CHROME: the browser's path, where it isn't found by itself.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';

const DIST = path.resolve('dist');
const OUT = path.resolve('public/cards');
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml' };
// the page with nothing on it but its pictures, side by side and as tall as there is room for, the club's logo and the job's
// name
const LOOK = `
  .bar-l, .bar-r, .choice-head, .door-words, .job-under, .dock, .skip { display: none !important }
  .choice > .doors { --gap: 2px !important; margin: 0 !important }
  .choice .door-box { aspect-ratio: auto !important; height: 512px !important }
  .choice .pic { --iw: max(512px / var(--r), 85cqw * 2.1 / 6.1) !important;
    --down: max(var(--ay) - var(--py) * var(--ih), 12px - var(--tip) * var(--ih)) !important }
  .bar { height: 118px !important; grid-template-columns: 1fr !important; justify-items: center }
  .bar::before, .door-box::before, .job-box::after { display: none !important }
  .logo { height: 19px !important }
  .choice { padding: 118px 0 0 !important }
  .at-job .bar { left: var(--pic-w); padding: 0 !important }
  .job-first { padding: 118px 0 72px !important }
  .job-name { font-size: 70px !important }
  .job-words { padding-inline: 62px 0 !important }`;

const server = http
  .createServer((request, response) => {
    const { pathname } = new URL(request.url, 'http://site');
    const file = path.join(DIST, pathname.endsWith('/') ? `${pathname}index.html` : pathname);
    if (!file.startsWith(DIST) || !fs.existsSync(file)) return response.writeHead(404).end();
    response.writeHead(200, { 'content-type': TYPES[file.split('.').pop()] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(response);
  })
  .listen(0, '127.0.0.1');
await new Promise((ready) => server.once('listening', ready));

const browser = await chromium.launch({
  ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
  args: ['--hide-scrollbars'],
});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
fs.mkdirSync(OUT, { recursive: true });
const jobs = fs.readdirSync(DIST).filter((name) => fs.existsSync(path.join(DIST, name, 'index.html')));
for (const name of ['', ...jobs]) {
  await page.goto(`http://127.0.0.1:${server.address().port}/${name && `${name}/`}`, { waitUntil: 'networkidle' });
  if (!(await page.locator('.choice, .job').count())) continue; // a document
  await page.addStyleTag({ content: LOOK });
  await page.evaluate(() => (document.documentElement.style.scrollbarGutter = 'auto'));
  await page.waitForTimeout(300);
  const file = path.join(OUT, `${name || 'all'}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 86 });
  console.log(path.relative('.', file), `${Math.round(fs.statSync(file).size / 1024)} KB`);
}
await browser.close();
server.close();
