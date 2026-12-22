/** A clinic's end screen from its details and logo (owner, 2026-12-22, "Set up PractiReel"): a still page shot by Chrome,
 *  saved as the ending by makeEndCard (brand-outro.ts). Only facts from clinic.json; an empty field is left out. */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { ClinicInfo } from './brand-setup.js';
import type { ClinicDoctor } from './clinic-doctors.js';
import { screenshotHtml } from './chrome-pdf.js';

const escape = (value: string) => value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
export type EndCardColours = { ground: string; ink: string; soft: string; accent: string };
export const DARK_CARD: EndCardColours = { ground: '#1C231F', ink: '#F7F3EC', soft: '#CFC8BA', accent: '#A9B89C' };

export function endCardHtml(options: { clinic: ClinicInfo; doctors?: ClinicDoctor[]; logo?: string; colours?: EndCardColours }) {
  const { clinic, colours: c = DARK_CARD } = options;
  const people = options.doctors?.length ? options.doctors.map((d) => ({ name: d.nameStrip?.name || d.name, role: d.nameStrip?.role }))
    : clinic.nameStrip?.name ? [{ name: clinic.nameStrip.name, role: clinic.nameStrip.role }] : clinic.doctorName ? [{ name: clinic.doctorName, role: undefined }] : [];
  const contact = [clinic.address || clinic.place, clinic.hours, clinic.instagram].filter((line): line is string => Boolean(line));
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&display=block"><style>
*{box-sizing:border-box;margin:0}html,body{width:1080px;height:1920px;overflow:hidden}
body{background:${c.ground};color:${c.ink};font:500 36px/1.5 "Plus Jakarta Sans","Noto Sans",sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:84px;padding:260px 96px 380px;text-align:center}
img{max-width:700px;max-height:300px}h1{font-size:84px;line-height:1.1;font-weight:800;text-wrap:balance}
.d{display:flex;flex-direction:column;gap:34px}.d b{display:block;font-size:44px;font-weight:700;line-height:1.3}.d span{font-size:32px;color:${c.soft}}
.t{font-size:74px;font-weight:800;letter-spacing:.01em;line-height:1.1;white-space:nowrap}.k{font-size:36px;color:${c.accent};font-weight:700;margin-bottom:10px}
.c{color:${c.soft};font-size:34px;line-height:1.55;max-width:820px;text-wrap:balance}.c p+p{margin-top:16px}</style></head><body>
${options.logo ? `<img src="file://${encodeURI(options.logo)}">` : `<h1>${escape(clinic.clinicName ?? '')}</h1>`}
${people.length ? `<div class="d">${people.map((p) => `<div><b>${escape(p.name)}</b>${p.role ? `<span>${escape(p.role)}</span>` : ''}</div>`).join('')}</div>` : ''}
${clinic.phone ? `<div><div class="k">Book your visit</div><div class="t">${escape(clinic.phone)}</div></div>` : ''}
${contact.length ? `<div class="c">${contact.map((line) => `<p>${escape(line)}</p>`).join('')}</div>` : ''}
</body></html>`;
}
export async function drawEndCard(options: Parameters<typeof endCardHtml>[0] & { chromeBin: string; output: string }) {
  await fs.mkdir(path.dirname(options.output), { recursive: true });
  const page = options.output.replace(/\.png$/, '.html'); await fs.writeFile(page, endCardHtml(options));
  try { await screenshotHtml(options.chromeBin, page, options.output, { width: 1080, height: 1920, settleMs: 900, timeoutMs: 60_000 }); } finally { await fs.rm(page, { force: true }); }
}
