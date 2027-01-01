/* Project PLATEAU (MLIT Japan) textured 3D city models for Tokyo's 23 wards,
   loaded as 3D Tiles only when the view is close to a ward. These are surveyed
   CityGML building models (LOD2, some LOD3/4), so where they are present they
   replace the schematic OpenStreetMap volumes. Catalogue: PLATEAU data catalog
   API, 2025 releases. Licence: PLATEAU site policy (CC BY 4.0 compatible). */
(function(){
'use strict';
const BASE='https://assets.cms.plateau.reearth.io/assets/';
// [ward code, LOD, [west,south,east,north] degrees, tileset path]
const WARDS=[
 [13101,2,[139.7302,35.669,139.7828,35.7052],'28/07d0a1-b6be-46ef-bd87-4f0683b5ef6e/13101_chiyoda-ku_pref_2025_citygml_1_op_bldg_3dtiles_13101_chiyoda-ku_lod2/tileset.json'],
 [13102,2,[139.7588,35.6463,139.792,35.6964],'09/83a3f6-6605-477c-84dc-a973008b5a27/13102_chuo-ku_pref_2025_citygml_1_op_bldg_3dtiles_13102_chuo-ku_lod2/tileset.json'],
 [13103,3,[139.7088,35.6188,139.7824,35.6825],'c7/ffcc73-1d33-434b-a49a-aa0289160814/13103_minato-ku_pref_2025_citygml_1_op_bldg_3dtiles_13103_minato-ku_lod3/tileset.json'],
 [13104,2,[139.6733,35.6735,139.7444,35.7297],'bd/b65e04-6bec-44ac-9320-da09ce196d06/13104_shinjuku-ku_pref_2025_citygml_1_op_bldg_3dtiles_13104_shinjuku-ku_lod2/tileset.json'],
 [13105,2,[139.7173,35.6996,139.7724,35.7359],'c6/c5c89a-859d-4dce-8e25-04e02a39b270/13105_bunkyo-ku_pref_2025_citygml_1_op_bldg_3dtiles_13105_bunkyo-ku_lod2/tileset.json'],
 [13106,4,[139.7624,35.6952,139.8088,35.7316],'8b/17cb7e-3e1f-4738-81ce-c944ca73a161/13106_taito-ku_city_2025_citygml_1_op_bldg_3dtiles_lod4/tileset.json'],
 [13107,3,[139.7897,35.6868,139.8396,35.7424],'f2/aaaf35-d94c-4c15-affd-d9f652cd16c1/13107_sumida-ku_pref_2025_citygml_1_op_bldg_3dtiles_13107_sumida-ku_lod3/tileset.json'],
 [13108,2,[139.7702,35.5787,139.8493,35.7076],'80/e01efb-831d-4752-a10e-63b407ee2201/13108_koto-ku_pref_2025_citygml_1_op_bldg_3dtiles_13108_koto-ku_lod2/tileset.json'],
 [13109,2,[139.6952,35.5851,139.7735,35.6416],'e3/6b15f6-43f5-442f-abb8-dea27f5b16c3/13109_shinagawa-ku_pref_2025_citygml_1_op_bldg_3dtiles_13109_shinagawa-ku_lod2/tileset.json'],
 [13110,2,[139.6617,35.6006,139.7177,35.6641],'66/f1f857-965f-4850-827e-4d7aae84d879/13110_meguro-ku_pref_2025_citygml_1_op_bldg_3dtiles_13110_meguro-ku_lod2/tileset.json'],
 [13111,2,[139.6529,35.5234,139.8254,35.6131],'a9/ea2016-3ecc-4dc4-84f8-488b13f2816b/13111_ota-ku_pref_2025_citygml_1_op_bldg_3dtiles_13111_ota-ku_lod2/tileset.json'],
 [13112,2,[139.5825,35.5919,139.6865,35.6828],'bc/1c2533-8fb5-4b1b-a6fc-37caa55b3f53/13112_setagaya-ku_pref_2025_citygml_1_op_bldg_3dtiles_13112_setagaya-ku_lod2/tileset.json'],
 [13113,2,[139.6614,35.6412,139.7238,35.6921],'16/b016d3-42ef-4428-ad99-d229310b39fd/13113_shibuya-ku_pref_2025_citygml_1_op_bldg_3dtiles_13113_shibuya-ku_lod2/tileset.json'],
 [13114,2,[139.6243,35.6766,139.6941,35.7355],'69/c68a38-eae5-4a70-b981-497109b3e7f7/13114_nakano-ku_pref_2025_citygml_1_op_bldg_3dtiles_13114_nakano-ku_lod2/tileset.json'],
 [13115,2,[139.5852,35.6659,139.6675,35.7304],'df/8baea0-cf08-472e-a3fe-ae42aa939560/13115_suginami-ku_city_2025_citygml_1_op_bldg_3dtiles_13115_suginami-ku_lod2/tileset.json'],
 [13116,2,[139.6777,35.7124,139.7526,35.7459],'a6/85dfbe-994a-4da4-90fc-ec7f4661d469/13116_toshima-ku_pref_2025_citygml_1_op_bldg_3dtiles_13116_toshima-ku_lod2/tileset.json'],
 [13117,2,[139.6895,35.7317,139.7707,35.7955],'fc/e0156d-7dbe-45a0-a379-0d62ae2348d8/13117_kita-ku_pref_2025_citygml_1_op_bldg_3dtiles_13117_kita-ku_lod2/tileset.json'],
 [13118,2,[139.7495,35.7248,139.8134,35.7542],'0f/762e7a-da56-427d-827b-2c9dfc29edab/13118_arakawa-ku_pref_2025_citygml_1_op_bldg_3dtiles_13118_arakawa-ku_lod2/tileset.json'],
 [13119,2,[139.6245,35.7358,139.7227,35.7995],'17/6b90ce-370e-4787-9c83-4c7905d0d82a/13119_itabashi-ku_pref_2025_citygml_1_op_bldg_3dtiles_13119_itabashi-ku_lod2/tileset.json'],
 [13120,2,[139.563,35.7118,139.6811,35.78],'1b/b26cf7-16e5-41a8-8867-7e4cccbb9d10/13120_nerima-ku_pref_2025_citygml_1_op_bldg_3dtiles_13120_nerima-ku_lod2/tileset.json'],
 [13121,2,[139.7367,35.7392,139.8578,35.8175],'07/090a83-e971-41f3-afee-9bddaa166c29/13121_adachi-ku_pref_2025_citygml_1_op_bldg_3dtiles_13121_adachi-ku_lod2/tileset.json'],
 [13122,2,[139.8134,35.7122,139.8905,35.7966],'75/8a1ab9-084d-4d29-9ac9-3591a73267c8/13122_katsushika-ku_pref_2025_citygml_1_op_bldg_3dtiles_13122_katsushika-ku_lod2/tileset.json'],
 [13123,2,[139.8337,35.6379,139.9175,35.7505],'ab/8f247e-adad-49c8-8ead-038bf23c8f00/13123_edogawa-ku_pref_2025_citygml_1_op_bldg_3dtiles_13123_edogawa-ku_lod2/tileset.json']
];
// A ward tileset not wanted for IDLE ms is destroyed (each may hold up to cacheBytes of tiles, and
// hidden tilesets keep theirs), so leaving Tokyo releases its memory; short trips out keep them.
const NEAR=7000,PAD=.004,IDLE=90000;
window.EarthPlateau=function(C,viewer,isOn){
 const coarse=matchMedia('(pointer:coarse)').matches,MAX=coarse?2:4,sets=new Map();
 const credit=new C.Credit('出典：国土交通省 Project PLATEAU（3D都市モデル）',true);
 let covered=false,visible=false,serial=0;
 const inside=(w,lat,lon,pad=PAD)=>lon>=w[2][0]-pad&&lon<=w[2][2]+pad&&lat>=w[2][1]-pad&&lat<=w[2][3]+pad;
 async function load(w){
  const entry={tileset:null,used:performance.now()};sets.set(w[0],entry);
  try{
   const t=await C.Cesium3DTileset.fromUrl(BASE+w[3],{maximumScreenSpaceError:coarse?24:12,dynamicScreenSpaceError:true,cacheBytes:(coarse?96:256)*1024*1024,skipLevelOfDetail:true,preferLeaves:false,showCreditsOnScreen:false});
   if(sets.get(w[0])!==entry){t.destroy();return;}
   // Cesium's Scene.updateHeight keys each ground-clamped label's per-tileset callback by
   // tileset.id, which Cesium3DTileset does not define: with several wards loaded, all but one
   // callback were never removed, so destroyed street-name labels piled up (about 1,500 per
   // view cycle, 2026-12-23). A unique id per tileset lets every callback be removed.
   t.id='earth-plateau-'+w[0]+'-'+(++serial);
   entry.tileset=viewer.scene.primitives.add(t);t.show=false;viewer.scene.requestRender();
  }catch(e){sets.delete(w[0]);window.EarthStatus?.fail('plateau-status','PLATEAU 3D city model ('+w[0]+')','assets.cms.plateau.reearth.io',e,'retried when you come back to this area');}
 }
 function update(lat,lon,alt){
  covered=WARDS.some(w=>inside(w,lat,lon,0));
  const near=isOn()&&alt<NEAR?WARDS.filter(w=>inside(w,lat,lon)):[];
  const now=performance.now();
  for(const w of near){const e=sets.get(w[0]);if(e)e.used=now;else void load(w);}
  const ids=new Set(near.map(w=>w[0]));
  visible=false;
  for(const [id,e] of sets){if(e.tileset){e.tileset.show=ids.has(id);visible||=e.tileset.show;}}
  if(sets.size>MAX)for(const [id,e] of [...sets].sort((a,b)=>a[1].used-b[1].used)){if(sets.size<=MAX)break;if(ids.has(id))continue;if(e.tileset)viewer.scene.primitives.remove(e.tileset);sets.delete(id);}
  for(const [id,e] of sets)if(!ids.has(id)&&e.tileset&&now-e.used>IDLE){viewer.scene.primitives.remove(e.tileset);sets.delete(id);}
 }
 viewer.scene.preRender.addEventListener(()=>{if(visible)viewer.creditDisplay.addCreditToNextFrame(credit);});
 return {update,covers:()=>covered,active:()=>visible};
};
})();
