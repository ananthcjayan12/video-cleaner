import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { freeSlug, guidePrintHtml, guidePrompt, renderGuidePage, slugify, validateContent, type Guide } from './free-guides.js';

const TEMPLATE = `<!doctype html><html><head><meta name="description" content="old"><meta property="og:title" content="old"><meta property="og:description" content="old"><meta property="og:url" content="https://x/free/sellbird/"><style>.sb-row span:nth-child(2):before{content:'Before: ';font-weight:700}
  .sb-row span:nth-child(3):before{content:'Sellbird: ';font-weight:700;color:var(--green)}</style><title>Old</title></head><body><nav>NAV</nav><main id="marketing-main" class="sb">OLD MAIN</main><footer>FOOT</footer></body></html>`;
const RAW = {
  slug: 'Clinic Trust Playbook!', title: 'Clinic trust playbook', description: 'Free PDF.', eyebrow: 'FREE PLAYBOOK',
  heroTitle: 'Patients book the clinic they trust.', heroAccent: 'Market trust.', lead: 'A guide <script>alert(1)</script>',
  links: [{ label: 'Bad', url: 'javascript:alert(1)' }, { label: 'Site', url: 'https://example.org/a' }],
  sections: [
    { heading: 'Rules', blocks: [{ type: 'table', headers: ["Don't", 'Why', 'Do'], rows: [['Discounts', 'Ethics', 'Explain fees']] }, { type: 'bogus', text: 'x' }] },
    { heading: 'Scripts', blocks: [{ type: 'steps', items: [{ title: 'One', text: 'Say "hi"', code: 'ls' }] }, { type: 'chips', items: ['a', '', 'b'] }] },
    { heading: 'Empty', blocks: [] },
  ],
};

test('free guides: content is cleaned to known fields and safe links', () => {
  const c = validateContent(RAW);
  assert.equal(c.slug, 'clinic-trust-playbook');
  assert.equal(c.sections.length, 2, 'a section with no usable blocks is dropped');
  assert.equal(c.sections[0].blocks.length, 1, 'unknown block types are dropped');
  assert.deepEqual(c.links, [{ label: 'Site', url: 'https://example.org/a' }]);
  assert.throws(() => validateContent({ title: 'x', heroTitle: 'y', sections: [] }), /fewer than two sections/);
  assert.equal(slugify('  Hello, World — 2026 Guide '), 'hello-world-2026-guide');
});

test('free guides: page keeps the site shell, escapes text and labels table cells', async () => {
  const html = await renderGuidePage(validateContent(RAW), '/free/clinic-trust-playbook.pdf', TEMPLATE);
  assert.match(html, /<nav>NAV<\/nav>/); assert.match(html, /<footer>FOOT<\/footer>/); assert.doesNotMatch(html, /OLD MAIN/);
  assert.match(html, /<title>Clinic trust playbook<\/title>/);
  assert.match(html, /og:url" content="https:\/\/flosspost\.srshti\.co\.in\/free\/clinic-trust-playbook\/"/);
  assert.doesNotMatch(html, /<script>alert/); assert.match(html, /&lt;script&gt;/);
  assert.match(html, /data-l="Why">Ethics/); assert.match(html, /content:attr\(data-l\)/); assert.doesNotMatch(html, /Sellbird/);
  assert.match(html, /href="\/free\/clinic-trust-playbook\.pdf" download/);
  assert.match(guidePrintHtml(validateContent(RAW)), /<td><b>Discounts<\/b><\/td>/);
});

test('free guides: never takes over an existing page; reuses its own', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'fg-'));
  await fs.mkdir(path.join(dir, 'sellbird')); await fs.writeFile(path.join(dir, 'sellbird', 'index.html'), 'hand made');
  await fs.writeFile(path.join(dir, 'quiz.pdf'), 'x');
  assert.equal(await freeSlug('sellbird', 'g1', dir), 'sellbird-2');
  assert.equal(await freeSlug('quiz', 'g1', dir), 'quiz-2', 'a PDF with that name also blocks the slug');
  await fs.mkdir(path.join(dir, 'mine')); await fs.writeFile(path.join(dir, 'mine', 'index.html'), '<!-- free-guide:g1 -->');
  assert.equal(await freeSlug('mine', 'g1', dir), 'mine');
  assert.equal(await freeSlug('mine', 'g2', dir), 'mine-2');
  await fs.rm(dir, { recursive: true, force: true });
});

test('free guides: ideas research in Gemini web, PDFs read the file, changes revise', () => {
  const base: Guide = { id: 'abcdefgh-1234', createdAt: 0, updatedAt: 0, kind: 'idea', idea: 'Harvey setup', state: 'working' };
  const idea = guidePrompt(base, '/tmp/g');
  assert.match(idea, /gemini\.google\.com/); assert.match(idea, /never any Gemini API key/); assert.match(idea, /Harvey setup/);
  const pdf = guidePrompt({ ...base, kind: 'pdf' }, '/tmp/g');
  assert.match(pdf, /\/tmp\/g\/source\.pdf/); assert.doesNotMatch(pdf, /gemini\.google\.com/);
  assert.match(guidePrompt(base, '/tmp/g', 'make it shorter'), /overwrite[\s\S]*make it shorter/);
});
