import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanGuide, coverTitle, guideFileName, guideHtml, guidePrompt, instagramHandle, promisesFreebie, whatsappLink } from './reel-guide.js';

const raw = {
  keyword: 'pdf!', label: 'FREE GUIDE · 3 STEPS', title: 'The 10 questions', subtitle: 'Find them, answer them', coverLine: 'Reply ആണ് late',
  stat: { value: '62%', text: 'of 1,200 messages' }, intro: 'Why. How.', needs: ['WhatsApp Business'],
  steps: [
    { title: 'Step 1a: Export one chat', text: 'Open the chat.\nTap ⋮ → More.', path: ['Chat', '⋮', 'More', 'Export chat'], tips: ['iPhone: tap the name'], screen: { app: 'WhatsApp', header: 'More', rows: ['Report', 'Export chat'], highlight: 1, callout: 'Tap' } },
    { title: 'Ask Claude', text: 'Paste the prompt.', path: [], tips: [], screen: { app: '', header: '', rows: ['a'], highlight: 7, callout: '' } }, // highlight out of range
    { title: '', text: 'no title: dropped', path: [], tips: [], screen: { app: '', header: '', rows: [], highlight: -1, callout: '' } },
  ],
  prompt: { title: 'COPY THIS PROMPT', text: 'I run a [business].\n1. List...' },
  sections: [
    { heading: 'Example', intro: '', kind: 'table', items: [], table: { headers: ['Question', 'Reply'], rows: [['Price?', 'Rs [x]']] } },
    { heading: 'Empty table', intro: '', kind: 'table', items: [], table: { headers: ['A'], rows: [] } }, // dropped
    { heading: 'Doubts', intro: '', kind: 'qa', items: ['Free? — Yes'], table: { headers: [], rows: [] } },
  ],
  note: 'Menus can differ.', endTitle: 'Follow', endText: 'More soon',
};

test('guide: the AI answer is cleaned (keyword, step prefixes, bad screens, empty parts)', () => {
  const g = cleanGuide(raw, 'Fallback');
  assert.equal(g.keyword, 'PDF');
  assert.deepEqual(g.steps.map((s) => s.title), ['Export one chat', 'Ask Claude']);
  assert.equal(g.steps[0].screen.highlight, 1); assert.equal(g.steps[1].screen.highlight, -1);
  assert.deepEqual(g.sections.map((s) => s.heading), ['Example', 'Doubts']);
  assert.equal(cleanGuide({}, 'Fallback').title, 'Fallback');
  assert.equal(cleanGuide({}, 'x').keyword, 'PDF');
  // A too-long line ends on a whole word, never "…3 hours to the cli".
  const long = cleanGuide({ stat: { value: '6 months', text: 'is how long a family from Wayanad had been watching the doctor\'s reels. Then they travelled 3 hours to the clinic.' } }, 'x').stat.text;
  assert.ok(long.length <= 110); assert.match(long, /to the…$|hours…$|to…$/); assert.doesNotMatch(long, /cli…$/);
});

test('guide: carousel HTML has the cover, a page per step, the copyable prompt and escaped text', () => {
  const g = cleanGuide({ ...raw, title: 'Tags <b> & "quotes"' }, 'x');
  const html = guideHtml(g, { author: 'Ananthu', fontsDir: '/fonts' });
  assert.match(html, /Tags &lt;b&gt; &amp; &quot;quotes&quot;/); assert.doesNotMatch(html, /Tags <b>/);
  assert.match(html, /@page\{size:540px 675px/);
  assert.equal((html.match(/class="chip">STEP \d OF 2</g) ?? []).length, 2);
  assert.match(html, /<div class="ln">I run a \[business\]\.<\/div><div class="ln">1\. List\.\.\.<\/div>/);
  assert.match(html, /<p>Open the chat\.<\/p><p>Tap ⋮ → More\.<\/p>/);
  assert.match(html, /<div class="row hit"><span>Export chat<\/span><em class="mk"><i><\/i><\/em><em class="stk">Tap<\/em>/);
  assert.match(html, /<b class="q">Free\?<\/b><p>Yes<\/p>/);
  assert.match(html, /Follow on Instagram<\/span><strong>Ananthu<\/strong>/); assert.doesNotMatch(html, /comment “PDF”/i);
  assert.match(guideHtml(g, { author: 'A', fontsDir: '/f', instagram: 'https://instagram.com/ananthu.ai/' }), /<strong>@ananthu\.ai<\/strong>/);
  assert.match(html, /document\.fonts\.ready/);
});

test('guide: cover sticker, file names and the prompt', () => {
  assert.equal(coverTitle('The 10 questions your customers ask'), 'The <u>10 questions</u> your customers ask');
  assert.equal(coverTitle('No number & here'), 'No number &amp; here');
  assert.equal(instagramHandle('@dr.smile_'), '@dr.smile_'); assert.equal(instagramHandle('not a handle!'), '');
  assert.equal(guideFileName('10 Questions: Your Customers!'), '10-Questions-Your-Customers.pdf');
  const prompt = guidePrompt({ talk: 'മൂന്ന് step', title: 'T', author: 'A', keyword: 'PDF' });
  assert.match(prompt, /Android and iPhone/); assert.match(prompt, /"PDF" exactly/); assert.match(prompt, /മൂന്ന് step/);
  // Every reel uses the one comment word (server/freebie.ts) unless an older reel asked for another.
  assert.match(guidePrompt({ talk: 'x', title: 'T', author: 'A' }), /"PDF" exactly/);
  assert.match(guidePrompt({ talk: 'x', title: 'T', author: 'A', keyword: 'PLAN' }), /"PLAN" exactly/);
});

test('guide: an English account gets an English cover line and no Malayalam (Jithu English, 2026-12-19)', () => {
  const english = guidePrompt({ talk: 'Start with the moment.', title: 'T', author: 'A', english: true });
  assert.match(english, /"coverLine": one short line in English/);
  assert.doesNotMatch(english, /Malayalam script taken from the talk/);
  assert.match(guidePrompt({ talk: 'x', title: 'T', author: 'A' }), /"coverLine": one short line in Malayalam script/);
});

test('guide: catalogue address from the title', async () => {
  const { guideSlug } = await import('./catalogue.js');
  assert.equal(guideSlug('10 Questions Your Customers Always Ask PDF'), '10-questions-your-customers-always-ask');
  assert.equal(guideSlug('Café: ചോദ്യം & tips!'), 'cafe-tips');
  assert.equal(guideSlug('ചോദ്യം'), 'guide');
  assert.ok(guideSlug('word '.repeat(40)).length <= 60);
  const { whoSlug } = await import('./catalogue.js');
  assert.equal(whoSlug('jithu'), 'jithu'); assert.equal(whoSlug('Smile Craft Dental'), 'smile-craft-dental');
  assert.equal(whoSlug('guides'), 'guides-page'); // never one of the catalogue's own paths
});

test('guide: which reels promise a freebie for a comment', () => {
  assert.ok(promisesFreebie('Full checklist വേണമെങ്കിൽ "Reel" എന്ന് comment ചെയ്യൂ'));
  assert.ok(promisesFreebie('ഈ നാല് steps plan വേണമെങ്കിൽ comment-ൽ "Plan" എന്ന് ഇടൂ.'));
  assert.ok(promisesFreebie("Comment PDF and I'll send it to you"));
  assert.ok(promisesFreebie('റെഡി പ്രോംപ്റ്റും PDF-ലുണ്ട്. PDF എന്ന് കമൻ്റ് ചെയ്യ്.')); // chillu ൻ + virama (Part 2's words)
  assert.ok(promisesFreebie('PDF എന്ന് കമന്‍റ് ചെയ്യൂ')); // ZWJ spelling
  assert.ok(!promisesFreebie('Comment your number below.'));
  assert.ok(!promisesFreebie('No ask in this one, just follow for more.'));
  assert.match(guidePrompt({ talk: '', title: 'T', author: 'A', source: 'Step 1 Focus' }), /THE CREATOR'S PDF \(its text\):\nStep 1 Focus/);
  assert.doesNotMatch(guidePrompt({ talk: 'x', title: 'T', author: 'A' }), /CREATOR'S PDF/);
});

test('guide: manual steps carry exact commands; the easy way with AI gets its own page before the prompt', async () => {
  const long = `curl ${'x'.repeat(420)}`;
  const g = cleanGuide({ ...raw,
    steps: [{ ...raw.steps[0], commands: ['  npm install -g @openai/codex  ', '', long, 'bench new-site [your-site] <b>'] }],
    aiWay: { title: 'The easy way: let Claude Code do it', tool: 'Claude Code or Codex', intro: 'It sets it up; you log in.', setup: ['1. Get Claude Pro', 'Open Terminal'], commands: ['curl -fsSL https://claude.ai/install.sh | bash', 'claude'], check: ['You see the CRM login page'] } }, 'x');
  assert.deepEqual(g.steps[0].commands, ['npm install -g @openai/codex', 'bench new-site [your-site] <b>']); // trimmed, never cut with "…": a too-long one is dropped
  const html = guideHtml(g, { author: 'A', fontsDir: '/f' });
  assert.match(html, /<div class="cmd"><span>TYPE \/ PASTE<\/span><code>npm install -g @openai\/codex<\/code><\/div>/);
  assert.match(html, /<code>bench new-site \[your-site\] &lt;b&gt;<\/code>/);
  assert.match(html, /THE EASY WAY · WITH AI<\/span><h2 class="h once">The easy way: let Claude Code do it/);
  assert.match(html, /<b>1<\/b><span>Get Claude Pro<\/span>/); // the AI's own "1." is not doubled
  assert.ok(html.indexOf('THE EASY WAY · WITH AI') < html.indexOf('Copy it. Paste it. Done.'));
  assert.ok(html.indexOf('STEP 1 OF 1') < html.indexOf('THE EASY WAY · WITH AI'));
  // Older saved guides (no commands, no aiWay) still print.
  const old = cleanGuide(raw, 'x') as any; delete old.aiWay; old.steps.forEach((s: any) => delete s.commands);
  assert.doesNotMatch(guideHtml(old, { author: 'A', fontsDir: '/f' }), /THE EASY WAY|class="cmd"/);
  const prompt = guidePrompt({ talk: 'x', title: 'T', author: 'A' });
  assert.match(prompt, /THE MANUAL WAY/); assert.match(prompt, /THE EASY WAY WITH AI/); assert.match(prompt, /Claude Code or Codex/); assert.match(prompt, /"prompt": ALWAYS/);
});

test('chrome: waits for the first tab, else opens one ("Chrome opened no page")', async () => {
  const { firstPage } = await import('./chrome-pdf.js');
  let lists = 0;
  const late = async (url: string) => (url.includes('/json/list') ? (++lists < 3 ? [] : [{ type: 'page', webSocketDebuggerUrl: 'ws://late' }]) : null);
  assert.equal((await firstPage('1', 3_000, late)).webSocketDebuggerUrl, 'ws://late');
  const calls: string[] = [];
  const never = async (url: string, init?: RequestInit) => { calls.push(`${init?.method ?? 'GET'} ${url}`); return url.includes('/json/new') ? { type: 'page', webSocketDebuggerUrl: 'ws://new' } : []; };
  assert.equal((await firstPage('9', 200, never)).webSocketDebuggerUrl, 'ws://new');
  assert.ok(calls.includes('PUT http://127.0.0.1:9/json/new?about:blank'));
  await assert.rejects(firstPage('9', 0, async () => []), /Chrome opened no page/);
});

test('a PDF with a WhatsApp number ends with the free clinic check button; the others keep their own ending', () => {
  const g = cleanGuide({ title: 'T', steps: [{ title: 'S', text: 'x' }], endTitle: 'Bye', note: 'Menus can differ.' }, 'T');
  const html = guideHtml(g, { author: 'Jithu', fontsDir: '/f', instagram: '@clinic_growth_hacker', whatsapp: '+91 95678 04584' });
  assert.match(html, /<a class="wa" href="https:\/\/wa\.me\/919567804584\?text=Hi%20Jithu/); assert.match(html, /Menus can differ\./); assert.doesNotMatch(html, /<h2>Bye/);
  const plain = guideHtml(g, { author: 'A', fontsDir: '/f' }); assert.doesNotMatch(plain, /wa\.me/); assert.match(plain, /<h2>Bye/);
  assert.equal(whatsappLink('12'), ''); assert.equal(whatsappLink(undefined), '');
});
