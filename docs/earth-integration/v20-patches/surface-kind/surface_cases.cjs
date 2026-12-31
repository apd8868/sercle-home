// Land/sea cases for apply_surface_kind.py (PANORAE-QA-003 item 2). node surface_cases.cjs <earth-query.js>
const fs=require('fs');const Q=fs.readFileSync(process.argv[2],'utf8');
const lines=Q.split('\n');const a=lines.findIndex(l=>l.includes('const inShape=')),b=lines.findIndex(l=>l.startsWith('  const knownLand='));const SK=lines.slice(a,b+1).join('\n');
const inland=f=>!!f&&f.ref==='shape'&&f.km===0&&(f.cls==='lake'||(f.cls==='sea'&&/^Caspian/.test(f.en||'')));
const K=st=>new Function('state','inland','const ref=state.reference;'+SK+';return surfaceKind;')(st,inland);
const sh=(cls,en)=>({cls,en,ref:'shape',km:0}),near=cls=>({cls,ref:'shape',km:3});
const D40={code:40,measured:false},D0={code:0,measured:false},D11={code:11,measured:true};
const cases=[
['Death Valley (Badwater -86 m), tiles fail, GEBCO TID 40, inside land outline',{local:null,reference:-86,depthSource:D40,feature:sh('land','Great Basin')},'land'],
['Death Valley, tiles fail, TID 40, inside canyon outline',{local:null,reference:-86,depthSource:D40,feature:sh('canyon','Death Valley')},'land'],
['Death Valley, tiles fail, TID 40, no outline -> unknown',{local:null,reference:-86,depthSource:D40,feature:near('range')},null],
['Death Valley, tiles+GEBCO+NE fail -> unknown',{local:null,reference:-86,depthSource:null,feature:null},null],
['Qattara (-60 m), tiles fail, TID 40, inside land outline',{local:null,reference:-60,depthSource:D40,feature:sh('land','Western Desert')},'land'],
['Death Valley, tiles answer below-sea-land',{local:{kind:'below-sea-land'},reference:-86,depthSource:D40},'land'],
['coast land +3 m, tiles fail, TID 0',{local:null,reference:3,depthSource:D0,feature:sh('sea','North Sea')},'land'],
['coast, tiles fail, TID 40, ref +2, inside sea outline -> conflict unknown',{local:null,reference:2,depthSource:D40,feature:sh('sea','North Sea')},null],
['coast land, tiles+GEBCO fail, ref +5, inside land outline',{local:null,reference:5,depthSource:null,feature:sh('land','x')},'land'],
['coast, tiles fail, measured TID 11, ref +2',{local:null,reference:2,depthSource:D11,feature:null},'sea'],
['open ocean, tiles fail, TID 40, inside ocean outline',{local:null,reference:-4000,depthSource:D40,feature:sh('ocean','Pacific Ocean')},'sea'],
['open ocean, tiles fail, measured TID 11',{local:null,reference:-4000,depthSource:D11,feature:null},'sea'],
['open ocean, tiles+GEBCO fail, inside undersea outline',{local:null,reference:-5000,depthSource:null,feature:sh('undersea','Mariana Trench')},'sea'],
['open ocean, tiles+GEBCO+NE fail -> unknown',{local:null,reference:-4000,depthSource:null,feature:null},null],
['Lake Superior, tiles land',{local:{kind:'land'},reference:183,feature:sh('lake','Lake Superior')},'water'],
['Lake Superior, tiles fail',{local:null,reference:183,depthSource:D0,feature:sh('lake','Lake Superior')},'water'],
['Caspian, tiles fail',{local:null,reference:-28,depthSource:D40,feature:sh('sea','Caspian Sea')},'water'],
['tiles ocean',{local:{kind:'ocean'},reference:12},'sea']];
let bad=0;for(const [n,st,e] of cases){const g=K(st);if(g!==e)bad++;console.log(g===e?'ok ':'BAD',n,'->',g);}
const dl=lines.find(l=>l.startsWith("  if(ds&&ds.code!==0"));const R=st=>{const rows=[];new Function('state','row','dl','t','inland','fmt','const ref=state.reference;'+SK+';const ds=state.depthSource;'+dl)(st,(d,a)=>rows.push(a),null,k=>k,inland,String);return rows.length;};
const r1=R({local:{kind:'below-sea-land'},reference:-86,depthSource:{code:40,measured:false,name:'predicted'}}),r2=R({local:{kind:'ocean'},reference:-4000,depthSource:{code:40,measured:false,name:'predicted'}});
if(r1!==0||r2!==1)bad++;
console.log('depth-source row: Death Valley (tiles below-sea-land, TID 40) rows',r1,'; open sea TID 40 rows',r2);
console.log('cases',cases.length,'bad',bad);process.exitCode=bad?1:0;
