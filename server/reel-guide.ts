import { printHtmlToPdf } from './chrome-pdf.js';
import { FREEBIE_KEYWORD } from './freebie.js';
import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateStructuredText, type TextModelChoice, type TextModelConfig } from './text-models.js';
import type { Freebie } from './brand-theme.js';

/**
 * The reel's own PDF guide (owner, 2026-12-04): when a reel promises "comment PDF and I'll send it", the app writes that
 * PDF too. One AI call turns the talk into a complete, correct how-to (every step with the exact menu path, Android and
 * iPhone where they differ, the full ready-to-paste prompt, examples, mistakes, a bonus); it is laid out in the approved
 * "field manual" design (cream paper, black ink, signal orange, dot-matrix numbers, a phone sketch per step) and printed
 * to a text PDF with Chrome. It is saved as the reel's freebie, so the reel shows it scrolling on a phone while the
 * speaker talks about it (renderPdfScroll), and the app offers it to download and share.
 */
export type GuideScreen = { app: string; header: string; rows: string[]; highlight: number; callout: string };
export type GuideStep = { title: string; text: string; path: string[]; commands: string[]; tips: string[]; screen: GuideScreen };
/** The easy way (owner, 2026-12-08): the same result by asking an AI (Claude Code / Codex for computer work); its ready prompt is guide.prompt. */
export type GuideAiWay = { title: string; tool: string; intro: string; setup: string[]; commands: string[]; check: string[] };
export type GuideSection = { heading: string; intro: string; kind: 'list' | 'checklist' | 'table' | 'qa'; items: string[]; table: { headers: string[]; rows: string[][] } };
export type ReelGuide = {
  keyword: string; label: string; title: string; subtitle: string; coverLine: string;
  stat: { value: string; text: string }; intro: string; needs: string[]; steps: GuideStep[];
  prompt: { title: string; text: string }; aiWay: GuideAiWay; sections: GuideSection[]; note: string; endTitle: string; endText: string;
};

const S = { type: 'string' } as const;
const LIST = { type: 'array', items: S } as const;
const obj = (properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
export const GUIDE_SCHEMA = obj({
  keyword: S, label: S, title: S, subtitle: S, coverLine: S,
  stat: obj({ value: S, text: S }), intro: S, needs: LIST,
  steps: { type: 'array', items: obj({ title: S, text: S, path: LIST, commands: LIST, tips: LIST, screen: obj({ app: S, header: S, rows: LIST, highlight: { type: 'integer' }, callout: S }) }) },
  prompt: obj({ title: S, text: S }),
  aiWay: obj({ title: S, tool: S, intro: S, setup: LIST, commands: LIST, check: LIST }),
  sections: { type: 'array', items: obj({ heading: S, intro: S, kind: { type: 'string', enum: ['list', 'checklist', 'table', 'qa'] }, items: LIST, table: obj({ headers: LIST, rows: { type: 'array', items: LIST } }) }) },
  note: S, endTitle: S, endText: S,
});

export function guidePrompt(options: { talk: string; title: string; author: string; directorNotes?: string; keyword?: string; source?: string; english?: boolean }) {
  return [
    `A creator (${options.author}) made an Instagram reel titled "${options.title}" and promised viewers a free PDF guide. Write that PDF.`,
    options.source ? 'The creator ALREADY WROTE this PDF (its text is below, under THE CREATOR\'S PDF). Your job is to lay it out in our design: use ALL of its content (every step, table row, checklist item, number, example and tip) and keep its facts and numbers exactly. Do not invent new facts, numbers or claims; only add the small how-to detail a beginner needs to follow it. Its main steps or sections become "steps" (no phone sketch needed for steps without an app: rows [] and highlight -1); its tables, checklists and examples become "sections".' : '',
    'It must be the most useful, COMPLETE and CORRECT version of what the reel teaches, so someone who never saw the reel can follow it alone on their phone and succeed.',
    'Every PDF has TWO WAYS to do it: (1) THE MANUAL WAY: "steps", very easy to follow, with the exact commands; (2) THE EASY WAY WITH AI: "aiWay" plus the ready-to-paste prompt in "prompt", so anyone can get the same result by asking an AI.',
    'RULES:',
    '- VERY EASY TO FOLLOW: write for someone who has never done this. One action per line, numbered ("1. Open …\\n2. Tap …"). Say what they should SEE after each action ("You will see a green Connected message"). Explain any technical word in a few words the first time (e.g. "Terminal (the black window where you type commands)"). No step may assume knowledge the guide did not give.',
    '- "commands" (per step): every command, code, formula, web address or exact text the reader must type or paste in that step, one per item, EXACTLY as typed (e.g. "npm install -g @openai/codex", "https://crm.example.com/app"), with [square brackets] for what they replace. Say in "text" where to type it (Terminal, browser address bar, a settings box). [] when the step has nothing to type.',
    '- "aiWay": the easy way with AI. "tool": for work on a computer, files, data import, websites, servers or connecting apps, "Claude Code or Codex"; for writing or thinking work (replies, captions, plans), "Claude or ChatGPT". "title" like "The easy way: let Claude Code do it". "intro": 1-2 sentences on what the AI will do for them and what they still do themselves (e.g. log in, approve). "setup": numbered, beginner-simple steps to get the tool ready ONCE (which paid plan, install, sign in, open the right folder or chat, paste the prompt), one action per item. "commands": the exact install/start commands for that setup (Claude Code: "curl -fsSL https://claude.ai/install.sh | bash" on Mac/Linux, "irm https://claude.ai/install.ps1 | iex" in Windows PowerShell, then "claude"; Codex: "npm install -g @openai/codex", then "codex"; or say the desktop app if easier); [] for the chat apps. "check": 2-4 ways to check the AI did it right.',
    '- "prompt": ALWAYS the full ready-to-paste prompt for the easy way (if the reel mentions its own prompt, that one, made complete): it tells the AI the goal, the reader\'s situation in [square brackets], every manual step for it to do in order, to explain each step in simple words, to ask before deleting or changing anything important and before spending money, to stop and tell the reader exactly what to click when only they can do it (logins, payments, permissions), and to finish with a short check that it worked. Detailed and numbered, with the exact output wanted.',
    '- "steps": the reel\'s MAIN steps (usually 3-5, the same count and order the reel uses). Never split them into 1a/1b: put the detail inside the step ("text" may use line breaks for numbered sub-steps; "tips" for extra notes). Titles WITHOUT "Step 1:" (the number is drawn).',
    '- Every step the reel mentions, in order, nothing skipped, plus any small step the reel skipped that a beginner needs (where an exported file goes, how to attach files in Claude or ChatGPT, limits, what to do if a menu is missing).',
    '- Exact, current (2026) menu names and tap paths as they appear in the apps. Where Android and iPhone differ, give both (e.g. "Android: ⋮ → More → Export chat · iPhone: tap the contact name → Export Chat"). If you are not sure a menu name is exact, describe it plainly instead of inventing one.',
    '- "path": the taps of that step as short labels in order (e.g. ["Chat", "⋮", "More", "Export chat", "Without media"]); [] when the step has no taps.',
    '- "screen": a simple sketch of the phone screen for that step: the app name, the screen\'s header text, 3-6 row labels as they appear on that screen, the index (0-based) of the row to tap (-1 for none) and a 1-4 word callout (e.g. "Tap here").',
    '- 2-4 extra "sections" that make the PDF worth saving: worked examples (e.g. a table of typical questions with a ready reply and shortcut), mistakes to avoid, a checklist, a bonus tip the reel mentions. kind "table" uses table.headers/rows (items []); other kinds use items (table {headers:[],rows:[]}); "qa" items are "Question — Answer".',
    `- "stat": a striking number FROM THE TALK${options.source ? ' OR THE CREATOR\'S PDF' : ''} only (value like "62%", text the rest of the sentence in at most 90 characters); value "" if there is none. Never invent numbers or facts.`,
    // An English account (Jithu English, owner 2026-12-19) speaks to all of India: no Malayalam anywhere in its PDF.
    options.english
      ? '- Clear, simple English a small-business or clinic owner anywhere in India understands; short sentences. No Malayalam or other Indian script anywhere. "coverLine": one short line in English taken from the talk (the punch line), or "".'
      : '- Clear, simple English a small-business or clinic owner in Kerala understands; short sentences. "coverLine": one short line in Malayalam script taken from the talk (the punch line), or "".',
    `- "keyword": the word viewers comment to get the PDF: "${options.keyword || FREEBIE_KEYWORD}" exactly (every reel uses one word, so one comment automation answers them all).`,
    '- "label": like "FREE GUIDE · MANUAL STEPS + AI PROMPT". "title": the cover headline (max 60 characters). "subtitle": one line (max 90). "intro": 2-3 sentences on what this solves. "needs": what to have ready before starting.',
    '- "note": one line saying menus can differ slightly by app version and what to do then. "endTitle"/"endText": a short friendly ending inviting them to follow the creator for more (no links).',
    '- No customer names, phone numbers or private data. No real brand logos needed.',
    options.directorNotes ? `The creator's notes (follow them):\n${options.directorNotes}` : '',
    `THE TALK (the reel's words${options.english ? '' : ', Malayalam/Manglish/English'}):\n${options.talk || '(not available: use the title and the PDF)'}`,
    options.source ? `THE CREATOR'S PDF (its text):\n${options.source.slice(0, 30000)}` : '',
  ].filter(Boolean).join('\n');
}

/** Trimmed and capped; a too-long text ends on a whole word with "…", never mid-word ("the cli"). */
const str = (v: unknown, max: number) => {
  const text = typeof v === 'string' ? v.trim() : ''; if (text.length <= max) return text;
  const cut = text.slice(0, max - 1); const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:–—-]+$/, '')}…`;
};
const strs = (v: unknown, n: number, max: number) => (Array.isArray(v) ? v.map((x) => str(x, max)).filter(Boolean).slice(0, n) : []);
/** Commands are copied as typed: never shortened with "…" (a long one is dropped instead). */
const cmds = (v: unknown, n: number) => (Array.isArray(v) ? v.map((x) => (typeof x === 'string' ? x.trim() : '')).filter((x) => x && x.length <= 400).slice(0, n) : []);

/** The AI's answer → a guide the template can lay out (bad parts dropped, lengths capped). */
export function cleanGuide(raw: any, fallbackTitle: string): ReelGuide {
  const steps: GuideStep[] = (Array.isArray(raw?.steps) ? raw.steps : []).slice(0, 8).map((s: any) => {
    const rows = strs(s?.screen?.rows, 6, 40);
    const hi = Number.isInteger(s?.screen?.highlight) && s.screen.highlight >= 0 && s.screen.highlight < rows.length ? s.screen.highlight : -1;
    return { title: str(s?.title, 80).replace(/^step\s*\d+[a-z]?\s*[:.\-–]\s*/i, ''), text: str(s?.text, 3000), path: strs(s?.path, 8, 30), commands: cmds(s?.commands, 8), tips: strs(s?.tips, 5, 300),
      screen: { app: str(s?.screen?.app, 30), header: str(s?.screen?.header, 32), rows, highlight: hi, callout: str(s?.screen?.callout, 24) } };
  }).filter((s: GuideStep) => s.title && s.text);
  const sections: GuideSection[] = (Array.isArray(raw?.sections) ? raw.sections : []).slice(0, 5).map((s: any) => {
    const kind = ['list', 'checklist', 'table', 'qa'].includes(s?.kind) ? s.kind : 'list';
    const headers = strs(s?.table?.headers, 4, 40);
    const rows = (Array.isArray(s?.table?.rows) ? s.table.rows : []).slice(0, 14).map((r: unknown) => strs(r, headers.length || 4, 260)).filter((r: string[]) => r.length);
    return { heading: str(s?.heading, 70), intro: str(s?.intro, 400), kind, items: strs(s?.items, 14, 400), table: { headers, rows } } as GuideSection;
  }).filter((s: GuideSection) => s.heading && (s.kind === 'table' ? s.table.headers.length && s.table.rows.length : s.items.length));
  const keyword = (str(raw?.keyword, 16).toUpperCase().replace(/[^A-Z0-9]/g, '') || 'PDF');
  return {
    keyword, label: str(raw?.label, 48) || 'FREE GUIDE', title: str(raw?.title, 80) || fallbackTitle, subtitle: str(raw?.subtitle, 120), coverLine: str(raw?.coverLine, 90),
    stat: { value: str(raw?.stat?.value, 8), text: str(raw?.stat?.text, 110) }, intro: str(raw?.intro, 600), needs: strs(raw?.needs, 6, 260), steps,
    prompt: { title: str(raw?.prompt?.title, 80), text: str(raw?.prompt?.text, 6000) },
    aiWay: { title: str(raw?.aiWay?.title, 70), tool: str(raw?.aiWay?.tool, 40), intro: str(raw?.aiWay?.intro, 500), setup: strs(raw?.aiWay?.setup, 12, 320), commands: cmds(raw?.aiWay?.commands, 6), check: strs(raw?.aiWay?.check, 5, 260) }, sections, note: str(raw?.note, 240),
    endTitle: str(raw?.endTitle, 70), endText: str(raw?.endText, 240),
  };
}

// ---------- "Carousel pop" layout: phone-sized 4:5 pages, one idea per page, a bold colour per page ----------

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const STEP_COLOURS = ['#ffe14d', '#ffb3d1', '#ffb36b', '#9ff0c2', '#8fd3ff', '#c9b8ff'];
const SECTION_COLOURS = ['#ffe14d', '#9ff0c2', '#ffb3d1', '#ffb36b', '#8fd3ff'];
const SECTION_CHIP: Record<GuideSection['kind'], string> = { table: 'EXAMPLES', qa: 'YOUR DOUBTS', checklist: 'CHECKLIST', list: 'GOOD TO KNOW' };

/** The cover headline with its first "number + word" (e.g. "10 questions") on a white sticker. */
export function coverTitle(title: string) {
  const m = /\d[\d,.%]*\s+[^\s,.:;!?]+/u.exec(title);
  return m ? `${esc(title.slice(0, m.index))}<u>${esc(m[0])}</u>${esc(title.slice(m.index + m[0].length))}` : esc(title);
}

/** A drawn phone screen for a step: header, rows, the row to tap marked with a ring and a sticker. */
export function phoneSketch(screen: GuideScreen) {
  if (!screen.rows.length && !screen.header) return '';
  return `<div class="side once"><div class="phone"><div class="scr">
    <div class="sb"><span>9:41</span><i></i><span>▮▮▮</span></div>
    <div class="hd"><span>‹</span><b>${esc(screen.header || screen.app)}</b></div>
    ${screen.rows.map((row, i) => `<div class="row${i === screen.highlight ? ' hit' : ''}"><span>${esc(row)}</span>${i === screen.highlight ? `<em class="mk"><i></i></em>${screen.callout ? `<em class="stk">${esc(screen.callout)}</em>` : ''}` : ''}</div>`).join('')}
    ${screen.app ? `<div class="ap">${esc(screen.app)}</div>` : ''}</div></div></div>`;
}

/** "@name" from what the owner typed: "name", "@name" or an instagram.com link; "" when it is not a handle. */
export function instagramHandle(text?: string) {
  const name = (text ?? '').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(name) ? `@${name}` : '';
}

const foot = (author: string) => `<div class="foot"><span>${esc(author)}</span><span class="pn"></span></div>`;
/** Exact commands to type or paste, each in its own black box (one flow block each, so a long step can continue on the next page). */
const commandBoxes = (commands?: string[]) => (commands ?? []).map((c) => `<div class="cmd"><span>TYPE / PASTE</span><code>${esc(c)}</code></div>`).join('');
const hasAiWay = (guide: ReelGuide) => Boolean(guide.aiWay && (guide.aiWay.setup?.length || guide.aiWay.intro));
const paras = (text: string) => text.split(/\n+/).map((t) => t.trim()).filter(Boolean).map((t) => `<p>${esc(t)}</p>`).join('');

function sectionPage(section: GuideSection, colour: string, author: string) {
  const items = section.kind === 'table'
    ? section.table.rows.map((r) => `<div class="card"><b>${esc(r[0] ?? '')}</b>${section.table.headers.slice(1).map((h, i) => {
      const cell = r[i + 1] ?? ''; if (!cell) return '';
      return /^\/\S+$/.test(cell) ? `<p><span class="k">${esc(h)}</span><span class="tag">${esc(cell)}</span></p>` : `<p><span class="k">${esc(h)}</span>${esc(cell)}</p>`;
    }).join('')}</div>`).join('')
    : section.kind === 'qa'
      ? section.items.map((item) => { const [q, ...a] = item.split(/\s+[—–-]\s+/); return `<div class="card"><b class="q">${esc(q)}</b>${a.length ? `<p>${esc(a.join(' — '))}</p>` : ''}</div>`; }).join('')
      : section.items.map((item) => `<div class="${section.kind === 'checklist' ? 'chk' : 'li'}"><i></i><span>${esc(item)}</span></div>`).join('');
  return `<div class="page" style="--bg:${colour}"><div class="in"><span class="chip">${SECTION_CHIP[section.kind]}</span><h2 class="h">${esc(section.heading)}</h2>
    <div class="flow" style="font-size:14.5px">${section.intro ? `<p class="lead">${esc(section.intro)}</p>` : ''}${items}</div>${foot(author)}</div></div>`;
}

/** Fits every page after the fonts load: text shrinks a little, and what still does not fit moves to a "continued" page. */
const FIT_SCRIPT = `(function(){
var MIN=0.8;function over(f){return f.scrollHeight>f.clientHeight+1}
function fit(page){var f=page.querySelector('.flow');if(!f)return;var base=+f.dataset.base||parseFloat(getComputedStyle(f).fontSize);f.dataset.base=base;
for(var s=1;s>=MIN-1e-6;s-=0.04){f.style.fontSize=(base*s)+'px';if(!over(f))return}
if(page.dataset.split==='no'||f.children.length<2)return;f.style.fontSize=(base*0.9)+'px';
var c=page.cloneNode(true);c.classList.add('cont');c.querySelectorAll('.once').forEach(function(e){e.remove()});
var cf=c.querySelector('.flow');cf.innerHTML='';var chip=c.querySelector('.chip');if(chip&&!/CONTINUED$/.test(chip.textContent))chip.textContent+=' · CONTINUED';
while(over(f)&&f.children.length>1)cf.insertBefore(f.lastElementChild,cf.firstChild);
while(f.children.length>1&&f.lastElementChild.classList.contains('lbl'))cf.insertBefore(f.lastElementChild,cf.firstChild);page.after(c);fit(c)}
function go(){document.querySelectorAll('.page').forEach(fit);var all=document.querySelectorAll('.page');
all.forEach(function(p,i){var n=p.querySelector('.pn');if(n)n.textContent=String(i+1).padStart(2,'0')+' / '+String(all.length).padStart(2,'0')});document.documentElement.dataset.fitted='1'}
(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(go)})();`;

const IG_GLYPH = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r="1.1" fill="#fff" stroke="none"/></svg>';
const WA_GLYPH = '<svg viewBox="0 0 24 24" fill="#fff"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.4-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.53.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.91-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.42.25-.7.25-1.29.18-1.41-.07-.13-.27-.2-.57-.35M12.05 21.79h0a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88a9.83 9.83 0 0 1 9.88 9.89c0 5.45-4.44 9.88-9.89 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45h0c6.55 0 11.89-5.34 11.89-11.89a11.82 11.82 0 0 0-3.48-8.42"/></svg>';
/** The message a reader sends from the PDF: they fill it in, and we have their number (owner, 2027-01-02). */
const WHATSAPP_TEXT = 'Hi Jithu, I read your PDF.\nClinic name: \nPlace: \nI want more patients for: ';
/** "+91 95678 04584" → the wa.me link with the message ready; "" when there is no number. */
export function whatsappLink(number?: string) {
  const digits = (number ?? '').replace(/\D/g, '');
  return /^\d{11,15}$/.test(digits) ? `https://wa.me/${digits}?text=${encodeURIComponent(WHATSAPP_TEXT)}` : '';
}
/** The last page with the WhatsApp button, as the owner approved it on 2027-01-02 (Jithu's PDFs). */
export function whatsappEndPage(link: string, handle: string, note = '') {
  return `<div class="page end wa-end" data-split="no" style="--bg:#111"><style>${WHATSAPP_CSS}</style><div class="in"><span class="chip">FREE CLINIC CHECK</span>
    <div class="flow" style="font-size:${note ? 46 : 60}px"><h2>Want me to check your clinic for free?</h2><p>Send me your clinic name on WhatsApp. I will look at your Google page and Instagram and tell you 2 things to fix.</p></div>
    <a class="wa" href="${esc(link)}">${WA_GLYPH}<span><b>Chat on WhatsApp</b><small>Tap here. The message is ready.</small></span></a>
    <div class="stamp follow"><b class="av">${IG_GLYPH}</b><small><span class="fw">Follow on Instagram</span><strong>${esc(handle)}</strong>for more free guides like this</small></div>
    ${note ? `<p class="note">${esc(note)}</p>` : ''}<div class="foot"><span></span><span class="pn"></span></div></div></div>`;
}
const WHATSAPP_CSS = `.end.wa-end .flow p{font-size:.38em}
.wa{flex:none;display:flex;align-items:center;gap:16px;background:#25d366;color:#062b14;text-decoration:none;border:3px solid #fff;border-radius:24px;padding:18px 22px;margin-top:10px}
.wa b{display:block;font:800 30px/1.1 G;letter-spacing:-.03em}.wa small{display:block;font:700 15px/1.3 G;margin-top:5px}
.wa svg{flex:none;width:58px;height:58px;background:#128c4a;border-radius:18px;padding:11px}
.wa-end .stamp.follow{box-shadow:none;border-width:0;padding:10px 16px;border-radius:18px;margin-top:14px}
.wa-end .follow .av{width:44px;height:44px;border-radius:13px}.wa-end .follow .av svg{width:24px;height:24px}
.wa-end .follow strong{font-size:18px}.wa-end .follow .fw{font-size:11px}.wa-end .note{margin-top:12px}`;

/** The approved "carousel pop" design as a printable HTML document (540x675 px pages, 4:5, read on phones). */
export function guideHtml(guide: ReelGuide, options: { author: string; fontsDir: string; instagram?: string; whatsapp?: string }) {
  const handle = instagramHandle(options.instagram) || options.author;
  const f = (name: string) => `url("file://${options.fontsDir}/${name}")`;
  const author = options.author;
  const n = guide.steps.length;
  const inside = [...guide.steps.map((s, i) => `<div class="idx"><b>${i + 1}</b><span>${esc(s.title)}</span></div>`),
    ...(hasAiWay(guide) ? [`<div class="idx"><b>AI</b><span>${esc(guide.aiWay.title || 'The easy way with AI')}</span></div>`] : []),
    ...(guide.prompt.text ? [`<div class="idx"><b>✦</b><span>${esc(guide.prompt.title || 'The prompt')}</span></div>`] : []),
    ...guide.sections.map((s) => `<div class="idx"><b>+</b><span>${esc(s.heading)}</span></div>`)].join('');
  const cover = `<div class="page cover" data-split="no" style="--bg:#25d366"><div class="in">
    <span class="chip">${esc(guide.label)}</span>
    <div class="flow" style="font-size:54px"><h1>${coverTitle(guide.title)}</h1>${guide.subtitle ? `<p class="sub">${esc(guide.subtitle)}</p>` : ''}${guide.coverLine ? `<p class="cl">${esc(guide.coverLine)}</p>` : ''}</div>
    ${guide.stat.value ? `<div class="stamp"><b${guide.stat.value.length > 5 ? ' class="long"' : ''}>${esc(guide.stat.value)}</b><small>${esc(guide.stat.text)}</small></div>` : ''}
    <div class="foot"><span>${esc(author)}</span><span>Swipe →</span></div></div></div>`;
  const before = `<div class="page" style="--bg:#8fd3ff"><div class="in"><span class="chip">BEFORE YOU START</span><h2 class="h once">${esc(guide.subtitle || guide.title)}</h2>
    <div class="flow">${guide.intro ? `<p class="lead">${esc(guide.intro)}</p>` : ''}
      ${guide.needs.length ? `<div class="lbl">YOU NEED</div>${guide.needs.map((x) => `<div class="chk"><i></i><span>${esc(x)}</span></div>`).join('')}` : ''}
      ${inside ? `<div class="lbl">INSIDE THIS GUIDE</div>${inside}` : ''}</div>${foot(author)}</div></div>`;
  const steps = guide.steps.map((s, i) => {
    const phone = phoneSketch(s.screen);
    return `<div class="page step${phone ? ' has-side' : ''}" style="--bg:${STEP_COLOURS[i % STEP_COLOURS.length]}"><div class="in"><span class="chip">STEP ${i + 1} OF ${n}</span>
    <div class="cols"><div class="main"><div class="huge once">${i + 1}</div><h2 class="h">${esc(s.title)}</h2>
      <div class="flow">${s.path.length ? `<div class="path">${s.path.map((p) => `<span class="tag">${esc(p)}</span>`).join('<i>→</i>')}</div>` : ''}${paras(s.text)}${commandBoxes(s.commands)}
        ${s.tips.map((t) => `<div class="tip">${esc(t)}</div>`).join('')}</div></div>${phone}</div>${foot(author)}</div></div>`;
  }).join('');
  const lines = guide.prompt.text.split('\n').map((l) => `<div class="ln">${l.trim() ? esc(l) : '&nbsp;'}</div>`).join('');
  const prompt = guide.prompt.text ? `<div class="page prompt" style="--bg:#c9b8ff"><div class="in"><span class="chip">${esc(guide.prompt.title || 'COPY THIS PROMPT')}</span><h2 class="h once">Copy it. Paste it. Done.</h2>
    <div class="box"><div class="bar"><span>THE PROMPT</span><span>tap · hold · copy</span></div><div class="flow">${lines}</div></div>${foot(author)}</div></div>` : '';
  const ai = guide.aiWay;
  const aiWay = hasAiWay(guide) ? `<div class="page aiway" style="--bg:#9ff0c2"><div class="in"><span class="chip">THE EASY WAY · WITH AI</span><h2 class="h once">${esc(ai.title || `Let ${ai.tool || 'AI'} do it for you`)}</h2>
    <div class="flow">${ai.intro ? `<p class="lead">${esc(ai.intro)}</p>` : ''}
      ${ai.setup?.length ? `<div class="lbl">GET IT READY (ONCE)</div>${ai.setup.map((x, i) => `<div class="li num"><b>${i + 1}</b><span>${esc(x.replace(/^\d+[.)]\s*/, ''))}</span></div>`).join('')}` : ''}
      ${commandBoxes(ai.commands)}
      ${guide.prompt.text ? `<div class="lbl">THEN</div><div class="li num"><b>→</b><span>Copy the ready prompt that follows, paste it in, and do what it asks.</span></div>` : ''}
      ${ai.check?.length ? `<div class="lbl">CHECK IT WORKED</div>${ai.check.map((x) => `<div class="chk"><i></i><span>${esc(x)}</span></div>`).join('')}` : ''}</div>${foot(author)}</div></div>` : '';
  const sections = guide.sections.map((s, i) => sectionPage(s, SECTION_COLOURS[i % SECTION_COLOURS.length], author)).join('');
  const wa = whatsappLink(options.whatsapp);
  const end = wa ? whatsappEndPage(wa, handle, guide.note) : `<div class="page end" data-split="no" style="--bg:#111"><div class="in"><span class="chip">THAT'S IT</span>
    <div class="flow" style="font-size:44px"><h2>${esc(guide.endTitle || `Made by ${author}`)}</h2>${guide.endText ? `<p>${esc(guide.endText)}</p>` : ''}</div>
    <div class="stamp follow"><b class="av"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r="1.1" fill="#fff" stroke="none"/></svg></b><small><span class="fw">Follow on Instagram</span><strong>${esc(handle)}</strong>for more free guides, prompts and templates like this one</small></div>
    ${guide.note ? `<p class="note">${esc(guide.note)}</p>` : ''}<div class="foot"><span></span><span class="pn"></span></div></div></div>`;

  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(guide.title)}</title><style>
@font-face{font-family:G;src:${f('PlusJakartaSans-VF.ttf')};font-weight:200 900}
@font-face{font-family:ML;src:${f('AnekMalayalam-VF.ttf')};font-weight:100 900}
@page{size:540px 675px;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{color:#111;font-family:G,ML,sans-serif;background:#2b2b2b}
.page{width:540px;height:675px;position:relative;overflow:hidden;background:var(--bg);break-after:page}
.page:last-child{break-after:auto}
.in{padding:38px 34px 30px;height:100%;display:flex;flex-direction:column}
.chip{align-self:flex-start;font:800 13px G;letter-spacing:.02em;background:#111;color:#fff;padding:8px 14px;border-radius:99px;flex:none;max-width:100%}
.flow{flex:1;min-height:0;overflow:hidden;font-size:15px}
.foot{flex:none;margin-top:14px;display:flex;justify-content:space-between;font:800 13px G}
.tag{display:inline-block;background:#111;color:var(--bg);font:800 .82em/1.25 G;padding:.28em .6em;border-radius:7px}
.h{font:800 30px/1 G;letter-spacing:-.04em;word-spacing:.08em;margin:14px 0 12px;flex:none}
.lead{font:600 1em/1.5 G;margin-bottom:.9em}
.lbl{font:800 .8em G;letter-spacing:.08em;margin:1.1em 0 .55em}
.chk,.li{display:flex;gap:.7em;align-items:flex-start;font:700 1em/1.4 G;background:#fff;border:2.5px solid #111;border-radius:14px;padding:.6em .8em;margin-bottom:.5em;box-shadow:3px 3px 0 #111}
.chk i{flex:none;width:1.05em;height:1.05em;border:2.5px solid #111;border-radius:5px;margin-top:.15em}
.li i{flex:none;width:.6em;height:.6em;background:#111;border-radius:50%;margin-top:.42em}
.idx{display:flex;gap:.7em;align-items:center;font:700 1em/1.3 G;padding:.45em 0;border-bottom:2px solid rgba(0,0,0,.18)}
.idx b{flex:none;width:1.75em;height:1.75em;border-radius:50%;background:#111;color:var(--bg);display:grid;place-items:center;font:800 .82em G}
/* cover */
.cover h1{font:800 1em/.93 G;letter-spacing:-.05em;word-spacing:.1em;margin-top:.4em}
.cover h1 u{text-decoration:none;background:#fff;padding:0 .14em;border-radius:12px;box-shadow:4px 4px 0 #111;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.cover .sub{font:700 .33em/1.35 G;margin-top:.9em;letter-spacing:0}
.cover .cl{font:700 .4em/1.4 ML;margin-top:.6em}
.stamp{flex:none;margin-top:16px;display:flex;align-items:center;gap:16px;background:#fff;color:#111;border:3px solid #111;border-radius:24px;padding:14px 20px;box-shadow:6px 6px 0 #111}
.stamp b{font:800 58px/1 G;letter-spacing:-.06em;flex:none}.stamp b.long{font-size:40px}
.stamp small{font:700 14px/1.35 G}
/* steps */
.cols{flex:1;min-height:0;display:flex;gap:18px}
.main{flex:1;min-width:0;display:flex;flex-direction:column}
.huge{font:800 128px/.8 G;letter-spacing:-.08em;-webkit-text-stroke:3px #111;color:transparent;margin-top:14px;flex:none}
.step .h{margin-top:12px}
.step .flow p{font:600 1em/1.45 G}.step .flow p+p{margin-top:.5em}
.path{display:flex;flex-wrap:wrap;gap:.35em .3em;align-items:center;margin-bottom:.8em}.path i{font-style:normal;font-weight:800}
.tip{margin-top:.7em;font:600 .88em/1.4 G;background:rgba(255,255,255,.55);border-left:4px solid #111;border-radius:0 10px 10px 0;padding:.5em .7em}
.side{flex:none;width:172px;display:flex;align-items:center}
.phone{width:172px;background:#111;border-radius:28px;padding:7px;box-shadow:6px 6px 0 rgba(0,0,0,.85)}
.scr{background:#fff;border-radius:22px;min-height:320px;padding:8px 8px 12px;position:relative}
.sb{display:flex;justify-content:space-between;align-items:center;font:700 8px G;padding:2px 6px 6px}.sb i{width:46px;height:12px;border-radius:8px;background:#111}
.hd{display:flex;gap:8px;align-items:center;font:800 12px G;padding:4px 4px 8px;border-bottom:1.5px solid #eee;margin-bottom:6px}.hd b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row{position:relative;font:600 10.5px G;padding:9px 6px;border-bottom:1px solid #f0f0f0}
.row span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:18px}
.row.hit{background:#fff4b8;border-radius:8px;font-weight:800}
.mk{position:absolute;right:6px;top:50%;width:20px;height:20px;margin-top:-10px;border-radius:50%;background:#ff4d8d;box-shadow:0 0 0 2.5px #fff,0 0 0 5px #ff4d8d}
.stk{position:absolute;right:-14px;top:calc(100% + 4px);transform:rotate(6deg);background:#ff4d8d;color:#fff;font:800 11px G;font-style:normal;padding:4px 9px;border-radius:9px;border:2.5px solid #111;white-space:nowrap;z-index:2}
.ap{position:absolute;left:0;right:0;bottom:8px;text-align:center;font:800 8px G;letter-spacing:.12em;color:#999;text-transform:uppercase}
.cont .huge{display:none}
/* commands + the easy way */
.cmd{margin-top:.6em;background:#111;color:#fff;border-radius:12px;padding:.5em .75em .6em;box-shadow:3px 3px 0 rgba(0,0,0,.35)}
.cmd span{display:block;font:800 .62em G;letter-spacing:.12em;color:var(--bg);margin-bottom:.25em}
.cmd code{display:block;font:500 .86em/1.45 'DejaVu Sans Mono','Liberation Mono',monospace;white-space:pre-wrap;word-break:break-all}
.li.num{align-items:center}.li.num b{flex:none;min-width:1.7em;height:1.7em;border-radius:50%;background:#111;color:var(--bg);display:grid;place-items:center;font:800 .8em G}
/* prompt */
.box{flex:1;min-height:0;display:flex;flex-direction:column;background:#fff;border:3px solid #111;border-radius:24px;box-shadow:6px 6px 0 #111;overflow:hidden;margin-top:4px}
.cont .box{margin-top:14px}
.bar{flex:none;background:#111;color:var(--bg);font:800 13px G;padding:10px 16px;display:flex;justify-content:space-between}
.box .flow{padding:12px 16px;font-size:12.6px}
.ln{font:500 1em/1.58 'DejaVu Sans Mono','Liberation Mono',monospace;white-space:pre-wrap;word-break:break-word}
/* sections */
.card{background:#fff;border:2.5px solid #111;border-radius:16px;padding:.7em .9em;margin-bottom:.55em;box-shadow:3px 3px 0 #111}
.card b{display:block;font:800 1.02em/1.3 G}.card p{font:600 .9em/1.42 G;margin-top:.3em}
.card .k{font:800 .74em G;letter-spacing:.06em;text-transform:uppercase;color:#777;margin-right:.5em}
.card .tag{color:#ffe14d}
/* end */
.end{color:#fff}.end .chip{background:#fff;color:#111}
.end h2{font:800 1em/1 G;letter-spacing:-.045em;word-spacing:.1em;margin-top:.7em}
.end .flow p{font:600 .38em/1.45 G;margin-top:.7em;color:#d4d4d4}
.end .stamp{box-shadow:6px 6px 0 #ff4d8d}
.end .av{width:66px;height:66px;border-radius:20px;background:linear-gradient(45deg,#feda75,#fa7e1e 30%,#d62976 60%,#962fbf 85%,#4f5bd5);display:grid;place-items:center}
.end .fw{display:block;font:800 13px G;letter-spacing:.06em;text-transform:uppercase;color:#d62976}
.end .stamp strong{display:block;font:800 26px/1.1 G;letter-spacing:-.02em;margin:2px 0 4px}
.note{flex:none;margin-top:16px;font:600 11.5px/1.45 G;color:#9a9a9a}
</style></head><body>
${cover}${before}${steps}${aiWay}${prompt}${sections}${end}
<script>${FIT_SCRIPT}</script>
</body></html>`;
}

// ---------- Making it ----------

const WEB_NOTE = '\n\nIf you can search the web, first check the current official help pages for the exact menu names and steps of the apps involved (e.g. WhatsApp Business export chat and quick replies on Android and iPhone), then write the guide.';

export const guideDir = (workDir: string) => path.join(workDir, 'guide');
export const guidePdf = (workDir: string) => path.join(guideDir(workDir), 'guide.pdf');
const FONTS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'remotion', 'captions', 'public', 'fonts');

function run(bin: string, args: string[], timeoutMs: number) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(bin, args, { stdio: ['ignore', 'ignore', 'pipe'] }); let err = '';
    const timer = setTimeout(() => child.kill('SIGTERM'), timeoutMs);
    child.stderr.on('data', (c) => { err += String(c); }); child.on('error', reject);
    child.on('close', (code) => { clearTimeout(timer); code === 0 ? resolve() : reject(new Error(`${path.basename(bin)} exited with ${code}: ${err.slice(-400)}`)); });
  });
}

/** The guide (content.json) → guide.html + guide.pdf in <workDir>/guide. */
export async function printReelGuide(guide: ReelGuide, options: { workDir: string; author: string; chromeBin: string; fontsDir?: string; instagram?: string; whatsapp?: string }) {
  const dir = guideDir(options.workDir); await fs.mkdir(dir, { recursive: true });
  const html = path.join(dir, 'guide.html'); const pdf = guidePdf(options.workDir); const part = `${pdf}.part.pdf`;
  await fs.writeFile(html, guideHtml(guide, { author: options.author, fontsDir: options.fontsDir ?? FONTS_DIR, instagram: options.instagram, whatsapp: options.whatsapp }));
  await fs.rm(part, { force: true });
  // DevTools print, not `--print-to-pdf` (hangs since Chrome 158). Waits for FIT_SCRIPT's split-and-number pass.
  await printHtmlToPdf(options.chromeBin, html, part, { readyWhen: "document.documentElement.dataset.fitted === '1'", readyTimeoutMs: 15_000, timeoutMs: 120_000 });
  const stat = await fs.stat(part).catch(() => null); if (!stat || stat.size < 2000) throw new Error('Chrome did not write the PDF.');
  await fs.rename(part, pdf);
  return pdf;
}

/** Writes the guide with AI, lays it out and prints it; saves guide/content.json and guide/guide.json (the reel's freebie). */
/**
 * Does the reel promise a freebie for a comment ("Full checklist വേണമെങ്കിൽ "Reel" എന്ന് comment ചെയ്യൂ", "comment PDF and
 * I'll send it")? A comment ask with a promise word nearby. Plain engagement asks ("comment your number", "tag a
 * friend") are not. Used to make the PDF on its own for the owner's and Jithu's reels.
 */
export function promisesFreebie(text: string) {
  // One spelling of Malayalam: no ZWJ/ZWNJ, chillu ൻ as ന്, no doubled virama ("കമൻ്റ്" → "കമന്റ്"; Part 2 got no PDF, 2026-12-07).
  const t = text.normalize('NFC').replace(/[‌‍]/g, '').replace(/ൻ/g, 'ന്').replace(/്+/g, '്').replace(/\s+/g, ' ');
  const ask = /comment|കമന്റ്|കമെന്റ്/gi; const promise = /pdf|guide|checklist|check list|plan|template|steps|list|topics|ideas|prompt|free|send|dm|inbox|വേണമെങ്കിൽ|വേണോ|തരാം|അയച്ചു|അയക്കാം|അയച്ച് തരാം/i;
  for (const m of t.matchAll(ask)) if (promise.test(t.slice(Math.max(0, m.index! - 90), m.index! + 90))) return true;
  return false;
}

/** source: the text of the creator's own PDF, to lay out in this design instead of writing one from the talk. */
export async function makeReelGuide(options: { textConfig: TextModelConfig; choice: TextModelChoice; workDir: string; chromeBin: string; talk: string; title: string; author: string; directorNotes?: string; keyword?: string; english?: boolean; instagram?: string; whatsapp?: string; source?: string }) {
  const dir = guideDir(options.workDir); await fs.mkdir(dir, { recursive: true });
  const raw = await generateStructuredText({ choice: options.choice, config: options.textConfig, workDir: dir, prompt: guidePrompt(options) + (options.source ? '' : WEB_NOTE), schema: GUIDE_SCHEMA, outputName: 'guide-ai', web: !options.source });
  const guide = cleanGuide(raw, options.title);
  const known = (options.keyword ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16); guide.keyword = known || FREEBIE_KEYWORD; // the one comment word (server/freebie.ts), or the word an older reel really asked for
  if (!guide.steps.length && !guide.prompt.text && !guide.sections.length) throw new Error('The AI wrote no steps for the guide.');
  await fs.writeFile(path.join(dir, 'content.json'), JSON.stringify(guide, null, 2));
  const pdf = await printReelGuide(guide, options);
  const meta: Freebie = { keyword: guide.keyword, title: guide.title.slice(0, 40), file: pdf, about: guide.subtitle.slice(0, 200) };
  await fs.writeFile(path.join(dir, 'guide.json'), JSON.stringify(meta, null, 2));
  return { guide, pdf, freebie: meta };
}

/** The reel's own PDF (if it has one), as a freebie the motion planner and the PDF scroll use. */
export async function reelGuideFreebie(workDir: string): Promise<Freebie | null> {
  const meta = await fs.readFile(path.join(guideDir(workDir), 'guide.json'), 'utf8').then((t) => JSON.parse(t) as Freebie, () => null);
  if (!meta?.keyword || !(await fs.stat(guidePdf(workDir)).catch(() => null))) return null;
  return { ...meta, file: guidePdf(workDir) };
}

/** A file name to share it under: "The-10-questions-your-customers-always-ask.pdf". */
export const guideFileName = (title: string) => `${title.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 70) || 'guide'}.pdf`;
