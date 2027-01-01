// Thresholds in m/s. Widths are visual multipliers, not physical wind categories.
window.PanoraeWindScale=level=>{
 const limits=Number(level)===10?[0,3,6,10,15,22,30]:[0,10,20,30,45,60,75];
 return limits.map((s,i)=>[s,['#659eff','#21dcff','#3aff97','#ffed45','#ff9628','#ff3852','#ff66eb'][i],[.88,.95,1,1.08,1.16,1.24,1.32][i]]);
};
