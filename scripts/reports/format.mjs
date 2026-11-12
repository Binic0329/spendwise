const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const required = (value, name) => {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Missing text: ${name}`);
};

export function validateReport(report) {
  for (const key of ['title', 'story', 'date', 'status']) required(report[key], key);
  if (!/^[a-zA-Z0-9.-]+$/.test(report.story)) throw new Error('Invalid story identifier');
  if (!Array.isArray(report.sections) || !report.sections.length) throw new Error('Sections required');
  for (const section of report.sections) {
    required(section.title, 'section title');
    if (!Array.isArray(section.blocks) || !section.blocks.length) throw new Error('Blocks required');
    for (const block of section.blocks) {
      switch (block.type) {
        case 'text': required(block.text, 'text'); break;
        case 'code':
          required(block.text, 'code'); required(block.source, 'code source');
          if (!/^[\w./-]+:\d+(?:[-–]\d+)?(?: · .+)?$/u.test(block.source) || /(?:^|\/)\.\.(?:\/|:)/.test(block.source) || block.source.startsWith('/')) throw new Error('Use relative file:line code sources');
          break;
        case 'table':
          if (!Array.isArray(block.headers) || !block.headers.length || !block.headers.every(v => typeof v === 'string')) throw new Error('Table headers required');
          if (!Array.isArray(block.rows) || !block.rows.length || !block.rows.every(row => Array.isArray(row) && row.length === block.headers.length && row.every(v => typeof v === 'string'))) throw new Error('Invalid table rows');
          break;
        case 'flow':
          if (!Array.isArray(block.steps) || !block.steps.length || !block.steps.every(v => typeof v === 'string' && v.trim())) throw new Error('Flow steps required');
          break;
        default: throw new Error('Unsupported report block');
      }
    }
  }
  return report;
}

export function renderReport(report, css) {
  validateReport(report);
  const block = b => {
    if (b.type === 'text') return `<p>${escape(b.text)}</p>`;
    if (b.type === 'code') return `<div class="source">코드 위치: ${escape(b.source)}</div><pre><code>${escape(b.text)}</code></pre>`;
    if (b.type === 'flow') return `<ol class="flow">${b.steps.map(s => `<li>${escape(s)}</li>`).join('')}</ol>`;
    return `<table><thead><tr>${b.headers.map(h => `<th>${escape(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map(c => `<td>${escape(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  };
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>${escape(report.title)}</title><style>${css}</style></head><body><header><span>Spendwise · Story ${escape(report.story)}</span><h1>${escape(report.title)}</h1><p>${escape(report.date)} · ${escape(report.status)}</p></header>${report.sections.map(s => `<section class="${s.blocks.some(b => b.type === 'code') ? 'has-code' : ''}"><h2>${escape(s.title)}</h2>${s.blocks.map(block).join('\n')}</section>`).join('\n')}</body></html>`;
}

export function checkText(text) {
  const patterns = [
    /(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?):\/\//i,
    /(?:\/workspace\/|\/tmp\/|\/home\/|\/Users\/|[A-Z]:\\Users\\)/i,
    /(?:https?:\/\/|\bPR\s*#\s*\d+|\b[0-9a-f]{40}\b)/i,
    /\b(?:\d{1,3}\.){3}\d{1,3}\b/,
    /\b(?:sk-[a-zA-Z0-9_-]{16,}|gh[pousr]_[a-zA-Z0-9]{20,})\b/,
    /(?:password|api_key|access_token)\s*[:=]\s*["']?(?!<REDACTED>|["']?\s*$)[a-zA-Z0-9_/-]{8,}/i,
  ];
  if (patterns.some(p => p.test(text))) throw new Error('Potential sensitive information or excluded identifier found; review locally. Values are not printed.');
}
