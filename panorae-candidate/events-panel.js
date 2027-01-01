'use strict';
(()=>{
 const api=window.PanoraeEvents;
 const stamp=t=>new Date(t).toISOString().slice(0,19).replace('T',' ')+' UTC';
 let cleanup=()=>{};
 window.stopReports=()=>cleanup();
 window.renderReports=w=>{
  cleanup();
  const card=block(tr('Event center','事件中心'),tr('Reports can be delayed. Follow instructions from your local authorities.','报告可能延迟。安全行动请遵循当地主管部门的指引。'));
  const tabs=el('div','event-tabs'),body=el('div','event-content');
  card.append(tabs,body);w.append(card);
  const names={day:'USGS · M4.5+ · 24 h',week:'USGS · M4.5+ · 7 d',storms:tr('NASA EONET · Storms and volcanoes','NASA EONET · 风暴及火山'),land:tr('NASA EONET · Floods, fires and landslides · 30 days · up to 200','NASA EONET · 洪水、火灾及滑坡 · 30 天内最多 200 条'),alerts:tr('US National Weather Service · Severe and Extreme only','美国国家气象局 · 仅限美国预报覆盖区的严重和极端预警')};
  function draw(){
   cleanup();const watchers=[],timers=[];
   cleanup=()=>{watchers.forEach(a=>a.stop());timers.forEach(clearInterval)};
   tabs.replaceChildren(...evTypes.map(([id,en,zh])=>{
    const b=btn(tr(en,zh),()=>{eventCategory=id;draw()});b.classList.toggle('active',id===eventCategory);b.setAttribute('aria-pressed',String(id===eventCategory));return b
   }));
   body.replaceChildren();
   const keys={live:['day','storms','land'],alerts:['alerts'],history:['week']}[eventCategory];
   if(!keys){
    body.append(el('p','notice',tr('No event feed connected for this category.','该类别尚未接入事件数据。')));
    if(eventCategory==='forecast')body.append(btn(tr('Open weather maps','查看天气地图'),()=>{location.hash='weather'}));return
   }
   const bar=el('div','event-tabs'),refresh=btn(tr('Refresh','立即刷新'),()=>{watchers.forEach(a=>a.run());refresh.disabled=true;setTimeout(()=>refresh.disabled=false,10000)});
   bar.append(refresh,btn(tr('Back to map','返回地图'),()=>showScience('map')));body.append(bar);
   for(const k of keys){
    const part=el('section','report-group'),stat=el('p','muted',tr('Loading…','加载中…')),list=el('div','catalog-scroll');
    const src=el('a','',tr('Official source','官方来源'));src.href=api.feeds[k][0];src.target='_blank';src.rel='noopener noreferrer';
    part.append(el('h3','',names[k]),src,stat,list);body.append(part);
    let snapshot,signature='';
    function paint(){
     if(!snapshot)return;
     const now=Date.now(),{success,failed,skipped}=snapshot;
     const rows=snapshot.rows.filter(x=>!x.until||x.until>now).filter(x=>!x.mag||x.time>=now-(k==='day'?1:7)*86400000);
     const stale=failed||now-success>api.feeds[k][1]*2000;
     stat.textContent=success?[
      stale?tr('Update delayed · last successful check','更新延迟 · 上次成功检查'):tr('Checked','已检查'),stamp(success),
      tr('Reports','记录')+' '+rows.length,tr('Refresh','刷新')+' '+api.feeds[k][1]+' s',
      skipped?tr('Missing location or invalid','缺少位置或无效')+' '+skipped:''
     ].filter(Boolean).join(' · '):tr('Source unavailable · retry in 60 s','数据源暂不可用 · 60 秒后重试');
     const key=success+'-'+rows.length+'-'+stale;
     if(key===signature)return;signature=key;
     const y=list.scrollTop;list.replaceChildren();
     if(success&&!rows.length)list.append(el('p','muted',tr('No matching reports in this feed. This does not rule out hazards.','此来源暂无匹配报告，不代表没有危险。')));
     for(const r of rows){
      const item=el('article','report-item');
      item.append(el('small','',stamp(r.time)+(now-r.time>86400000&&k!=='week'?tr(' · Over 24 h old',' · 超过 24 小时'):'')));
      if(r.until){
       item.append(el('strong','',r.severity+' · '+r.title),el('div','',r.area),el('small','',tr('Valid until ','有效至 ')+stamp(r.until)));
       if(/^https:\/\/api\.weather\.gov\/alerts\/[a-z0-9:._-]+$/i.test(r.id)){
        const link=el('a','',tr('NWS bulletin','NWS 原文'));link.target='_blank';link.rel='noopener noreferrer';link.href=r.id;item.append(link)
       }
      }else{
       item.append(btn(r.title,()=>window.locateReport(r,k)),el('small','',r.coords.slice(0,2).reverse().map(n=>n.toFixed(3)+'°').join(' · ')+(r.speed!=null?' · '+r.speed+' kt':'')))
      }
      list.append(item)
     }
     list.scrollTop=y;
    }
    watchers.push(api.watch(k,s=>{snapshot=s;paint()}));timers.push(setInterval(paint,10000));
   }
  }
  draw();
 };
})();
