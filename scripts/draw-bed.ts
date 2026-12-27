/** Score a video made outside the app: tsx scripts/draw-bed.ts <score.json> <voice.wav> <bed.wav>. score.json: { seed, duration, music: TimedMusic, recent?, keep? } */
import { promises as fs } from 'node:fs';
import { drawMusicBed, loadMusicLibrary, MUSIC_UNDER_VOICE, scoreReel, voiceLevel } from '../server/music-director.js';
const [file, voice, output] = process.argv.slice(2); const score = JSON.parse(await fs.readFile(file, 'utf8'));
const bed = scoreReel({ ...score, library: await loadMusicLibrary() }); if (!bed) throw new Error('No music library');
const level = await voiceLevel('ffmpeg', voice); await drawMusicBed({ ffmpegBin: 'ffmpeg', bed, duration: score.duration, levelDb: level - MUSIC_UNDER_VOICE, output });
await fs.writeFile(output.replace(/\.wav$/, '.json'), JSON.stringify(bed, null, 1)); console.log(`voice ${level} LUFS`, bed.segments.map((s) => `${s.start}-${s.end} ${s.mood}: ${s.track} from ${s.offset}`).join('\n'));
