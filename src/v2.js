import {html} from 'lit';
export const version='1.0.1';
export function media(path){
  const file=path.split(/[\\/]/).pop()||'',ext=file.split('.').pop().toLowerCase();
  const type=/^(mkv|mp4|m4v|ts|m2ts|avi|iso|mov|webm)$/.test(ext)?'▶':/^(mp3|flac|wav|aac|m4a|opus)$/.test(ext)?'♫':/^(jpg|png|gif|webp|jpeg|heic)$/.test(ext)?'▧':/^(ass|srt|vtt|sub)$/.test(ext)?'CC':'◇';
  const clean=file.replace(/\.[^.]+$/,'').replace(/^\[[^\]]+\]/,'').replace(/[._]/g,' ').trim();
  const tags=clean.match(/\b(?:S\d{1,3}E\d{1,3}|2160p|1080p|720p|4K|HDR10|HDR|DV|Dolby Vision)\b/gi)||[];
  return {type,title:clean.split(/\b(?:S\d+E\d+|2160p|1080p|720p|4K|HDR|DV|BluRay|WEB|HEVC|x26[45])\b/i)[0].trim()||clean,tags};
}
export function appearance(c){
  const out={};
  for(const k of ['alpha','blur','radius','cycle','digits'])if(Number.isFinite(c[k]))out[k]=Math.max(0,Math.min(k==='digits'?2:100,c[k]));
  for(const k of ['border','icon','onlyIcon','chart','capacity','tasks','mount','glow','bits','rotate','rings'])if(typeof c[k]==='boolean')out[k]=c[k];
  for(const [k,vals] of Object.entries({theme:['standard','glass','minimal','dashboard'],style:['speed','minimal','space','system','media'],font:['normal','small','large'],accent:['blue','orange','purple','aqua'],contrast:['auto','white','theme'],idle:['speed','system','space'],mark:['cloud','disk','pulse'],unit:['auto','GB','TB']}))if(vals.includes(c[k]))out[k]=c[k];
  for(const k of ['downColor','upColor'])if(/^#[a-f0-9]{6}$/i.test(c[k]))out[k]=c[k];
  if(Array.isArray(c.order)&&c.order.length)out.order=[...new Set(c.order.filter(v=>['rates','chart','base','tasks','health','system'].includes(v)))];
  if(!out.order?.length)delete out.order;return out;
}
export function badge(x){
  const entries=[['115','115'],['aliyun|ali令|阿里','A'],['baidu|百度','B'],['移动|139','M'],['天翼|189','TY'],['123','123'],['quark|夸克','Q'],['光鸭','G'],['onedrive','1D'],['google','GD'],['webdav','W'],['local','HD']];
  const text=entries.find(a=>new RegExp(a[0],'i').test(x.label))?.[1]||'☁';
  return html`<svg width="22" height="22" viewBox="0 0 24 24" style="flex:none;vertical-align:middle"><path fill="${x.color}" d="M12 0 23 6V18L12 24 1 18V6Z"/><text x="12" y="15.5" fill="white" font-size="${text.length>2?9:11}" text-anchor="middle" font-weight="bold">${text}</text></svg>`;
}
export function checks(o){
  const out={service:!o.error&&!!o.v};
  if(o.system)out.service=out.service&&o.system.ready&&o.system.login&&!o.system.problem;
  if(!out.service)return out;
  if(o.m?.length)out.mount=o.m.every(a=>!!a[9]);
  if(o.clouds?.length)out.drive=o.clouds.every(x=>!x.locked);
  if(o.clouds?.some(x=>x.total))out.space=o.clouds.filter(x=>x.total).every(x=>x.pct<(x.threshold||o.cfg?.threshold||90));
  if(o.latency!=null)out.delay=o.latency<(o.cfg?.delay||1500);
  if(o.items?.rows?.length&&o.tab===3)out.tasks=o.items.rows.every(x=>![!!x[7],[9,10].includes(x[8]),x[5]===4,x[2]===2][o.sub]);
  return out;
}
export function score(o){
  const v=Object.values(checks(o));return Math.round(v.filter(Boolean).length*100/v.length);
}
const ledgers=new Map();
export function attach(o){
  const cache=o.spCtx?.api?.localCache?.user;
  if(!cache||!o.cfg.instance||!o.spCtx.role)return;
  const id='events'+o.cfg.instance;
  if(!ledgers.has(id)){
    const ledger={events:[],watch:{},dirty:false};
    ledgers.set(id,ledger);
    cache.get(id).then(data=>{if(!ledger.dirty&&Array.isArray(data))ledger.events=data.slice(0,100);}).catch(()=>{});
  }
  o.ledger=ledgers.get(id);o.watch=o.ledger.watch;o.events=o.ledger.events;
}
function storeEvents(o){
  if(!o.ledger)return;
  o.ledger.events=o.events;o.ledger.dirty=true;
  o.spCtx.api.localCache.user.set('events'+o.cfg.instance,o.events,604800).catch(()=>{});
}
export function sample(o,at=Date.now()){
  if(o.ledger)o.events=o.ledger.events;
  const before=o.events;
  const state=checks(o),last=o.timeline.at(-1),v=o.error?null:o.v;
  if(!last||at-last.at>=29000||last.online!==!!v){
    o.timeline=[...o.timeline.filter(x=>at-x.at<86400000).slice(-2879),{at,online:!!v,down:v?.down,up:v?.up,cpu:v?.cpu,mem:v?.mem/1024,qps:o.count?o.count[7]||0:null,delay:o.latency,mount:state.mount==null?null:+state.mount}];
  }
  for(const [k,ok] of Object.entries(state)){
    const z=o.watch[k]??={fails:0};
    if(!ok){
      if(z.checked&&at-z.checked<2500)continue;z.checked=at;if(!z.fails)z.start=at;
      if(++z.fails>=(o.cfg.repeat||2)&&!z.open){z.open=true;o.events=[{k,at:z.start},...o.events].slice(0,100);}
    }else{
      if(z.open)o.events=[{k,at,seconds:Math.round((at-z.start)/1000)},...o.events].slice(0,100);
      z.open=false;z.fails=0;
    }
  }
  if(before!==o.events)storeEvents(o);
}
export function historical(o){
  const l=o.l,now=Date.now(),period=o.period||60,key=o.metric||'down';
  const fields={down:l('下载 B/s','Down B/s'),up:l('上传 B/s','Up B/s'),cpu:'CPU %',mem:'RAM MB',delay:'ms',qps:'QPS',mount:l('挂载 0/1','Mount 0/1')};
  const h=o.timeline.filter(x=>now-x.at<=period*60000&&Number.isFinite(x[key]));
  const peak=Math.max(0,...h.map(x=>x[key])),span=period*60000;
  let covered=0;
  const line=h.map((v,i)=>{const dt=i?v.at-h[i-1].at:0,join=dt>0&&dt<=Math.max(65000,(o.cfg.seconds||10)*2600);if(join)covered+=dt;return (join?'L':'M')+(500-500*(now-v.at)/span)+' '+(145-140*v[key]/(peak||1));}).join(' ');
  return html`<div class="tabs">${[5,15,30,60,360,1440].map(n=>html`<button class=${period===n?'active':''} @click=${()=>{o.period=n;}}>${n<60?n+'m':n/60+'h'}</button>`)}</div><div class="tabs">${Object.keys(fields).map(k=>html`<button class=${key===k?'active':''} @click=${()=>{o.metric=k;}}>${fields[k]}</button>`)}</div>
 <article><div class="split"><b>${fields[key]} · ${h.at(-1)?.[key].toFixed(1)??'—'}</b>${l('峰值','Peak')} ${peak.toFixed(1)}</div>
 <svg width="100%" height="160" viewBox="0 0 500 150" preserveAspectRatio="none"><path d="M0 5H500M0 75H500M0 145H500" stroke="var(--line)"/><path d=${line} stroke="var(--blue)" fill="none" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>
 <p>${l('覆盖率','Coverage')} ${(covered/span*100).toFixed(1)}% · ${h.length} ${l('个样本 · 仅本次会话，空白为未采集','samples · session only, gaps unsampled')}</p></article>`;
}
export function eventsView(o){
  const l=o.l,labels={service:l('服务','Service'),mount:l('挂载','Mounts'),drive:l('云盘锁定','Drive lock'),space:l('容量','Space'),delay:l('响应延迟','Latency'),tasks:l('当前任务','Current tasks')};
  return html`<article><h2>${l('健康评分','Health')} ${score(o)}/100</h2><p>${l('已检测项等权计分，未知项不计入。','Equal weight for observed checks only.')}</p>
 ${Object.entries(checks(o)).map(([k,v])=>html`<span class=${v?'ok':'warn'}>${v?'✓':'!'} ${labels[k]} · </span>`)}</article>
 <div class="tabs">${[l('全部','All'),l('异常','Alerts'),l('恢复','Resolved')].map((n,i)=>html`<button @click=${()=>{o.filter=i;}}>${n}</button>`)}<button @click=${()=>{o.events=[];storeEvents(o);o.cleared=Date.now();}}>${l('清空','Clear')}</button></div>
 ${!o.events.length?l('暂无事件','No events'):o.events.filter(e=>!o.filter||(o.filter===1?e.seconds==null:e.seconds!=null)).map(e=>html`<p class="notice">${new Date(e.at).toLocaleString()} · ${labels[e.k]} · ${e.seconds==null?l('异常','Alert'):l('已恢复 · 持续 ','Resolved · ')+e.seconds+'s'}</p>`)}`;
}
