# Source-down hints in the location query panel (GLOBAL-002 item 3; found with the qaudit outage probe, 2026-12-30).
# argv: earth-query.js (keeps line endings)
# - Terrain Tiles failing (timeout/error) used to drop the "Quick reading" and "Height above WGS84 ellipsoid" rows
#   silently; they now say unavailable and name the source (Terrain Tiles cover the globe and rawAt tries every
#   zoom down to 0, so a null result is also a failure).
# - The unavailable rows of the elevation reference, the GFS model and IMERG now name their source.
# - Sea surface temperature / sea ice and waves no longer say "unavailable" at a point the panel already knows is land
#   (terrain tiles say land; only when they did not answer, the elevation reference above sea level outside inland
#   water): there the source does not apply. The finer terrain-tile result decides over the coarser reference.
import sys
p=sys.argv[1];s=open(p,encoding='utf-8',newline='').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:70]);s=s.replace(a,b)
r("surface.elevationAt(p.lat,p.lon,14)),v=>{state.local=ok(v);})",
  "surface.elevationAt(p.lat,p.lon,14)),v=>{state.local=ok(v);state.localFailed=v===FAIL||v===null;})")
r("  else if(ref===null)row(dl,t('qAuthoritative'),t('qUnavailable'));",
  "  else if(ref===null)row(dl,t('qAuthoritative'),t('qUnavailable'),'NOAA NCEI DEM Global Mosaic');")
r("  if(state.local){const iwl=",
  "  if(!state.local&&state.localFailed){row(dl,t('qLocalPreview'),t('qUnavailable'),'Terrain Tiles ('+t('qOpenData')+')');row(dl,t('qEllipsoid'),t('qUnavailable'),'EGM96 · Terrain Tiles ('+t('qOpenData')+')');}\n  if(state.local){const iwl=")
r("  else if(!m)row(dl,t('qWeather'),t('qUnavailable'));",
  "  else if(!m)row(dl,t('qWeather'),t('qUnavailable'),'NOAA GFS');")
r("  else if(!o)row(dl,t('qPrecipObs'),t('qUnavailable'));",
  "  else if(!o)row(dl,t('qPrecipObs'),t('qUnavailable'),'NASA GPM IMERG');")
r("  if(wv?.failed)row(dl,t('qWaves'),t('qUnavailable'),'NOAA WaveWatch III');",
  "  const knownLand=state.local?(state.local.kind==='land'||state.local.kind==='below-sea-land'):(Number.isFinite(state.reference)&&state.reference>0&&!inland(state.feature));\n  if(wv?.failed){if(!knownLand)row(dl,t('qWaves'),t('qUnavailable'),'NOAA WaveWatch III');}")
r("  if(sea?.failed)row(dl,t('qSst'),t('qUnavailable'),'NASA JPL MUR GHRSST L4');",
  "  if(sea?.failed){if(!knownLand)row(dl,t('qSst'),t('qUnavailable'),'NASA JPL MUR GHRSST L4');}")
open(p,'w',encoding='utf-8',newline='').write(s);print('ok')
