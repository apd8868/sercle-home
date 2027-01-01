if(window.self!==window.top)document.documentElement.classList.add("embedded");
// Share the selected language between Panorae's two same-origin interfaces.
try {
 const key='panorae-ui-language', earth='sercle-earth-language';
 const lang=localStorage.getItem(key);
 if(lang) localStorage.setItem(earth,lang==='zh'?'zh-CN':lang);
 document.getElementById('earth-language').addEventListener('change',e=>{try{localStorage.setItem(key,e.target.value==='zh-CN'?'zh':e.target.value)}catch(_){}});
}catch(_){}
