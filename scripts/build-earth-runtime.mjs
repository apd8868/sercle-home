// Build pinned original Earth engine, without the legacy eval-based widget library.
import {mkdir,cp,rm,readFile,writeFile} from 'node:fs/promises';
import {build} from 'esbuild';
const dst='assets/vendor';
await rm(dst+'/cesium',{recursive:true,force:true});
await rm(dst+'/maplibre',{recursive:true,force:true});
for (const dir of ['cesium','maplibre']) await mkdir(dst+'/'+dir,{recursive:true});
const root='node_modules/cesium/Build/Cesium';
for(const dir of ['Assets','ThirdParty','Widgets','Workers']) await cp(root+'/'+dir,dst+'/cesium/'+dir,{recursive:true});
await build({stdin:{contents:"import * as C from '@cesium/engine'; window.Cesium=C;",resolveDir:process.cwd()},bundle:true,minify:true,format:'iife',outfile:dst+'/cesium/Cesium.js',define:{CESIUM_BASE_URL:'"/assets/vendor/cesium/"'},legalComments:'eof'});
await cp('node_modules/cesium/LICENSE.md',dst+'/cesium/LICENSE.md');
const map='node_modules/maplibre-gl';
for(const f of ['maplibre-gl.mjs','maplibre-gl-shared.mjs','maplibre-gl-worker.mjs','maplibre-gl.css'])await cp(map+'/dist/'+f,dst+'/maplibre/'+f);
await cp(map+'/LICENSE.txt',dst+'/maplibre/LICENSE.txt');
const version=JSON.parse(await readFile('node_modules/@cesium/engine/package.json','utf8')).version;
if(version!=='26.0.0')throw Error('Original Earth engine version mismatch: '+version);
console.log('Earth runtime built: Cesium 1.142.0 / engine '+version+' and MapLibre GL 6.23.0');
