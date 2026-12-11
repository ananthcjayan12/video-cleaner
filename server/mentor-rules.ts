/**
 * Script rules the account's owner approved in the Reels Mentor app (mentor.srshti.co.in, owner 2026-12-11): the mentor
 * reads the account's Instagram insights every day and proposes rules ("line 1 states the owner's loss or a ₹ number");
 * approved ones are written to brands/<id>/mentor-rules.json, and every script writer for that account follows them
 * (talk-to-camera/stick scripts and duo dialogues), not only scripts written from the content plan.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { brandDir } from './brand-theme.js';

export const mentorRulesFile = (workspaceId: string) => path.join(brandDir(workspaceId), 'mentor-rules.json');

export async function loadMentorRules(workspaceId: string): Promise<string[]> {
  try {
    const data = JSON.parse(await fs.readFile(mentorRulesFile(workspaceId), 'utf8')) as { rules?: unknown };
    return cleanRules(data.rules);
  } catch { return []; }
}

export function cleanRules(rules: unknown): string[] {
  return (Array.isArray(rules) ? rules : []).map((rule) => String(rule ?? '').replace(/\s+/g, ' ').trim().slice(0, 300)).filter(Boolean).slice(0, 10);
}

/** The prompt block; rules the brief already carries (scripts from the content plan) are not repeated. */
export function mentorRulesBlock(rules: string[] | undefined, alreadyIn = ''): string {
  const fresh = (rules ?? []).filter((rule) => !alreadyIn.includes(rule));
  if (!fresh.length) return '';
  return `WHAT THIS ACCOUNT'S INSTAGRAM RESULTS PROVED (rules the owner approved from the reel insights; follow them, and where they clash with the general method above, these win):\n- ${fresh.join('\n- ')}`;
}
