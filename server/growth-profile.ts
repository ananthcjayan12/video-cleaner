import { createHash } from 'node:crypto';

/**
 * What the Customers dashboard may know about a clinic for its growth plans (owner's handoff, 2026-12-30): a short list
 * of fields, built one by one. Logins, passwords, phone numbers, emails and costs never go through here, so nothing has
 * to be stripped later (GET /api/mentor/growth-profiles, mentor token only).
 *
 * Every field that PractiReel does not hold is null, never a guess: a clinic in Kerala is not assumed to speak
 * Malayalam, and an Instagram handle is not proof that Instagram is connected.
 */
export type GrowthProfile = {
  id: string; name: string; doctor: string | null; clinic: string | null; niche: string | null;
  /** The handle typed in PractiReel. Whether PostPilot can really read or post to it is checked there. */
  instagram: string | null;
  /** Languages somebody chose for the scripts. Empty = nobody chose; `writesIn` is then only the writer's default. */
  languages: Array<'ml' | 'en'>; writesIn: 'ml' | 'en';
  serviceArea: string | null; about: string | null;
  /** PractiReel has no field for these yet; they are asked for in Customers when an action needs them. */
  audience: null; services: null; goals: null; consent: null;
  cadence: { reelsPerMonth: number | null };
  recording: { aiFace: boolean; stickReels: boolean };
  lifecycle: 'active' | 'paused'; createdAt: string | null;
  /** Newest change of the files it was read from, and a digest of the fields above (same digest = nothing to do). */
  changedAt: string; revision: string;
};

const text = (value: unknown, max: number) => { const clean = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''; return clean || null; };
const record = (value: unknown) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {}) as Record<string, unknown>;

export function growthProfile(input: { workspace: unknown; clinic?: unknown; studio?: unknown; paused?: boolean; changedAt: Date | string }): GrowthProfile {
  const w = record(input.workspace); const c = record(input.clinic); const s = record(input.studio);
  const chosen = s.scriptLanguage === 'english' ? 'en' as const : s.scriptLanguage === 'malayalam' ? 'ml' as const : null;
  const limit = Number(w.reelsPerMonth);
  const fields = {
    id: String(w.id ?? ''), name: text(w.name, 120) ?? String(w.id ?? ''), doctor: text(c.doctorName, 120), clinic: text(c.clinicName, 120), niche: text(w.niche, 40),
    instagram: text(w.instagram, 60)?.replace(/^@/, '').toLowerCase() ?? null,
    languages: chosen ? [chosen] : [], writesIn: chosen ?? 'ml' as const,
    serviceArea: text(c.place, 120), about: text(c.about, 400),
    audience: null, services: null, goals: null, consent: null,
    cadence: { reelsPerMonth: Number.isFinite(limit) && limit > 0 ? limit : null },
    recording: { aiFace: Boolean(s.faceLook && s.cloneVoiceId), stickReels: w.stickReels === true },
    lifecycle: input.paused ? 'paused' as const : 'active' as const, createdAt: text(w.createdAt, 40),
  };
  return { ...fields, changedAt: new Date(input.changedAt).toISOString(), revision: createHash('sha256').update(JSON.stringify(fields)).digest('hex').slice(0, 16) };
}

/** The reason in the switch file: one clinic can be paused while the others keep posting (Customers → Operations). */
export type AccountPauses = Record<string, { at: string; reason?: string }>;
export const accountPaused = (autopost: { paused?: AccountPauses } | undefined, account: string) => Boolean(autopost?.paused?.[account]);
export function setAccountPause(pauses: AccountPauses | undefined, account: string, on: boolean, reason?: string, now = new Date()): AccountPauses {
  const next = { ...(pauses ?? {}) };
  if (!on) delete next[account];
  else next[account] = next[account] ?? { at: now.toISOString(), ...(text(reason, 160) ? { reason: text(reason, 160)! } : {}) };
  return next;
}
