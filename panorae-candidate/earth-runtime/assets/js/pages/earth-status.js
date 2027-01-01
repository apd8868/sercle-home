// Source-failure messages: every data source that fails says which source, why (time-out, HTTP status, network
// or blocked, bad data), when it was checked (UTC) and what is shown instead. Status lines live in .panel-note,
// which the Panorae data-status panel reads; a line is created on first use and hidden when cleared.
(function(){
'use strict';
function reason(e){
 const m=String(e?.message||e||'');
 if(e?.name==='TimeoutError'||e?.name==='AbortError'||/timed? ?out/i.test(m))return 'timed out';
 const h=m.match(/\b([1-5]\d\d)\b/);if(h)return 'HTTP '+h[1];
 if(e instanceof TypeError||/failed to fetch|network/i.test(m))return 'network error or blocked';
 if(e instanceof SyntaxError||/json|parse|unexpected/i.test(m))return 'unreadable response';
 return m?m.slice(0,60):'no answer';
}
const utc=()=>new Date().toISOString().slice(11,16)+' UTC';
function text(label,source,e,instead){return label+' unavailable: '+source+' — '+reason(e)+' (checked '+utc()+')'+(instead?' · '+instead:'');}
function line(cls){
 let n=document.querySelector('.panel-note .'+cls);
 if(!n){const box=document.querySelector('.panel-note');if(!box)return null;n=document.createElement('p');n.className=cls;n.hidden=true;box.append(n);}
 return n;
}
function set(cls,msg){const n=line(cls);if(!n)return;n.textContent=msg||'';n.hidden=!msg;}
window.EarthStatus={reason,text,set,fail:(cls,label,source,e,instead)=>set(cls,text(label,source,e,instead)),clear:cls=>set(cls,'')};
})();
