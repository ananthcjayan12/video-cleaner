import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {compare,inspectExport,overlayTimeline,stylePhrases,notes,fingerprint,renderKey} from './creative-director.js';
import {readBrief} from './creative-brief.js';

const director={version:1,revision:3,template:'demo',review:true};
const b=readBrief({version:1,director,tests:'opening',controls:{opening:'question',ending:'send',firstVisual:'desk',captionStyle:'plain',seconds:20}})!;
const trace={beats:overlayTimeline([{id:'a',start:2,end:3}],4,[]),captions:true,captionStyle:'plain',corrections:[]};
test('Director accepts versioned instructions and leaves legacy reels alone',()=>{
  assert.match(notes(b),/desk/); assert.equal(notes(),'');
  assert.throws(()=>readBrief({version:1,director:{...director,review:false}}));
  assert.equal(stylePhrases([{start:0,end:1,words:[{text:'hello',key:true,at:0}]}],'plain')[0].words[0].key,false);
});
test('Missing observations cannot win, mismatched CTA detected',()=>{
  assert.ok(compare(b,trace,[],20).testMissed);
  assert.equal(compare(b,trace,['Which one?','Save this.'],20).checks.find(x=>x.control==='ending')?.status,'miss');
});
test('Inspect real encoded media, bind to exact export and fail closed on corruption',async()=>{
  const dir=mkdtempSync(path.join(os.tmpdir(),'fixture-director-')), file=path.join(dir,'test.mp4');
  try {
    execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','color=c=blue:s=128x224:r=12:d=4','-f','lavfi','-i','anullsrc','-t','4','-threads','1','-c:v','libx264','-c:a','aac',file]);
    writeFileSync(path.join(dir,'edited-words.json'),JSON.stringify({words:[{text:'Which?',start:0,end:1},{text:'Send.',start:2,end:3}]}));
    const a=await inspectExport(file,dir,b,trace);
    assert.equal(a.testMissed,false);assert.equal(a.seconds,4);assert.equal(a.opening.length,2);
    assert.equal(a.checks.find(x=>x.control==='seconds')?.status,'miss');
    assert.ok(renderKey('id',2,a).endsWith(a.hash));
    writeFileSync(file,'bad');assert.notEqual(await fingerprint(file),a.hash);await assert.rejects(inspectExport(file,dir,b,trace));
  }finally{rmSync(dir,{recursive:true,force:true});}
});
