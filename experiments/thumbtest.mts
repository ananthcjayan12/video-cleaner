import { renderThumbnail } from '/home/ananthu/video-cleaner/server/auto-reel.ts';
import { extractCandidateFrames } from '/home/ananthu/video-cleaner/server/reel-package.ts';
const dir = '/home/ananthu/video-cleaner-media/thumb-test';
const video = '/home/ananthu/VideoCleaner/projects/f234110e-01b9-4220-9ef6-8fb2f083ca0e/auto/video.mp4';
await extractCandidateFrames('ffmpeg', video, 40, dir);
await renderThumbnail({ framePath: dir + '/frame-1.jpg', lines: ['പല്ല് തേക്കുമ്പോൾ', 'ഈ 3 MISTAKES', 'ചെയ്യല്ലേ'], label: 'SAVE THIS · FREE TIP', badges: [{ icon: '🦷', label: '3 TIPS' }, { icon: '⚠️', label: 'AVOID' }], outputPath: dir + '/thumb.jpg', workDir: dir });
console.log('ok');
