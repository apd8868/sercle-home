// Cases from the 2026-12-30 antimeridian survey (terrarium pixels vs NOAA NCEI DEM Global Mosaic). argv: earth-query.js earth-locale.js
const fs=require('fs');const Q=fs.readFileSync(process.argv[2],'utf8');const L=fs.readFileSync(process.argv[3],'utf8');
const i=Q.indexOf('function tileSuspect(');const f=new Function(Q.slice(i,Q.indexOf('\n}\n',i)+3)+';return tileSuspect;')();
const c=[['Kiribati 1N 180 E side z9',{lon:-179.9995,reference:-5787,local:{elevation:-1939}},true],['Fiji -17.5 180 z9',{lon:180,reference:-2533,local:{elevation:-1341}},true],
['Fiji -17.5 179.5 z12 zero',{lon:179.5,reference:-2533,local:{elevation:0}},true],['Kiribati -179.5 z12',{lon:-179.5,reference:-5005,local:{elevation:-1999}},true],
['Kiribati -179.0 agrees',{lon:-179,reference:-5283,local:{elevation:-5288}},false],['Taveuni land',{lon:-179.9995,reference:623,local:{elevation:612}},false],
['Chukotka land',{lon:179.9995,reference:41,local:{elevation:44}},false],['Ross Sea agrees',{lon:-179.9995,reference:-452,local:{elevation:-470}},false],
['Mariana normal',{lon:142.2,reference:-10900,local:{elevation:-10850}},false],['zero tile far from 180, deep ref',{lon:-150,reference:-4000,local:{elevation:0}},true],
['zero tile, coastal ref -10',{lon:-150,reference:-10,local:{elevation:0}},false],['no reference',{lon:180,reference:undefined,local:{elevation:-1341}},false],['no tiles',{lon:180,reference:-2533,local:null},false]];
let bad=0;for(const [n,s,e] of c){const g=f(s);if(g!==e){bad++;console.log('BAD',n,g);}}
const ks=L.slice(L.indexOf("const keys='")+12);const nk=ks.slice(0,ks.indexOf("'")).split(' ').length;
const langs=['en','zh-CN','zh-TW','es','fr','ja','ko'];const {values}=new Function(L.slice(L.indexOf('const keys='),L.indexOf('const select='))+';return {values};')();
for(const g of langs)if(values[g].length!==nk){bad++;console.log('BAD locale length',g,values[g].length,nk);}
console.log('cases',c.length,'keys',nk,'bad',bad);process.exit(bad?1:0);
