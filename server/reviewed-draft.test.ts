import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewedDraft} from './reviewed-draft.js';
test('Exact reviewed lines, scoped presenter and legacy path',()=>{
 const id='roots-co-dentistry',d={title:'Demo',lines:['ഇത് എന്ത്?','ഒരു ചോദ്യം','നന്ദി'],presenter:'bastin'},h=d.lines[0];
 assert.deepEqual(reviewedDraft(id,d,h,false)?.script.lines,d.lines);
 assert.equal(reviewedDraft('other',undefined,undefined,false),undefined);
 assert.throws(()=>reviewedDraft('other',d,h,false));
 assert.throws(()=>reviewedDraft(id,d,'wrong',false));
 assert.throws(()=>reviewedDraft(id,{...d,presenter:'both'},h,false));
 assert.equal(reviewedDraft(id,{...d,presenter:'both'},h,true)?.presenter,'both');
});
