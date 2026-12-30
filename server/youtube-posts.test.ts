import { test } from 'node:test';
import assert from 'node:assert/strict';
import { youtubeDescription, youtubePostView, youtubePrivacyValue, youtubeTitle, postView, type YouTubePost, type InstagramPost } from './postpilot.js';
import { createWorkspace, updateWorkspace, type WorkspaceFile } from './workspaces.js';
import { metricNumber, socialDashboard, youtubeDailyViews } from './social-dashboard.js';
import type { Project } from './project-store.js';

const base: YouTubePost = { channelId: 'UCclinic1234567890', channelTitle: 'Smile Craft', status: 'uploading', title: 'Crowns', privacy: 'public', updatedAt: '2026-12-10T00:00:00Z' };

test('YouTube titles and descriptions: no < or >, at most 100 / 5000 characters, hashtags below the caption', () => {
  assert.equal(youtubeTitle('  ', 'Ranking <Dental> Crowns'), 'Ranking Dental Crowns');
  assert.equal(youtubeTitle('x'.repeat(150), 'r').length, 100);
  assert.equal(youtubeDescription('Which crown fits?', ['crowns', '#dentist']), 'Which crown fits?\n\n#crowns #dentist');
  assert.equal(youtubePrivacyValue('unlisted'), 'unlisted');
  assert.equal(youtubePrivacyValue('anything'), 'public');
});

test('a Short waiting for the YouTube daily limit stays scheduled and says so; a published one keeps its video id', () => {
  const waiting = youtubePostView({ id: 'p1', status: 'scheduled', scheduledFor: '2026-12-11T08:05:00Z', lastError: 'YouTube daily upload limit reached; it will post after the limit resets.' }, base);
  assert.equal(waiting.status, 'scheduled');
  assert.equal(waiting.waitingForQuota, true);
  const done = youtubePostView({ id: 'p1', status: 'published', results: { youtube: { ok: true, id: 'vid123', url: 'https://www.youtube.com/shorts/vid123' } } }, waiting);
  assert.equal(done.status, 'published');
  assert.equal(done.videoId, 'vid123');
  assert.equal(done.waitingForQuota, undefined);
  const failed = youtubePostView({ id: 'p1', status: 'failed', results: { youtube: { ok: false, error: 'uploadLimitExceeded' } } }, base);
  assert.equal(failed.error, 'uploadLimitExceeded');
});

test('an Instagram post keeps the reel id Instagram gave it (for its numbers)', () => {
  const post: InstagramPost = { account: 'clinic', status: 'publishing', updatedAt: '' };
  assert.equal(postView({ id: 'p', status: 'published', results: { instagram: { ok: true, id: '1789' } } }, post).mediaId, '1789');
});

test('accounts keep their YouTube channel; an unknown channel id is refused and null unlinks', () => {
  const data: WorkspaceFile = { workspaces: [], members: [] };
  const pooja = createWorkspace(data, { name: 'Pooja' });
  updateWorkspace(data, pooja.id, { youtube: { channelId: 'UCclinic1234567890', title: 'Smile Craft' } });
  assert.deepEqual(pooja.youtube, { channelId: 'UCclinic1234567890', title: 'Smile Craft' });
  assert.throws(() => updateWorkspace(data, pooja.id, { youtube: { channelId: 'x', title: 'y' } }), /Unknown YouTube channel/);
  updateWorkspace(data, pooja.id, { youtube: null });
  assert.equal(pooja.youtube, undefined);
});

test('the Posts tab joins each reel with its Instagram and YouTube numbers, and views per day', () => {
  assert.equal(metricNumber({ value: 5 }), 5);
  assert.deepEqual([...youtubeDailyViews([{ day: '2026-12-08', subscribers: 1, views: 100 }, { day: '2026-12-10', subscribers: 1, views: 180 }, { day: '2026-12-09', subscribers: 1, views: 130 }])], [['2026-12-09', 30], ['2026-12-10', 50]]);
  const project = { id: 'r1', name: 'Crowns', createdAt: '', updatedAt: '',
    instagramPost: { account: 'clinic', status: 'published', mediaId: 'ig1', updatedAt: '2026-12-08T10:00:00Z' },
    youtubePost: { ...base, status: 'published', videoId: 'vid123' } } as unknown as Project;
  const draft = { id: 'r2', name: 'Draft only', createdAt: '', updatedAt: '', instagramPost: { account: 'clinic', status: 'draft', updatedAt: '' } } as unknown as Project;
  const out = socialDashboard({
    workspace: { instagram: 'clinic', youtube: { channelId: 'UCclinic1234567890', title: 'Smile Craft' } }, projects: [project, draft], covers: new Map([['r1', '/cover.jpg']]),
    instagramStats: { account: { id: '1' }, days: [{ day: '2026-12-10', followers: 1284, metrics: { views: { value: 900 } } }, { day: '2026-12-03', followers: 1238, metrics: { views: 700 } }],
      media: [{ id: 'ig1', postedAt: '2026-12-08T10:01:00Z', likeCount: 3, commentsCount: 1, metrics: { views: 8400, likes: 412, reach: { value: 5610 }, shares: 37, saved: 0 } }] },
    youtubeStats: { channel: { id: 'UCclinic1234567890', title: 'Smile Craft', subscribers: 312, subscribersWeekAgo: 303, fetchedAt: null }, days: [], videos: { vid123: { views: 2100, likes: 63, comments: 9, fetchedAt: '' } } },
    quota: null,
  });
  assert.equal(out.reels.length, 1);
  const ig = out.reels[0].instagram;
  assert.deepEqual([ig?.reach, ig?.shares, ig?.saves], [5610, 37, 0]);
  assert.equal(out.reels[0].youtube?.reach, undefined);
  assert.deepEqual([out.reels[0].instagram?.views, out.reels[0].instagram?.likes, out.reels[0].instagram?.comments, out.reels[0].instagram?.postedAt], [8400, 412, 1, '2026-12-08T10:01:00Z']);
  assert.deepEqual([out.reels[0].youtube?.views, out.reels[0].youtube?.likes], [2100, 63]);
  assert.deepEqual([out.instagram?.followers, out.instagram?.followersWeekAgo, out.youtube?.subscribers, out.youtube?.subscribersWeekAgo], [1284, 1238, 312, 303]);
  assert.deepEqual(out.days, [{ day: '2026-12-03', instagram: 700, youtube: null }, { day: '2026-12-10', instagram: 900, youtube: null }]);
});
