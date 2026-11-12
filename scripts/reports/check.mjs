import { readFile, mkdir } from 'node:fs/promises';
import { resolve, dirname, join, basename } from 'node:path';
import { execFileSync } from 'node:child_process';
import { validateReport, checkText } from './format.mjs';

try {
  const [input, file] = process.argv.slice(2);
  if (!input || !file) throw new Error('Usage: npm run report:check -- input.json report.pdf');
  const report = validateReport(JSON.parse(await readFile(input, 'utf8')));
  checkText(JSON.stringify(report));
  const pdf = resolve(file);
  const text = execFileSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
  checkText(text);
  const normalize = s => s.replace(/\s+/g, '');
  for (const expected of [report.title, ...report.sections.flatMap(s => [s.title, ...s.blocks.filter(b => b.type === 'code').map(b => b.text)])]) {
    if (!normalize(text).includes(normalize(expected))) throw new Error('PDF extraction mismatch: title, heading or code changed. Inspect fonts, quotes and hyphens.');
  }
  const info = execFileSync('pdfinfo', [pdf], { encoding: 'utf8' });
  if (/^Author:\s*\S/m.test(info)) throw new Error('PDF author metadata must be empty.');
  const preview = join(dirname(pdf), `${basename(pdf, '.pdf')}-preview`);
  await mkdir(preview, { recursive: true });
  execFileSync('pdftoppm', ['-scale-to', '1100', '-png', pdf, join(preview, 'page')]);
  console.log(`Basic checks passed. Visually inspect every PNG in ${preview}. This is not a complete secret scan or content review.`);
} catch (error) { console.error(error.message); process.exitCode = 1; }
