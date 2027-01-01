/* Earth interior cross-section from PREM (Dziewonski & Anderson 1981), bundled in assets/data/earth/prem.json.
   Panel over the globe: a to-scale cut-away of the shells (left) and the P-wave, S-wave and density profiles against
   depth (right). Moving over the profile reads the model values at that depth (linear between tabulated points; at a
   discontinuity the value just below is shown). 1-D reference model: the same at every latitude and longitude. */
(function(){
'use strict';
const NS='http://www.w3.org/2000/svg';
let dataP=null,panel=null;
const load=()=>dataP||(dataP=fetch('assets/data/earth/prem.json',{signal:AbortSignal.timeout(20000)}).then(r=>{if(!r.ok)throw Error('prem '+r.status);return r.json();}).catch(e=>{dataP=null;throw e;}));
const el=(tag,attrs,parent,text)=>{const n=document.createElementNS(NS,tag);for(const k in attrs)n.setAttribute(k,attrs[k]);if(text!=null)n.textContent=text;if(parent)parent.appendChild(n);return n;};
// Value at depth d: the last tabulated segment containing d (so a discontinuity reports the deeper side).
function at(rows,d){
 for(let i=rows.length-1;i>0;i--){const a=rows[i-1],b=rows[i];if(d>=a[0]&&d<=b[0]&&b[0]>a[0]){const t=(d-a[0])/(b[0]-a[0]);return [d,a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2]),a[3]+t*(b[3]-a[3])];}}
 return rows[rows.length-1];
}
const SHELLS=[['Crust',0,24.4,'#b9895a'],['Upper mantle',24.4,670,'#e0793f'],['Lower mantle',670,2891,'#c9552c'],['Outer core (liquid)',2891,5149.5,'#f0b43c'],['Inner core (solid)',5149.5,6371,'#fbe28a']];
function build(j){
 const p=document.createElement('section');p.className='prem-panel';p.setAttribute('aria-label','Earth interior cross-section (PREM)');
 const head=document.createElement('header');const h=document.createElement('strong');h.textContent='Earth interior · PREM';head.appendChild(h);
 const x=document.createElement('button');x.type='button';x.textContent='×';x.setAttribute('aria-label','Close interior section');x.onclick=()=>window.EarthLayerControl?.set('prem',false);head.appendChild(x);p.appendChild(head);
 const W=460,H=300,svg=el('svg',{viewBox:`0 0 ${W} ${H}`,width:W,height:H,role:'img'},p);
 // Cut-away: half disc, radius to scale (6371 km -> 130 px).
 const cx=10,cy=150,R=130;
 for(const [name,top,,col] of SHELLS){const r=R*(6371-top)/6371;el('path',{d:`M${cx} ${cy-r} A${r} ${r} 0 0 1 ${cx} ${cy+r} Z`,fill:col,stroke:'#1a1a1a','stroke-width':.5},svg);}
 const lab=[['Upper mantle',R*(6371-300)/6371],['Lower mantle',R*(6371-1800)/6371],['Outer core',R*(6371-4000)/6371],['Inner core',R*(6371-5800)/6371]];
 lab.forEach(([t,r],i)=>el('text',{x:cx+4,y:cy-r+11+(i===0?0:2),'font-size':9,fill:'#111'},svg,t));
 // Profiles: depth 0..6371 down, value axis 0..14.
 const X0=165,X1=450,Y0=30,Y1=285,sx=v=>X0+(X1-X0)*v/14,sy=d=>Y0+(Y1-Y0)*d/6371;
 el('rect',{x:X0,y:Y0,width:X1-X0,height:Y1-Y0,fill:'#0c1420',stroke:'#4a5a70'},svg);
 for(const d of [0,1000,2000,3000,4000,5000,6000]){el('line',{x1:X0,x2:X1,y1:sy(d),y2:sy(d),stroke:'#223044'},svg);el('text',{x:X0-3,y:sy(d)+3,'font-size':8,fill:'#9fb0c8','text-anchor':'end'},svg,d);}
 for(const v of [0,2,4,6,8,10,12,14])el('text',{x:sx(v),y:Y1+10,'font-size':8,fill:'#9fb0c8','text-anchor':'middle'},svg,v);
 el('text',{x:X0-3,y:Y0-6,'font-size':8,fill:'#9fb0c8','text-anchor':'end'},svg,'km');el('text',{x:X1,y:Y0-6,'font-size':8,fill:'#9fb0c8','text-anchor':'end'},svg,'depth ↓');
 for(const [name,dep] of Object.entries(j.boundaries))if(dep>100){el('line',{x1:X0,x2:X1,y1:sy(dep),y2:sy(dep),stroke:'#8899aa','stroke-dasharray':'3 3'},svg);el('text',{x:X1-3,y:sy(dep)-3,'font-size':8,fill:'#c8d4e4','text-anchor':'end'},svg,name+' '+dep+' km');}
 const line=(i,col)=>el('polyline',{points:j.rows.map(r=>sx(r[i]).toFixed(1)+','+sy(r[0]).toFixed(1)).join(' '),fill:'none',stroke:col,'stroke-width':1.8},svg);
 line(1,'#5fb4ff');line(2,'#ff7a6e');line(3,'#ffd24f');
 [['Vp km/s','#5fb4ff'],['Vs km/s','#ff7a6e'],['density g/cm³','#ffd24f']].forEach(([t,c],i)=>el('text',{x:X0+i*90,y:12,'font-size':9,fill:c},svg,t));
 const cursor=el('line',{x1:X0,x2:X1,y1:Y0,y2:Y0,stroke:'#fff','stroke-width':.8,visibility:'hidden'},svg);
 const read=document.createElement('p');read.className='prem-read';read.textContent='Move over the profile to read values at a depth.';p.appendChild(read);
 svg.addEventListener('pointermove',e=>{const b=svg.getBoundingClientRect(),y=(e.clientY-b.top)*H/b.height;if(y<Y0||y>Y1)return;const d=(y-Y0)/(Y1-Y0)*6371,v=at(j.rows,d);
  cursor.setAttribute('y1',y);cursor.setAttribute('y2',y);cursor.setAttribute('visibility','visible');
  const shell=SHELLS.find(s=>d>=s[1]&&d<s[2])||SHELLS[4];
  read.textContent=`${Math.round(d)} km (${shell[0]}): Vp ${v[1].toFixed(2)} km/s · Vs ${v[2].toFixed(2)} km/s${v[2]===0?' (no shear waves: liquid)':''} · density ${v[3].toFixed(2)} g/cm³ · PREM model value`;});
 const src=document.createElement('p');src.className='prem-src';src.textContent='Source: PREM, Dziewonski & Anderson (1981), isotropic, ocean layer replaced by crust. 1-D reference model: the same everywhere, not a local measurement.';p.appendChild(src);
 return p;
}
async function sync(want){
 const stat=m=>window.EarthStatus?.set('prem-status',m);
 if(!want){panel?.remove();panel=null;stat('');return;}
 if(panel)return;
 try{const j=await load();if(panel||!window.EarthLayerControl?.isOn('prem'))return;panel=build(j);document.body.appendChild(panel);
  stat('Earth interior: PREM 1-D reference model (Dziewonski & Anderson 1981), '+j.rows.length+' tabulated depths · Moho 24.4 km, core-mantle boundary 2891 km, inner core 5149.5 km · model');}
 catch(e){window.EarthStatus?.fail('prem-status','Earth interior section','prem.json (PREM)',e);}
}
window.EarthPrem={sync,at:async d=>at((await load()).rows,d),shown:()=>!!panel};
})();
