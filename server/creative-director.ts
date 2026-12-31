import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, promises as fs } from 'node:fs';
import { promisify } from 'node:util';
import path from 'node:path';
import { opensAs, endingOf, countedPoints, checkCaption, type CreativeBrief } from './creative-brief.js';
import type { CaptionPhrase } from './captions.js';

const run = promisify(execFile);
export const templates = {
  doctor: 'One idea to camera, keep the explanation uncluttered.',
  myth: 'Name the misconception, then explain the correction with one visual.',
  story: 'Set the scene, show a decision and its consequence. No invented testimony.',
  solution: 'Lead with the problem, then one practical next step.',
  comparison: 'Compare two options on the same criteria. No implied treatment outcomes.',
  demo: 'Show each step while it is being explained.',
  montage: 'Use short consecutive supporting shots matched to speech.',
  voiceover: 'Use relevant B-roll across the narration, keeping required face beats.',
  qa: 'Open with the viewer question. Follow with the answer and a reason.',
  pov: 'Walk through a typical visit from the visitor’s perspective without patient identifiers.'
};
export type Director = { version:1; template:keyof typeof templates; revision:number; review:true };
export function parseDirector(raw:unknown):Director|undefined {
  if(raw===undefined) return;
  const d=raw as Director;
  if(d?.version!==1 || !Number.isSafeInteger(d.revision) || d.revision<1 || !Object.hasOwn(templates,d.template) || d.review!==true) throw new Error('Invalid production specification.');
  return {version:1,template:d.template,revision:d.revision,review:true};
}
export function notes(b?:CreativeBrief) {
  if(!b?.director) return '';
  const c=b.controls;
  return [templates[b.director.template],c.firstVisual && 'First image: '+c.firstVisual,c.brollCues?.length && 'Match these visuals to their spoken lines: '+c.brollCues.join(' / '), c.onScreenHook && 'Opening text: '+c.onScreenHook,c.shotList?.join(' / '),'Keep the account safety, face and source rules.'].filter(Boolean).join('\n');
}
export function stylePhrases(phrases:CaptionPhrase[],style?:string) {
  if(style!=='plain' && style!=='keywords') return phrases;
  return phrases.map(p=>{
    const longest=p.words.reduce((a,b)=>b.text.length>a.length?b.text:a,'');
    return {...p,words:p.words.map(w=>({...w,key:style==='keywords' && (w.key || w.text===longest)}))};
  });
}
type Beat={kind:string;start:number;end:number;mode?:string;transition?:string};
export type Trace={beats:Beat[]; captionStyle?:string; captions:boolean; corrections:string[]};
type Observation={control:string;asked:unknown;got:unknown;source:string;status:'pass'|'miss'|'review'};
const round=(n:number)=>Math.round(n*100)/100;
export function compare(b:CreativeBrief,trace:Trace,lines:string[],seconds:number,caption?:string) {
  const c=b.controls; const checks:Observation[]=[];
  const observe=(control:keyof typeof c,got:unknown,source:string,ok?:boolean)=>{
    if(c[control]===undefined) return;
    checks.push({control,asked:c[control],got:got??null,source,status:got==null?'review':(ok??(got===c[control]))?'pass':'miss'});
  };
  const beats=trace.beats;
  const first=beats[0]; const pictures=beats.filter(x=>x.kind==='broll');
  const cards=pictures.filter(x=>x.mode==='card'||x.mode==='blur').length;
  const share=pictures.length?cards/pictures.length:null;
  const duration=beats.reduce((n,x)=>n+Math.max(0,x.end-x.start),0);
  observe('seconds',seconds,'export',Math.abs(seconds-(c.seconds||0))<=Math.max(2,(c.seconds||0)*.15));
  observe('openingVisual',first && first.start<.1?(first.kind==='talking'?'speaker':'visual'):null,'timeline');
  observe('pictureShare',share==null?null:share<.4?'few':share<.65?'half':'many','timeline');
  observe('captionStyle',trace.captions?trace.captionStyle:null,'caption layer');
  observe('opening',lines.length?opensAs(lines[0]):null,'edited transcript');
  observe('ending',lines.length?endingOf(lines)??'other':null,'edited transcript');
  if(c.structure==='list') observe('structure',lines.length?countedPoints(lines):null,'edited transcript',countedPoints(lines)>=2);
  for(const q of checkCaption(b,caption)) observe(q.control,q.got,'post caption',q.ok);
  for(const [key,asked] of Object.entries(c)){
    if(checks.some(x=>x.control===key)) continue;
    const got=key==='hook'?lines[0]:key==='closing'?lines.at(-1):null;
    checks.push({control:key,asked,got:got??null,source:got?'edited transcript':'visual review',status:got && got===asked?'pass':'review'});
  }
  return {checks, opening:beats.filter(x=>x.start<3).map(x=>({...x,end:Math.min(x.end,3)})),
    pictureSeconds:round(pictures.reduce((n,x)=>n+x.end-x.start,0)),cardFraction:share==null?null:round(share),
    averageShot:beats.length?round(duration/beats.length):null,beats,corrections:trace.corrections,
    testMissed:!!b.tests && !checks.some(x=>x.control===b.tests && x.status==='pass')};
}
export async function fingerprint(file:string) {
  const h=createHash('sha256'); for await (const chunk of createReadStream(file)) h.update(chunk);
  return h.digest('hex');
}
export async function inspectExport(file:string,dir:string,brief:CreativeBrief,trace:Trace,caption?:string,probe='ffprobe',ffmpeg='ffmpeg') {
  const before=await fs.stat(file);
  const {stdout}=await run(probe,['-v','error','-show_entries','format=duration:stream=codec_type','-of','json',file],{timeout:20000});
  const info=JSON.parse(stdout); const seconds=Number(info.format.duration);
  if(!Number.isFinite(seconds)||seconds<=0 || !['video','audio'].every(k=>info.streams.some((s:{codec_type:string})=>s.codec_type===k))) throw new Error('Missing or invalid audio/video');
  // Decode both streams for the opening, never send the client video to another service.
  await run(ffmpeg,['-nostdin','-v','error','-xerror','-threads','2','-i',file,'-t','3','-map','0:v:0','-map','0:a:0','-f','null','-'],{timeout:25000});
  const words=await fs.readFile(path.join(dir,'edited-words.json'),'utf8').then(x=>JSON.parse(x).words as Array<{text:string;start:number;end:number}>).catch(()=>[]);
  const lines:string[]=[]; let line='';
  for(const [i,w] of words.entries()){
    line=(line+' '+w.text).trim();
    if(/[?!.।]$/u.test(line)||!words[i+1]||words[i+1].start-w.end>.65){lines.push(line);line='';}
  }
  const hash=await fingerprint(file); const after=await fs.stat(file);
  if(before.mtimeMs!==after.mtimeMs || before.size!==after.size) throw new Error('Export changed during inspection');
  return {hash,mtime:after.mtimeMs,bytes:after.size,seconds:round(seconds),version:1,spec:brief.director,...compare(brief,trace,lines,round(seconds),caption)};
}
export type Audit=Awaited<ReturnType<typeof inspectExport>>;

export function overlayTimeline(overlays:{id:string;start:number;end:number;transition?:string}[],duration:number,cutaways:string[]) {
  const beats:Beat[]=[]; let cursor=0;
  for(const x of overlays) {
    if(x.start>cursor) beats.push({kind:'talking',start:cursor,end:x.start});
    beats.push({kind:cutaways.includes(x.id)?'cutaway':x.id==='pdf'?'guide':'broll',start:x.start,end:x.end,transition:x.transition});
    cursor=Math.max(cursor,x.end);
  }
  if(cursor<duration) beats.push({kind:'talking',start:cursor,end:duration});
  return beats;
}
export function renderKey(id:string,finished:number,audit?:Audit) {
  return id+':'+finished+(audit?':'+audit.hash:'');
}
