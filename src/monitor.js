// Shared only by components in the same running app. Never cache a token.
export async function bounded(ctx,promise){
  const timer=ctx.api.timer;
  if(!timer)return promise;
  let id;
  try{return await Promise.race([promise,new Promise((_,reject)=>{id=timer.setTimeout(()=>reject(new Error('timeout')),12500);})]);}
  finally{timer.clearTimeout(id);}
}
const inflight=new Map();
export function pool(ctx,key,base,invoke){
  return async(method,arg,force=false)=>{
    if(![1,2].includes(ctx.role))throw Error('access');
    const id=JSON.stringify([ctx.role,base,key,method,arg]);
    const now=Date.now();
    for(const [k,item] of inflight)if(item.until<now)inflight.delete(k);
    const current=inflight.get(id);
    if(current&&(current.pending||!force))return current.promise;
    const item={pending:true,until:now+13000};
    item.promise=invoke(method,arg).then(data=>{
      item.pending=false;
      const ttl=({GetSpaceInfo:60000,GetMountPoints:10000,GetAllCloudApis:25000,GetSystemInfo:15000,GetAllTasksCount:2200,GetRunningInfo:250})[method]||0;
      item.until=Date.now()+ttl;
      if(!ttl&&inflight.get(id)===item)inflight.delete(id);
      return data;
    },e=>{if(inflight.get(id)===item)inflight.delete(id);throw e;});
    inflight.set(id,item);
    return item.promise;
  };
}
export const pollSeconds=n=>Number.isInteger(n)&&n>=1&&n<=60?n:2;
// Keep raw samples for the chart and session totals. Break at gaps and restarts.
export function recentRates(rows){
  const end=rows.at(-1);
  if(!end)return null;
  let start=rows.length-1;
  while(start>0){
    const a=rows[start-1],b=rows[start];
    if(b.gap||b.uptime<a.uptime||end.at-a.at>=5000||b.at-a.at>2200)break;
    start--;
  }
  const samples=rows.slice(start);
  const result={};
  for(const k of ['down','up']){
    const values=samples.map(x=>x[k]);
    result[k]={avg:values.reduce((a,b)=>a+b,0)/values.length,peak:Math.max(...values)};
  }
  return result;
}
export function totals(rows,maxGap=65000){
  const result={seconds:0,down:0,up:0,maxDown:0,maxUp:0};
  rows.forEach((v,i)=>{
    result.maxDown=Math.max(v.down,result.maxDown);result.maxUp=Math.max(v.up,result.maxUp);
    if(!i)return;
    const p=rows[i-1],dt=v.at-p.at;
    if(v.gap||dt<=0||dt>maxGap||v.uptime<p.uptime)return;
    result.seconds+=dt/1000;
    for(const key of ['down','up']) result[key]+=dt*(v[key]+p[key])/2000;
  });
  return result;
}
export function record(o,v){
  const prev=o.history.at(-1);
  const expired=prev&&v.at-prev.at>Math.max(45000,(o.cfg.seconds||10)*2500);
  const delta=totals(prev&&!expired?[prev,v]:[v],150000);
  const s=o.session||totals([]);
  for(const key of ['seconds','down','up'])s[key]+=delta[key];
  s.maxDown=Math.max(s.maxDown,v.down);s.maxUp=Math.max(s.maxUp,v.up);
  o.session=s;
  o.history=[...o.history.filter(a=>v.at-a.at<=3600000).slice(-3600),{...v,gap:!!expired}];
}
export function health(old,rows,now=Date.now()){
  const bad=rows.filter(r=>!r[9]).length;
  return {bad,streak:bad?(old?.streak||0)+1:0,last:bad?old?.last:now,recovered:!bad&&old?.bad?now:old?.recovered};
}
export function summary(c,v,clouds,m,now=Date.now()){
  if(!c.guest)return null;
  const s={at:now,online:!!v};
  if(v&&c.shareSpeed){s.down=v.down;s.up=v.up;}
  if(v&&c.shareCpu){s.cpu=v.cpu;s.mem=v.mem;}
  if(v&&c.shareCount&&clouds)s.count=clouds.length;
  if(v&&c.shareSpace&&clouds){
    const a=capacity(clouds);
    if(a.total)s.space={total:a.total,used:a.used};
  }
  if(v&&c.shareMount&&m)s.mounts=[m.filter(x=>x[9]).length,m.length];
  return s;
}
export function capacity(items=[]){
  const seen=new Set();
  let total=0,used=0,count=0;
  for(const x of items){
    if(!x.total||x.locked||x.skipTotal)continue;
    const id=x.account?JSON.stringify([x.label,x.account]):x.path||x.id;
    if(seen.has(id))continue;
    seen.add(id);total+=x.total;used+=x.used;count++;
  }
  return {total,used,count,pct:total?Math.round(100*used/total):0};
}
export function brand(name){
  const brands=[[/localfs/i,'本地存储','#7399ab'],[/光鸭|guangya/i,'光鸭云盘','#1caddb'],[/115/i,'115','#3284fa'],[/aliyun|alipan|阿里/i,'阿里云盘','#8062ea'],[/139|移动|mcloud/i,'移动云盘','#1397eb'],[/baidu|百度/i,'百度网盘','#326afa'],[/onedrive/i,'OneDrive','#0878cb'],[/google/i,'Google Drive','#0c9968'],[/天翼|189/i,'天翼云盘','#e87d2e'],[/123pan|123云/i,'123 云盘','#1396bd'],[/quark|夸克/i,'夸克','#6880fd'],[/webdav/i,'WebDAV','#0cabb5']];
  const hit=brands.find(([test])=>test.test(name));
  return {name:hit?.[1]||name,color:hit?.[2]||'#5389fe'};
}
export function driveId(a){
  const text=JSON.stringify([a.label,a.account||'',a.path||a.nick||(a.account?'':a.index)]);
  let a1=5381,a2=13;
  for(const ch of text){const n=ch.codePointAt(0);a1=Math.imul(a1,33)^n;a2=Math.imul(a2,31)+n|0;}
  return 'd'+(a1>>>0).toString(36)+'_'+(a2>>>0).toString(36);
}
export function arrange(items,c,card=false){
  const order=c.drives||[];
  const result=items.map(x=>{
    const id=driveId(x),j=order.findIndex(row=>row.id===id),r=order[j]||{},b=brand(x.label);
    return {...x,id,color:b.color,display:r.alias||b.name,hide:r.hide,skipTotal:r.skipTotal,threshold:+r.limit||c.threshold||90,rank:j>=0?j:order.length+x.index+(+c.preferred===x.index+1?-100:0)};
  }).sort((a,b)=>a.rank-b.rank);
  const names=result.map(x=>x.display);
  result.forEach((x,i)=>{if(names.indexOf(x.display)!==names.lastIndexOf(x.display))x.display+=' · '+(1+names.slice(0,i).filter(n=>n===x.display).length);});
  return card?result.filter(x=>!x.hide):result;
}
