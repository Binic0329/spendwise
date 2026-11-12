import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateReport, renderReport, checkText } from './format.mjs';
const report = { title: '점검', story: 'demo', date: '2026-11-12', status: '샘플', sections: [{ title: '코드', blocks: [{ type: 'code', source: 'src/example.ts:1-2 · 설명용 예제', text: 'const memo = "점심";\nconst date = "2026-11-01";' }] }] };
test('renders code and malicious markup as text, without altering code characters', () => {
  const html = renderReport(report, '');
  assert.ok(html.includes('&quot;2026-11-01&quot;'));
  const bad = structuredClone(report); bad.title = '<script>alert(1)</script>';
  assert.ok(!renderReport(bad, '').includes('<script>'));
});
test('rejects invalid sources, traversal identifiers and malformed tables', () => {
  const bad = structuredClone(report); bad.story = '../outside';
  assert.throws(() => validateReport(bad));
  bad.story = 'demo'; bad.sections[0].blocks[0].source = '/home/user/test.ts:1';
  assert.throws(() => validateReport(bad));
  bad.sections[0].blocks = [{ type: 'table', headers: ['A'], rows: [['B', 'C']] }];
  assert.throws(() => validateReport(bad));
});
test('rejects excluded information without echoing values', () => {
  for (const value of ['postgresql://private/secret', '/home/person/file', 'https://github.com/org/repo/pull/1', 'PR #7', '127.0.0.1', 'sk-abcdefghijklmnopqrstuv']) {
    assert.throws(() => checkText(value), e => !e.message.includes(value));
  }
  assert.doesNotThrow(() => checkText('DATABASE_URL, await, const amount = 12000;'));
});
