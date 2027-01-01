'use strict';
// Numeric analysis of user-provided, finite observations only.
const PanoraeAnalysis = (() => {
  function number(value) {
    if (value === undefined || value === null || String(value).trim() === '') return null;
    const n = Number(value); return Number.isFinite(n) ? n : null;
  }
  function quantile(sorted, p) {
    if (!sorted.length) return null;
    const h=(sorted.length-1)*p, i=Math.floor(h);
    return sorted[i]+(sorted[Math.min(i+1,sorted.length-1)]-sorted[i])*(h-i);
  }
  function stats(values) {
    const x=values.filter(Number.isFinite).sort((a,b)=>a-b),n=x.length;
    if(!n)return null;
    let mean=0,m2=0,i=0;
    for(const v of x){i++;const d=v-mean;mean+=d/i;m2+=d*(v-mean)}
    const sd=n>1?Math.sqrt(Math.max(0,m2/(n-1))):null;
    const result={n,min:x[0],max:x[n-1],mean,median:quantile(x,.5),q1:quantile(x,.25),q3:quantile(x,.75),sd};
    for(const k of Object.keys(result))if(!Number.isFinite(result[k]))result[k]=null;
    return result;
  }
  function histogram(values,bins=12) {
    if(!Number.isInteger(bins)||bins<2||bins>50)throw Error('Invalid bins');
    const a=values.filter(Number.isFinite),s=stats(a);if(!s)return [];
    if(s.min===s.max)return [{lo:s.min,hi:s.max,count:a.length}];
    const width=(s.max-s.min)/bins;if(!Number.isFinite(width)||width<=0)throw Error('Unsupported numeric range');
    const b=Array.from({length:bins},(_,i)=>({lo:s.min+width*i,hi:i===bins-1?s.max:s.min+width*(i+1),count:0}));
    for(const v of a)b[Math.max(0,Math.min(bins-1,Math.floor((v-s.min)/width)))].count++;
    return b;
  }
  function regression(values){
    const points=values.filter(p=>p.length===2&&p.every(Number.isFinite));let n=0,mx=0,my=0,xx=0,yy=0,xy=0;
    for(const [x,y] of points){n++;const dx=x-mx,dy=y-my;mx+=dx/n;my+=dy/n;xx+=dx*(x-mx);yy+=dy*(y-my);xy+=dx*(y-my)}
    if(n<3||!(xx>0)||!(yy>0))return null;
    const slope=xy/xx,intercept=my-slope*mx,r=xy/Math.sqrt(xx*yy),r2=Math.min(1,Math.max(0,r*r)); if(![slope,intercept,r2].every(Number.isFinite))return null;
    return {n,slope,intercept,r2};
  }
  function date(value){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(value.trim()))return null;const s=value.trim(),t=Date.parse(s);if(!Number.isFinite(t))return null;const day=s.slice(0,10),d=new Date(day+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===day?t:null}
  function extract(dataset,x,y,kind='number',filter=null) {
    const xi=dataset.headers.indexOf(x),yi=dataset.headers.indexOf(y),fi=filter?.column?dataset.headers.indexOf(filter.column):-1;
    if(yi<0)return {points:[],values:[],excluded:0,filtered:0};
    const points=[],values=[];let excluded=0,filtered=0;
    for(const row of dataset.rows){
      if(fi>=0&&String(row[fi])!==String(filter.value)){filtered++;continue}
      const v=number(row[yi]);if(v===null){excluded++;continue}
      if(xi<0){values.push(v);continue}
      const u=kind==='time'?date(row[xi]):number(row[xi]);if(u===null){excluded++;continue}values.push(v);points.push([u,v])
    }
    return {points,values,excluded,filtered}
  }
  function bounds(s,w,n,e){const a=[s,w,n,e].map(number);if(a.some(v=>v===null))return null;const [south,west,north,east]=a;if(south< -90||north>90||south>=north||Math.abs(west)>180||Math.abs(east)>180||west===east)return null;return {south,west,north,east,antimeridian:west>east}}
  function regionMetrics(b){
    const x=bounds(b.south,b.west,b.north,b.east);if(!x)return null;
    const rad=Math.PI/180,R=6371,span=(x.east-x.west+360)%360 || 360;
    const south=x.south*rad,north=x.north*rad,delta=span*rad;
    return {areaKm2:R*R*Math.abs(Math.sin(north)-Math.sin(south))*delta,perimeterKm:2*R*(north-south)+R*delta*(Math.cos(south)+Math.cos(north)),longitudeSpan:span};
  }
  function groupStats(dataset,variable,group){
    const v=dataset.headers.indexOf(variable),g=dataset.headers.indexOf(group);if(v<0||g<0||v===g)throw Error('Invalid columns');
    const found=new Map();let missing=0;for(const r of dataset.rows){const key=String(r[g]),n=number(r[v]);if(n===null){missing++;continue}if(!found.has(key))found.set(key,[]);found.get(key).push(n)}
    if(found.size>100)throw Error('Too many groups');
    return {groups:[...found.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([group,values])=>({group,...stats(values)})),missing};
  }
  function quality(dataset){
    return dataset.headers.map((h,i)=>{let blank=0,numeric=0,dateCount=0;const distinct=new Set();for(const r of dataset.rows){const value=String(r[i]??'').trim();if(!value){blank++;continue}distinct.add(value);if(number(value)!==null)numeric++;if(date(value)!==null)dateCount++}
    return {column:h,rows:dataset.rows.length,blank,numeric,isoDates:dateCount,distinct:distinct.size};});
  }
  return {number,stats,histogram,regression,extract,date,bounds,regionMetrics,groupStats,quality};
})();
if(typeof module!=='undefined')module.exports=PanoraeAnalysis;
