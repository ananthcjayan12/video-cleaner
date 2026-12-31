export function reviewedDraft(account:string, raw:unknown, hook:string|undefined, film:boolean){
 if(raw===undefined)return;
 const d=raw as {lines?:unknown, presenter?:unknown,title?:unknown,voice?:unknown};
 if(account!=='roots-co-dentistry'||!d||typeof d.title!=='string'||!d.title.trim()||d.title.length>140||
 !Array.isArray(d.lines)||d.lines.length<3||d.lines.length>28||d.lines.some(l=>typeof l!=='string'||!l.trim()||l.length>350||/[\r\n]/.test(l))||
 !hook||d.lines[0]!==hook||!/[ഀ-ൿ]/u.test(hook)||!/[ഀ-ൿ]/u.test(d.lines.slice(1).join(''))||
 (d.presenter!=='bastin'&&!(film&&(d.presenter==='alda'||d.presenter==='both'))))
 throw Error('Check the reviewed script, opening and presenter in Customers.');
 return {presenter:d.presenter,voice:typeof d.voice==='string'?d.voice.slice(0,200):'',script:{title:d.title,lines:d.lines as string[]}};
}
