import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { validateReport, renderReport, checkText } from './format.mjs';

try {
  const [input, destination = '.reports'] = process.argv.slice(2);
  if (!input) throw new Error('Usage: npm run report:pdf -- input.json [output-directory]');
  const report = validateReport(JSON.parse(await readFile(input, 'utf8')));
  checkText(JSON.stringify(report));
  const css = await readFile(join(dirname(fileURLToPath(import.meta.url)), 'report.css'), 'utf8');
  const html = renderReport(report, css);
  const out = resolve(destination);
  await mkdir(out, { recursive: true });
  const base = join(out, `Spendwise-Story-${report.story}-Report`);
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined });
  try {
    const page = await browser.newPage();
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({ path: `${base}.pdf`, preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: '<div style="width:100%;text-align:center;font-size:9px"><span class="pageNumber"></span> / <span class="totalPages"></span></div>' });
    await writeFile(`${base}.html`, html);
    console.log(`Created report PDF and HTML in ${out}. Run report:check and inspect rendered pages.`);
  } finally { await browser.close(); }
} catch (error) { console.error(error.message); process.exitCode = 1; }
