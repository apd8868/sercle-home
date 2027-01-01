(()=>{
'use strict';
const copy={
 en:['Wind','Center','From','To','Calm','Forecast','Loading…','Unavailable','Last available','Analysis'],
 'zh-CN':['风场','视图中心','来自','吹向','静风','预报','加载中…','暂无数据','上次可用','分析场'],
 'zh-TW':['風場','視圖中心','來自','吹向','靜風','預報','載入中…','暫無資料','上次可用','分析場'],
 es:['Viento','Centro','Desde','Hacia','Calma','Pronóstico','Cargando…','Sin datos','Último dato','Análisis'],
 fr:['Vent','Centre','De','Vers','Calme','Prévision','Chargement…','Indisponible','Dernière valeur','Analyse'],
 ja:['風','画面中央','風上','風下','静穏','予報','読込中…','データなし','前回の値','解析値'],
 ko:['바람','중심','불어오는 방향','향하는 방향','무풍','예보','로딩 중…','데이터 없음','최근 값','분석']
};
const names='北 东北偏北 东北 东北偏东 东 东南偏东 东南 东南偏南 南 西南偏南 西南 西南偏西 西 西北偏西 西北 西北偏北'.split(' ');
function read(p){
 const w=window.EarthWind,K=window.EarthWindCore;
 if(!w||!K||!window.EarthLayerControl?.isOn('wind'))return null;
 const lang=window.EarthLocale?.language()||'en',t=copy[lang]||copy.en;
 const {field,failedLoad}=w.get(),level=w.level(),title=t[0]+' · '+(level===10?'10 m':level+' hPa');
 const sample=field&&(field.level??10)===level?w.sample(p.lat,p.lon):null;
 // Upper-air fields carry the model run (relay field run): the analysis when run equals the valid time, otherwise a
 // forecast of (valid - run) hours. Without run (10 m wind, older relay) the label stays "Forecast".
 const lead=field&&field.run?(Date.parse(field.time)-Date.parse(field.run))/3600000:null;
 const kind=lead===0?t[9]:t[5]+(lead>0?' +'+(Number.isInteger(lead)?lead:lead.toFixed(1))+' h':'');
 const note='GFS '+kind+(field?' · '+field.time.slice(0,16).replace('T',' ')+' UTC':'')+(field&&failedLoad?' · '+t[8]:'');
 const base={level,title,note,center:t[1]};
 if(!sample||!Number.isFinite(sample.u)||!Number.isFinite(sample.v))return {...base,value:t[failedLoad||field?7:6]};
 const {speed,from}=K.speedDirection(sample.u,sample.v),research=window.PanoraeWindMode==='research';
 const label=d=>lang.startsWith('zh')?names[Math.round(d/22.5)%16].replaceAll('东',lang==='zh-TW'?'東':'东'):K.compass(d);
 const dir=speed<.05?t[4]:t[2]+' '+label(from)+' '+Math.round(from)%360+'° · '+t[3]+' '+label(from+180)+' '+'↑↗→↘↓↙←↖'[Math.round((from+180)/45)%8];
 return {...base,speed,value:speed.toFixed(research?2:1)+' m/s · '+(research?(speed*3600/1852).toFixed(1)+' kt':(speed*3.6).toFixed(1)+' km/h'),dir,available:true};
}
window.EarthWindReadout=read;
const root=document.getElementById('globe-view'),card=document.createElement('div');
card.className='wind-card';card.hidden=true;root.append(card);
const part=(tag,text,parent=card)=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e;};
let prev='';
function draw(){
 if(document.hidden)return;
 const view=window.EarthView;
 if(root.hidden||!view?.native||!window.EarthLayerControl?.isOn('wind')||root.querySelector('.earth-query:not([hidden])')){card.hidden=true;return}
 const r=read(view.center());if(!r){card.hidden=true;return}
 card.hidden=false;
 const sig=JSON.stringify(r);if(sig===prev)return;prev=sig;
 card.replaceChildren();part('div',r.center+' · '+r.title);const value=part('strong',r.value);
 if(r.dir)part('div',r.dir);
 const ramp=window.EarthWindRamp?.(r.level);
 if(r.available&&ramp){
  const bar=part('div','');bar.className='wind-ramp';
  for(const [speed,c,width] of ramp){
   const band=part('span',speed+'+',bar);band.style.borderTopColor=c;
   if(r.speed>=speed){value.style.color=c;value.style.borderLeft=Math.round(2*width)+'px solid '+c;value.style.paddingLeft='6px'}
  }
  part('span','m/s',bar).style.borderTopColor='transparent';
 }
 part('small',r.note);
}
setInterval(draw,500);
for(const e of ['earth-layer-change','earth-wind-change','wind-status-change','earth-language-change'])document.addEventListener(e,draw);
})();
