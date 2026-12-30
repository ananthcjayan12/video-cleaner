// The clinic list Customers would get (GET /api/mentor/growth-profiles), read from the config folder without a server and
// without writing anything: for the migration preview. node --import tsx scripts/growth-profiles.ts [config folder]
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { accountPaused, growthProfile, type AccountPauses } from '../server/growth-profile.js';
import { loadWorkspaces } from '../server/workspaces.js';

const dir = process.argv[2] ?? path.join(os.homedir(), '.video-cleaner');
const read = async (file: string) => { const stat = await fs.stat(file).catch(() => null); return { at: stat?.mtimeMs ?? 0, value: stat ? JSON.parse(await fs.readFile(file, 'utf8')) as unknown : undefined }; };
const { workspaces } = await loadWorkspaces(path.join(dir, 'workspaces.json'));
const base = (await fs.stat(path.join(dir, 'workspaces.json'))).mtimeMs; const autopost = (await read(path.join(dir, 'stick-studio', 'autopost.json')).catch(() => ({ value: undefined }))).value as { paused?: AccountPauses } | undefined;
const skipped: string[] = [];
const profiles = await Promise.all(workspaces.map(async (workspace) => {
  try { const [clinic, studio] = await Promise.all(['clinic.json', 'stick-studio.json'].map((name) => read(path.join(dir, 'brands', workspace.id, name))));
    return growthProfile({ workspace, clinic: clinic!.value, studio: studio!.value, paused: accountPaused(autopost, workspace.id), changedAt: new Date(Math.max(base, clinic!.at, studio!.at)) });
  } catch { skipped.push(workspace.id); return null; }
}));
console.log(JSON.stringify({ complete: !skipped.length, skipped, profiles: profiles.filter(Boolean) }));
