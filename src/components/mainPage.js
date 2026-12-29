import {historical,eventsView,media,badge,score} from '../v2.js';
import {capacity,arrange,totals,recentRates} from '../monitor.js';
import {SunPanelPageElement} from '@sun-panel/micro-app';
import {html,css} from 'lit';
import {speed,bytes,matchQps,list,str,volumes,spaces,address,endpoint,connect,message,read} from '../client.js';
import {live,lang,common,logo,graph,bar,english} from '../ui.js';
const time=t=>new Date(t).toLocaleTimeString('en-GB',{hour12:false});
const decimal=n=>(n||0).toFixed(1);
const tasks=['GetDownloadFileList','GetUploadFileList','GetCopyTasks','BackupGetAll'];
export class MainPage extends live(SunPanelPageElement){
  static properties={period:{state:true},metric:{state:true},filter:{state:true},cleared:{state:true},tab:{state:true},sub:{state:true},items:{state:true},page:{state:true},pending:{state:true},note:{state:true},url:{state:true},range:{state:true},writing:{state:true},instances:{state:true},qps:{state:true}};
  static styles=[common,css`
 section{container-type:inline-size}nav{display:flex;gap:12px;overflow:auto;border-bottom:1px solid var(--line);margin:9px 0 13px}nav button{color:var(--mut);background:none;border-radius:0;padding:10px 5px;white-space:nowrap;border-bottom:3px solid transparent;font-weight:600}
 nav button.active{color:var(--blue);border-color:var(--blue)}.tabs .active{color:white;background:#176bec}
 .grid{display:grid;gap:12px;grid-template-columns:repeat(4,minmax(0,1fr))}.tile,article{background:var(--soft);border-radius:14px;padding:16px;overflow-wrap:anywhere}
 section{padding:16px 22px}footer{margin-top:12px;padding-top:12px}.tile{padding:11px 15px}.num{font-size:clamp(21px,3.7cqw,32px);line-height:1.6}.tile span{display:block}
 .plot{padding:14px 18px;border-radius:15px;border:1px solid var(--line);margin:12px 0}.plot select{padding:4px;background:var(--soft);border:none;border-radius:6px}
 .canvas{height:124px;position:relative;margin-top:14px}.stats{display:flex;gap:12px;flex-wrap:wrap}.stats button{flex:1;text-align:left;min-width:78px;color:var(--mut);background:none;padding:5px 12px;border-left:1px solid var(--line)}
 .stats b{display:block;color:var(--fg);font-size:21px}.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
 .stack{display:grid;gap:12px}.track{margin:12px 0}.tabs{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0}.tabs button{padding:6px 11px}
 article p{margin:6px 0}article button{background:var(--bg)}.notice{margin:12px 0;padding:12px;background:var(--soft);border-radius:12px;overflow-wrap:anywhere}
 .wrap{flex-wrap:wrap}.confirm{border:1px solid var(--warn);border-radius:12px;padding:15px;margin:12px 0}.confirm button{margin:10px 8px 0 0}
 @container(max-width:610px){.grid{grid-template-columns:1fr 1fr}.pair{grid-template-columns:1fr}.tile{padding:11px}.canvas{height:112px}.uptime{display:none}nav{gap:8px}.plot{padding:12px}.stats{gap:4px}}
 `];
  constructor(){super();this.tab=0;this.sub=0;this.page=1;this.range=120;}
  get l(){return lang(this.spCtx);}
  async onInitialized({customParam}){
    this.detail=true;
    const c=customParam?.cfg||{};
    this.timeline=customParam?.timeline||[];this.events=customParam?.events||[];this.start(c,customParam?.history||[]);
    this.session=customParam?.session?{...customParam.session}:undefined;this.health=customParam?.health;
    if(!c.key)return;
    try{this.url=address(c.consoleUrl||await endpoint(this.spCtx,c.key));}catch{this.url='';}
  }
  async more(call,load,alive){
    const k=this.tab,sub=this.sub,page=this.page;
    const jobs=[];
    if(k===5||k===6||k===0||k===2)jobs.push(load('m',30,async()=>list(await call('GetMountPoints'))));
    if(k===5||k===6||k===0||k===3)jobs.push(load('count',6,()=>call('GetAllTasksCount')));
    if(k===6||k===0||k===1||(k===3&&sub===0)){jobs.push(load('clouds',k===1?300:60,async()=>{
      const vs=await volumes(call);
      return k===1||k===6?spaces(call,vs,alive):vs;
    }));}
    if(k===1)jobs.push(load('qps',15,async()=>list(await call('GetCloudAPIQps'))));
    if(k===3){jobs.push(load('items',6,async()=>{
      const r=await call(tasks[sub],page);
      return {rows:list(r,[4,2,1,1][sub]),total:r[1]||0};
    }));}
    if(k===4){jobs.push(load('instances',15,async()=>{
      const index=await this.spCtx.api.dataNode.user.getByKey('credentials','instances').catch(()=>null)||{};
      const all=[{key:this.cfg.key,name:this.cfg.name||'CloudDrive2'},...Object.values(index).filter(x=>x?.key&&x.key!==this.cfg.key)];
      const result=[],seen=new Set();
      for(const x of all){
        if(!alive())break;
        try{
          const url=await endpoint(this.spCtx,x.key);
          if(seen.has(url))continue;
          const v=x.key===this.cfg.key?this.v:await read(this.spCtx,x.key);
          seen.add(url);result.push({name:x.name,v});
        }
        catch{result.push({name:x.name});}
      }
      return result;
    }));}
    await Promise.all(jobs);
  }
  change(k,sub=0,page=1){
    if(this.writing)return;
    this.tab=k;this.sub=sub;this.scrollTop=0;this.page=page;this.items=null;this.pending=null;this.note='';
    this.stop();this.busy=false;this.due={};this.faults={};this.poll(true);
  }
  get canWrite(){return this.cfg.admin===true&&this.spCtx.role===2&&this.cfg.files===false;}
  action(method,target,label,display=target){
    if(!this.canWrite||!target)return '';
    return html`<button ?disabled=${this.writing} @click=${()=>{this.note='';this.pending={method,target,label,display};this.scrollTop=0;}}>${label}</button>`;
  }
  async confirm(){
    if(!this.canWrite||!this.pending||this.writing)return;
    const {method,target}=this.pending,l=this.l;
    this.pending=null;this.writing=true;this.stop();this.busy=false;
    try{
      const call=await connect(this.spCtx,this.cfg.key,true);if(!this.isConnected||!this.canWrite)return;
      const r=await call(method,target);
      this.note=['Mount','Unmount'].includes(method)&&!r[1]?str(r[2])||l('操作失败','Command failed'):l('请求已发送，请核对刷新结果','Request sent. Check the updated status.');
      this.due={};await this.poll(true);
    }catch(e){this.note=message(e,english(this.spCtx));}
    finally{this.writing=false;if(this.timer==null)this.poll();}
  }
  overview(){
    const v=this.v,l=this.l,m=this.m,c=this.count;
    const h=this.history.filter(x=>v.at-x.at<=this.range*1000);
    const recent=recentRates(h);
    const max=Math.max(...h.flatMap(x=>[x.down,x.up]),0);
    const stats=[[l('云盘','Drives'),this.clouds?.length,1],[l('已挂载','Mounted'),m?m.filter(x=>x[9]).length+'/'+m.length:null,2],[l('下载任务','Downloads'),c?c[1]||0:null,3],[l('上传任务','Uploads'),c?c[2]||0:null,3,1],[l('复制任务','Copies'),c?c[6]||0:null,3,2]];
    return html`<div class="grid">${[['↓ '+l('下载速度','Download'),speed(v.down),'blue'],['↑ '+l('上传速度','Upload'),speed(v.up),'ok'],['CPU',v.cpu.toFixed(2)+' %',''],[l('内存占用','Memory'),bytes(v.mem*1024),'']].map(([name,value,cls])=>html`<div class="tile"><span class=${cls}>${name}</span><b class="num">${value.split(' ')[0]}</b> <small>${value.split(' ')[1]}</small></div>`)}</div>
  ${recent?html`<div class="split wrap mut" style="margin-top:6px;font-size:12px"><span>${l('近 5 秒均速','5s avg')} ↓ ${speed(recent.down.avg)} ↑ ${speed(recent.up.avg)}</span><span>${l('近 5 秒峰值','5s peak')} ↓ ${speed(recent.down.peak)} ↑ ${speed(recent.up.peak)}</span></div>`:''}
  <div class="plot"><div class="split wrap"><b>${l('传输速度','Transfer rates')}</b><div class="row"><small class="blue">● ${l('下载','Down')}</small><small class="ok">● ${l('上传','Up')}</small>
  <select aria-label="Range" @change=${e=>{this.range=+e.target.value;}}>${[60,120,300,1800,3600].map(n=>html`<option value=${n} ?selected=${this.range===n}>${n===3600?'1 h':n/60+' min'}</option>`)}</select></div></div>
  <div class="canvas">${graph(h)}</div><div class="split"><small>${time(h[0]?.at||v.at)}</small><small>${l('峰值','Peak')} ${speed(max)}</small><small>${time(v.at)}</small></div></div>
  <div class="stats">${stats.map(([label,n,k,j])=>html`<button @click=${()=>this.change(k,j)}>${label}<b>${n??'—'}</b></button>`)}</div>
  <p class="mut">${l('云盘请求频率','Cloud API')} · ${c?decimal(c[7]):'—'} QPS</p>${this.traffic(h)}`;
  }
  traffic(h){
    const l=this.l;
    return html`<details style="margin-top:8px"><summary style="cursor:pointer">${l('流量估算 · 平均与峰值','Estimates · Average and peak')}</summary>
    ${[totals(h,150000),this.session||totals(this.history)].map((x,i)=>html`<article style="margin:10px 0">
     <b>${i?l('本次会话','Session'):l('选定区间','Selected range')} · ${Math.floor(x.seconds)} s</b>
     <p>↓ ${bytes(x.down)} · ${l('均速','Avg')} ${x.seconds?speed(x.down/x.seconds):'—'} · ${l('峰值','Peak')} ${speed(x.maxDown)}</p>
     <p>↑ ${bytes(x.up)} · ${l('均速','Avg')} ${x.seconds?speed(x.up/x.seconds):'—'} · ${l('峰值','Peak')} ${speed(x.maxUp)}</p>
    </article>`)}
    <small>${l('基于可见会话采样推算，不是全天计量。','Estimates from observed samples only.')}</small>
  </details>`;
  }
  drives(){
    const l=this.l;
    const rows=arrange(this.clouds||[],this.cfg),sum=capacity(rows);
    const fmt=n=>['GB','TB'].includes(this.cfg.unit)?(n/1024**(this.cfg.unit==='GB'?3:4)).toFixed(2)+' '+this.cfg.unit:bytes(n);
    return html`<article style="margin-bottom:12px"><div class="split wrap"><b>${l('可统计容量','Counted storage')} · ${sum.count}/${rows.length}</b><b>${sum.total?bytes(sum.used)+' / '+bytes(sum.total):'—'}</b></div><div class="track" style="display:flex">${rows.filter(x=>x.total&&!x.skipTotal).map(x=>html`<i style="background:${x.color};width:${x.used/Math.max(1,rows.filter(a=>!a.skipTotal).reduce((n,a)=>n+(a.total||0),0))*100}%"></i>`)}</div>${['local','cloud'].map(g=>{const group=capacity(rows.filter(x=>/localfs/i.test(x.label)===(g==='local')));return group.count?html`<small>${g==='local'?l('本地','Local'):l('云盘','Cloud')} · ${bytes(group.used)} / ${bytes(group.total)} </small>`:'';})}<small>${l('剩余','Free')} ${sum.total?bytes(sum.total-sum.used):'—'}</small></article><div class="pair">${rows.map(x=>{
      const q=matchQps(x,this.qps||[]);
      return html`<article><div class="split"><h3>${badge(x)} ${x.display}</h3><b class=${x.pct>=x.threshold?'warn':'blue'}>${x.locked?l('锁定','Locked'):x.pct==null?'—':x.pct+'%'}</b></div>
   ${this.cfg.private===false?x.nick:''} ${x.ro?l('只读','Read only'):''}
   ${bar(x)}<div class="split wrap">${x.total?html`<b>${fmt(x.used)} / ${fmt(x.total)}</b><span>${l('剩余','Free')} ${fmt(x.free)}</span>`:l('容量暂不可用','Capacity unavailable')}</div>
   <small class=${q?.[6]&&q[5]>=q[6]*0.85?'warn':'mut'}>${q?decimal(q[5])+(q[6]?' / '+q[6]:'')+' QPS'+(q[6]&&q[5]>=q[6]*0.85?l(' · 接近限制',' · Near limit'):''):l('暂无单盘 QPS','No per-drive QPS')}</small></article>`;
    })}</div>${this.empty(this.clouds)}
 ${this.qps?.filter(q=>!rows.some(x=>matchQps(x,this.qps)===q)).map((q,i)=>html`<div class="notice">${str(q[1])||l('云盘','Cloud')} · ${i+1} · ${decimal(q[5])} QPS <small>${l('未匹配到具体云盘','Unmatched drive')}</small></div>`)}`;
  }
  empty(rows){return rows?.length===0?html`<p class="notice">${this.l('暂无记录','No records')}</p>`:'';}
  mounts(){
    const l=this.l,hide=this.cfg.files!==false;
    const check=this.health;
    return html`<div class="stack">
    ${check?html`<div class="split wrap"><b class=${check.bad?'warn':'ok'}>${check.bad?l('连续异常检查 ','Consecutive alerts ')+check.streak:l('全部正常','Healthy')}</b><small>${l('上次正常','Last healthy')} · ${check.last?time(check.last):'—'} ${check.recovered?l('恢复于 ','Recovered ')+time(check.recovered):''}</small></div>`:''}
    ${this.m?.slice().sort((a,b)=>Number(!!a[9])-Number(!!b[9])).map((x,i)=>html`<article><div class="split wrap"><h3>${hide?l('挂载点 ','Mount ')+(i+1):str(x[1])}</h3><span class="pill ${x[9]?'ok':'warn'}">● ${x[9]?l('已挂载','Mounted'):str(x[10])?l('挂载失败','Failed'):l('未挂载','Unmounted')}</span></div>
  ${hide?'':html`<p>${l('来源','Source')} · ${str(x[2])}</p>`}
  <div class="split wrap"><small>${x[4]?l('只读','Read only'):l('读写','Read / write')} · ${x[5]?l('自动挂载','Automatic'):l('手动挂载','Manual')}</small>
  ${this.action(x[9]?'Unmount':'Mount',str(x[1]),x[9]?l('卸载挂载点','Unmount'):l('挂载','Mount'))}</div>
  ${!x[9]&&str(x[10])?html`<p class="warn">${hide?l('关闭路径隐藏后可查看失败原因','Unhide paths to see the error'):str(x[10])}</p>`:''}</article>`)}</div>${this.empty(this.m)}`;
  }
  taskList(){
    const k=this.sub,l=this.l,rows=this.items?.rows,hide=this.cfg.files!==false;
    const names=[l('正在读取','Reading'),l('上传','Uploads'),l('复制','Copies'),l('备份','Backups')];
    const statuses=[[],l('等待 预处理 已取消 传输中 暂停 完成 跳过 排队 忽略 错误 失败','Waiting Processing Cancelled Transferring Paused Finished Skipped Queued Ignored Error Failed').split(' '),l('等待 扫描中 已扫描 完成 失败','Pending Scanning Scanned Complete Failed').split(' '),l('空闲 扫描中 错误 禁用 已扫描 完成 等待','Idle Scanning Error Disabled Scanned Complete Waiting').split(' ')];
    return html`<div class="tabs">${names.map((n,i)=>html`<button class=${k===i?'active':''} @click=${()=>this.change(3,i)}>${n}</button>`)}</div>
  <div class="stack">${rows?.map((x,i)=>{
    const path=k===3?str(list(x)[0]?.[1]):str(x[k+1]);
    const disk=k===0?arrange(this.clouds||[],this.cfg).filter(a=>a.path&&path.startsWith(a.path.replace(/\/+$/,'')+'/')).sort((a,b)=>b.path.length-a.path.length)[0]:null;
    const total=k===1?x[3]:k===2?x[12]:0,done=(k===1?x[4]:x[13])||0;
    const state=k===0?speed(x[8]||0):k===2&&x[14]?l('暂停','Paused'):statuses[k][x[[0,8,5,2][k]]||0]||'—';
    const error=k===0?str(x[7]):k===1?str(x[6]):k===3?str(x[3]):k===2?str(list(x,15)[0]?.[2]):'';
    return html`<article><div class="split wrap"><b>${hide||!path?names[k]+' '+(i+1+(this.page-1)*30):k===0?[media(path).type,media(path).title,...media(path).tags].join(' '):path}</b><b class=${k===1?'ok':'blue'}>${state}</b></div>
   ${k===0?html`<small>${disk?disk.display+' · ':''}${bytes(x[2])} · ${x[4]||0} ${l('线程','threads')} · ${l('缓冲','Buffer')} ${bytes(x[3]||0)}</small>${!hide&&x[5]?.length?html`<p>${l('关联进程','Processes')} · ${x[5].map(a=>str([a])).join(', ')}</p>`:''}`:''}
   ${total?html`${bar({pct:Math.min(100,100*done/total),index:1})}<small>${bytes(done)} / ${bytes(total)} · ${Math.floor(done/total*100)}%</small>`:''}
   ${k===3?html`<small>${l('同步问题','Sync issues')} ${x[9]||0}</small>`:''}
   ${!hide&&error?html`<p class="warn">${error}</p>`:''}
   ${k===1&&[3,4,7].includes(x[8])?this.action(x[8]===4?'ResumeUploadFiles':'PauseUploadFiles',str(x[1]),x[8]===4?l('恢复','Resume'):l('暂停','Pause'),path||l('当前上传任务','Selected upload')):''}</article>`;
  })}</div>${this.empty(rows)}
  ${k===1&&this.items?.total>30?html`<div class="split"><button ?disabled=${this.page<=1} @click=${()=>this.change(3,1,this.page-1)}>←</button>${this.page} / ${Math.ceil(this.items.total/30)}<button ?disabled=${this.page*30>=this.items.total} @click=${()=>this.change(3,1,this.page+1)}>→</button></div>`:''}`;
  }
  servers(){
    const l=this.l,all=this.instances||[],sum=k=>speed(all.reduce((n,x)=>n+(x.v?.[k]||0),0));
    return html`<div class="stack"><b>${l('合计','Total')} ↓ ${sum('down')} · ↑ ${sum('up')}</b>
  ${all.map(x=>html`<article class="split wrap"><b>${x.name}</b>${x.v?'↓ '+speed(x.v.down)+' · ↑ '+speed(x.v.up):l('不可用','Unavailable')}</article>`)}
  <small>${l('保存过的实例按服务地址去重，汇总当前用户的在线服务。','Saved instances grouped by server URL. Totals cover online services.')}</small></div>`;
  }
  render(){
    const l=this.l,v=this.v,tabs=[l('运行概览','Overview'),l('云盘空间','Storage'),l('挂载信息','Mounts'),l('传输任务','Tasks'),l('多实例','Instances'),l('历史统计','History'),l('健康与事件','Health & events')];
    if(this.spCtx?.role===0)return html`<section>${l('登录后查看','Sign in')}</section>`;
    const mountAlert=this.m?.some(x=>!x[9]);
    const alert=mountAlert||this.system&&(this.system.problem||!this.system.ready||!this.system.login);
    const faults=[...new Set(Object.values(this.faults).filter(Boolean))];
    const seconds=Math.floor(v?.uptime||0);
    return html`<section><header class="split wrap"><div class="row">${logo}<h2>${this.cfg.name||'CloudDrive2'} · ${score(this)}/100</h2>
  <span class="pill ${this.error||alert?'warn':'ok'}">${this.error?l('异常','Error'):mountAlert?l('挂载异常','Mount alert'):alert?l('服务未就绪','Not ready'):v?l('运行正常','Online'):'…'}</span></div>
  <div class="row"><span class="uptime mut">${l('已运行','Uptime')} ${Math.floor(seconds/86400)}d ${Math.floor(seconds/3600)%24}h ${Math.floor(seconds/60)%60}m</span>
  <button ?disabled=${this.busy} @click=${()=>this.poll(true)}>↻ ${l('刷新','Refresh')}</button></div></header>
  <nav>${tabs.map((x,i)=>html`<button class=${this.tab===i?'active':''} @click=${()=>this.change(i)}>${x}</button>`)}</nav>
  ${this.pending?html`<div class="confirm"><strong>${this.pending.label} · ${this.pending.display}</strong><p>${l('此操作会改变服务状态，可能中断正在进行的读写。','Changes service state and may interrupt active transfers.')}</p><button @click=${()=>{this.pending=null;}}>${l('取消','Cancel')}</button><button class="warn" @click=${this.confirm}>${l('确认执行','Confirm')}</button></div>`:''}
  ${this.note?html`<p class="notice">${this.note}</p>`:''}
  ${this.cfg.admin&&!this.canWrite?html`<p class="notice">${l('管理员需取消隐藏路径才能操作指定对象。','Admins must unhide paths before using controls.')}</p>`:''}
  ${this.tab===5?historical(this):this.tab===6?eventsView(this):this.error?html`<p class="notice warn">${this.error}</p>`:!v?'…':[this.overview,this.drives,this.mounts,this.taskList,this.servers][this.tab].call(this)}
  ${faults.map(x=>html`<p class="notice warn">${l('部分数据不可用','Partial data')} · ${x}</p>`)}
  <footer><small>${l('最后更新','Last update')} ${v?time(v.at):'—'}</small>${this.url?html`<a href=${this.url} target="_blank" rel="noopener noreferrer">${l('打开管理后台','Open console')} ↗</a>`:''}</footer></section>`;
  }
}
