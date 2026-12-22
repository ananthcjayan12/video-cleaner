/** Claude usage limits, pure (the phone app loads this through mentor-autopilot.ts: no Node modules here). */
/** The script writer's account hit its usage limit ("You've hit your 5-hour limit · resets 9:10pm (UTC)"). */
export const isUsageLimit = (message: string) => /hit your .{0,40}limit|usage limit|rate.?limit|resets \d{1,2}(:\d{2})?\s*[ap]m/i.test(message);
/** When to try again after a usage limit: a minute after the reset it names (UTC), else in 15 minutes. */
export function retryTime(message: string, now = Date.now()) {
  const match = /resets\s+(\d{1,2})(?::(\d{2}))?\s*([ap]m)\s*\(UTC\)/i.exec(message);
  if (!match) return now + 15 * 60_000;
  const hour = (Number(match[1]) % 12) + (match[3]!.toLowerCase() === 'pm' ? 12 : 0);
  const at = new Date(now); at.setUTCHours(hour, Number(match[2] ?? 0) + 1, 0, 0);
  if (at.getTime() <= now) at.setUTCDate(at.getUTCDate() + 1);
  return Math.min(at.getTime(), now + 6 * 3600_000);
}
