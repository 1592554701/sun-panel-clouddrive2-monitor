import {appearance} from '../v2.js';
import {SunPanelPageElement} from '@sun-panel/micro-app';
import {html,css} from 'lit';
import {origin,speed,message,endpoint,address,volumes,connect,spaces,bytes,list} from '../client.js';
import {common,logo,lang,english} from '../ui.js';
import {arrange} from '../monitor.js';
import {card,cardCss,sizes} from '../card.js';
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');
const defaults={theme:'standard',mark:'cloud',idle:'speed',digits:1,repeat:2,delay:1500,name:'CloudDrive2',alpha:0,chart:true,mount:true,capacity:true,tasks:true,alert:true,private:true,files:true,adaptive:true,contrast:'auto',threshold:90,icon:true,seconds:10,style:'speed',radius:14,font:'normal',blur:0,cycle:10,accent:'blue',drives:[]};
const sample={v:{down:34200000,up:5450000,cpu:3.8,mem:333824,uptime:1040000},m:[{9:1},{9:1}],count:{1:2,2:1},clouds:['115','OneDrive','WebDAV'].map((label,index)=>({label,index,total:1000000000000,free:5e11,pct:[68,43,26][index]})),history:Array.from({length:32},(_,i)=>({at:i,up:6+3*Math.sin(i),down:26+8*Math.sin(i*.64)+4*Math.cos(i*1.4)}))};
export class WidgetConfig extends SunPanelPageElement{
  static properties={spCtx:{attribute:false},busy:{state:true},result:{state:true},success:{state:true},draft:{state:true},tab:{state:true},drives:{state:true},liveData:{state:true},report:{state:true},size:{state:true},deleting:{state:true},dirty:{state:true},server:{state:true},clean:{state:true}};
  static styles=[common,cardCss,css`
 section{padding:14px 18px 0;height:100%;display:flex;flex-direction:column;container-type:inline-size}
 main{display:grid;grid-template-columns:132px minmax(0,1fr) minmax(205px,33%);gap:16px;flex:1;min-height:0;padding:12px 0}
 nav,fieldset,aside{overflow:auto;min-width:0;display:flex;flex-direction:column;gap:10px;padding:0 4px;border:0;margin:0}
 nav button{text-align:left;color:var(--mut);background:transparent;font-size:13px;white-space:nowrap}
 nav .sel{color:var(--blue);background:var(--soft);font-weight:700}fieldset>*{flex:none}fieldset>div:not(.split){display:flex;flex-direction:column;gap:10px}
 label{display:block;font-size:13px}input:not([type=checkbox],[type=range]),select{display:block;border:1px solid var(--line);border-radius:9px;padding:8px 10px;width:100%;background:var(--soft);color:inherit;margin-top:4px;font:inherit}
 input[type=range]{display:block;width:100%;margin:7px 0}input{accent-color:#1683f6}
 input[type=checkbox]{appearance:none;margin:0;width:34px;height:20px;border-radius:20px;background:#8f9eb4;cursor:pointer;flex:none}
 input[type=checkbox]:before{content:'';display:block;width:14px;height:14px;margin:3px;background:white;border-radius:50%;transition:transform .15s}input:checked{background:#247afa}input:checked:before{transform:translateX(14px)}
 .primary{color:white;background:#1668eb}footer{margin:0;padding:10px 0;gap:6px;flex:none}footer span{flex:1;text-align:center;font-size:12px}
 .sample{background:linear-gradient(135deg,#3160c5,#61bbda 40%,#5162c4 70%,#172652);border-radius:13px;position:relative;overflow:hidden;align-self:stretch;flex:none}
 .canvas{position:absolute;top:50%;left:50%;transform-origin:center}
 .drive{padding:10px;border:1px solid var(--line);border-radius:12px}.drive button{padding:4px 9px}
 .row.wrap{flex-wrap:wrap}aside>small,fieldset small{display:block}article{padding:10px;background:var(--soft);border-radius:10px}
 .link{padding:5px 9px;font-size:12px}.hidden{display:none!important}
 @container(max-width:655px){main{display:flex;flex-direction:column;overflow:auto;gap:12px}nav{flex-direction:row;position:sticky;top:0;z-index:2;background:var(--bg);flex:none;gap:2px}aside,fieldset{overflow:visible;flex:none}footer span{order:-1;flex-basis:100%}nav button{padding:8px}section{padding:10px}.sample{max-width:460px}footer button{padding:6px 10px}}
 `];
  constructor(){super();this.tab=0;this.report=[];this.drives=[];this.dirty=false;}
  willUpdate(){this.toggleAttribute('night',!!this.spCtx?.darkMode);}
  async onInitialized({widgetInfo}){
    this.info=widgetInfo;this.c=widgetInfo?.config||{};
    this.reset(false);this.busy=true;
    try{this.host=this.c.key?await endpoint(this.spCtx,this.c.key):origin||'';}
    catch{this.host='';}
    this.server=this.host;this.busy=false;
    if(this.c.key)this.probe('load');
  }
  reset(factory){
    this.draft={unit:'auto',...defaults,...(factory?{}:this.c)};
    this.size=this.info?.gridSize||'2x2';this.dirty=factory;this.server=this.host;
    if(factory){this.server=this.host;this.tab=1;}
    const f=this.renderRoot.querySelector('#secret');if(f)f.value='';
    this.result='';this.report=[];this.deleting=false;
  }
  updateDraft(p){if(p.theme==='glass')Object.assign(p,{alpha:42,blur:16,border:true,glow:true});if(p.theme==='dashboard')Object.assign(p,{alpha:0,blur:0,border:true,glow:false});if(p.theme==='minimal')Object.assign(p,{alpha:100,blur:0,border:false});if(p.style==='minimal')p.alpha=100;else if(p.style&&this.draft.style==='minimal'&&this.draft.alpha===100)p.alpha=0;this.draft={...this.draft,...p};this.dirty=true;this.result='';this.deleting=false;}
  async probe(mode){
    if(this.busy)return;
    const l=lang(this.spCtx),user=this.spCtx.api.dataNode.user,old=this.c.key;
    const field=this.renderRoot.querySelector('#secret'),token=field?.value.trim()||'';if(![1,2].includes(this.spCtx.role))return;
    const saving=mode==='save',quiet=mode==='load';
    let temp;
    this.busy=true;this.success=false;this.result=l('正在验证…','Connecting…');
    try{
      const host=address(this.server||'');
      if(!token&&(!old||host!==this.host)){this.tab=0;this.result=l('新地址需要填写令牌','A new address requires a token');return;}
      if(token){
        if(!/^[!-~]{1,4096}$/.test(token)){this.result=l('令牌格式无效','Invalid token format');return;}
        temp='v1'+uid();
        await user.setByKey('credentials','host'+temp,host);
        await user.setByKey('credentials',temp,token);
      }
      const key=temp||old,call=await connect(this.spCtx,key);
      const t=performance.now();
      if(mode==='diagnose'){
        this.report=[];
        for(const m of ['GetSystemInfo','GetRunningInfo','GetAllCloudApis','GetSpaceInfo','GetMountPoints','GetAllTasksCount','GetDownloadFileList','GetUploadFileList','GetCopyTasks','BackupGetAll','GetCloudAPIQps']){
          if(!this.isConnected)break;
          const begin=performance.now();
          let error='',skip=false;
          try{
            if(m==='GetAllCloudApis'){this.drives=[];this.drives=await volumes(call);}
            else if(m==='GetSpaceInfo'){
              const path=this.drives.find(x=>x.path&&!x.locked)?.path;
              if(path)await call(m,path);else skip=true;
            }else await call(m);
          }catch(e){error=message(e,english(this.spCtx));}
          this.report=[...this.report,{m,error,skip,ms:Math.round(performance.now()-begin)}];
        }
        this.success=this.report.every(x=>!x.error);
        this.result=l('只读检测完成','Read-only checks complete')+' · '+this.report.filter(x=>!x.error&&!x.skip).length+'/'+this.report.length;return;
      }
      const v=await call('GetRunningInfo');
      const ms=Math.round(performance.now()-t);
      if(saving){
        const config={...this.draft,key,instance:this.c.instance||uid(),name:this.draft.name.trim()||'CloudDrive2',consoleUrl:this.draft.consoleUrl?address(this.draft.consoleUrl.trim()):'',preferred:''};
        if(this.spCtx.role!==2){config.admin=false;config.guest=false;}
        if(this.c.guest)await user.setByKey('summary','g'+config.instance,{});
        if(!config.guest)for(const k of ['shareSpeed','shareCpu','shareMount','shareSpace','shareCount'])config[k]=false;
        await this.spCtx.api.widget.save({...this.info,background:'transparent',config});
        temp=null;if(field)field.value='';
        this.c=config;this.draft=config;this.host=host;this.dirty=false;this.success=true;this.result=l('已保存','Saved');
        try{
          const index=await user.getByKey('credentials','instances').catch(()=>null)||{};
          index[config.instance]={key,name:config.name};
          await user.setByKey('credentials','instances',index);
          if(old&&old!==key)await this.erase(old);
        }catch{this.result=l('卡片已保存，请核对实例索引并撤销旧令牌','Saved. Verify index and revoke prior token.');}
        return;
      }
      this.liveData={v,history:sample.history};
      try{
        this.drives=await volumes(call);
        if(!quiet){
          const data=await Promise.allSettled([call('GetMountPoints'),call('GetAllTasksCount'),spaces(call,this.drives,()=>this.isConnected)]);
          this.liveData={...this.liveData,m:data[0].value?list(data[0].value):undefined,count:data[1].value};
        }
        this.liveData={...this.liveData,clouds:this.drives};
        if(!this.draft.drives?.length)this.draft={...this.draft,drives:arrange(this.drives,this.draft).map(x=>({id:x.id}))};
      }catch{this.drives=[];}
      this.success=true;
      this.result=l('已连接','Connected')+' · '+ms+' ms · '+bytes(v.mem*1024)+' · ↓ '+speed(v.down);
    }catch(e){this.result=message(e,english(this.spCtx));}
    finally{
      if(temp){try{await this.erase(temp);}catch{this.success=false;this.result=l('清理失败，请撤销临时令牌','Cleanup failed. Revoke temporary token.');}}
      this.busy=false;
    }
  }
  async erase(key){
    const u=this.spCtx.api.dataNode.user;
    await u.setByKey('credentials',key,'');
    if(key.startsWith('v1'))await u.setByKey('credentials','host'+key,'');
  }
  async clearConnection(){
    if(!this.deleting||!this.c?.key||this.busy)return;
    const u=this.spCtx.api.dataNode.user;
    this.busy=true;
    try{
      await this.erase(this.c.key);
      if(this.c.instance){
        if(this.c.guest)await u.setByKey('summary','g'+this.c.instance,{});
        const index=await u.getByKey('credentials','instances').catch(()=>null)||{};
        await this.spCtx.api.localCache.user.del('events'+this.c.instance).catch(()=>{});delete index[this.c.instance];await u.setByKey('credentials','instances',index);
      }
      await this.spCtx.api.widget.save({...this.info,config:{}});
      this.c={};this.host='';this.drives=[];this.liveData=null;this.reset(true);this.tab=0;
    }catch{this.result=lang(this.spCtx)('清理未完成，请在 CD2 撤销令牌','Cleanup incomplete. Revoke token in CD2.');}
    finally{this.busy=false;}
  }
  driveRows(){
    const c=this.draft,l=lang(this.spCtx);
    const vs=arrange(this.drives,c);
    if(!vs.length)return html`<small>${l('测试连接后可为每块云盘设置别名、顺序和阈值。','Test the connection to list drives.')}</small>`;
    const items=vs.map(x=>c.drives.find(y=>y.id===x.id)||{id:x.id});
    const set=(i,p)=>{items[i]={...items[i],...p};this.updateDraft({drives:[...items]});};
    const move=(i,j)=>{[items[i],items[j]]=[items[j],items[i]];this.updateDraft({drives:[...items]});};
    return vs.map((x,i)=>html`<div class="drive"><div class="split"><b style="color:${x.color}">${i+1} · ${x.label}</b><div class="row"><button ?disabled=${!i} @click=${()=>move(i,i-1)}>↑</button><button ?disabled=${i===vs.length-1} @click=${()=>move(i,i+1)}>↓</button></div></div>
  <input aria-label="Alias" maxlength="24" placeholder=${l('自定义别名','Alias')} .value=${items[i].alias||''} @input=${e=>set(i,{alias:e.target.value})}>
  <label class="split">${l('提醒阈值','Alert')} ${x.threshold}%<input style="width:45%" type="range" min="1" max="100" .value=${String(x.threshold)} @input=${e=>set(i,{limit:+e.target.value})}></label>
  <label class="split">${l('首页展示','On card')}<input type="checkbox" .checked=${!x.hide} @change=${e=>set(i,{hide:!e.target.checked})}></label>
  <label class="split">${l('计入总容量','Include in total')}<input type="checkbox" .checked=${!x.skipTotal} @change=${e=>set(i,{skipTotal:!e.target.checked})}></label>
  </div>`);
  }
  exportData(data){
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='cd2-monitor.json';a.click();this.spCtx.api.timer.setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  layoutTools(){
    const l=lang(this.spCtx),order=this.draft.order||['rates','chart','base','tasks'];
    const available={rates:l('速度','Rates'),chart:l('曲线','Trend'),base:l('云盘与挂载','Drives'),tasks:l('任务','Tasks'),health:l('评分','Score'),system:l('资源','Resources')};
    const move=(i,j)=>{const next=[...order];next.splice(j,0,...next.splice(i,1));this.updateDraft({order:next});};
    const use=async f=>{try{const value=appearance(await f());if(!Object.keys(value).length)throw Error();this.updateDraft(value);}catch{this.result=l('没有有效预设','No valid preset');}};
    return html`<small>${l('标准模式最多四行，拖动或用箭头排序。','Standard view · drag or move up to four rows.')}</small>
 ${order.map((k,i)=>html`<article draggable="true" @dragstart=${()=>{this.drag=i;}} @dragover=${e=>e.preventDefault()} @drop=${()=>{if(Number.isInteger(this.drag))move(this.drag,i);this.drag=null;}} class="split">${available[k]}<div><button ?disabled=${!i} @click=${()=>move(i,i-1)}>↑</button><button ?disabled=${i===order.length-1} @click=${()=>move(i,i+1)}>↓</button><button ?disabled=${order.length===1} @click=${()=>this.updateDraft({order:order.filter(x=>x!==k)})}>×</button></div></article>`)}
 ${order.length<4?Object.keys(available).filter(k=>!order.includes(k)).map(k=>html`<button @click=${()=>this.updateDraft({order:[...order,k]})}>+ ${available[k]}</button>`):''}
 <button @click=${()=>this.exportData(appearance(this.draft))}>${l('导出外观','Export appearance')}</button>
 <label>${l('导入外观','Import appearance')}<input type="file" accept=".json" @change=${e=>use(async()=>{const f=e.target.files[0];if(f.size>16384)throw Error();return JSON.parse(await f.text());})}></label>
 ${[1,2,3].map(n=>html`<div class="split">${n}<button @click=${async()=>{try{await this.spCtx.api.dataNode.user.setByKey('credentials','preset'+n,appearance(this.draft));this.result=l('预设已保存','Preset saved');}catch{this.result='Error';}}}>${l('存为预设','Save preset')}</button><button @click=${()=>use(()=>this.spCtx.api.dataNode.user.getByKey('credentials','preset'+n))}>${l('应用','Apply')}</button></div>`)}
 `;
  }
  render(){
    if(!this.draft)return html`<section>…</section>`;
    const l=lang(this.spCtx),c=this.draft;
    const toggle=(k,z,e)=>html`<label class="split">${l(z,e)}<input type="checkbox" .checked=${!!c[k]} @change=${ev=>this.updateDraft({[k]:ev.target.checked})}></label>`;
    const range=(k,z,e,min,max,unit)=>html`<label>${l(z,e)} · <b class="blue">${c[k]}${unit}</b><input aria-label=${l(z,e)} type="range" min=${min} max=${max} .value=${String(c[k])} @input=${ev=>this.updateDraft({[k]:+ev.target.value})}></label>`;
    const select=(k,z,e,opts)=>html`<label>${l(z,e)}<select @change=${ev=>this.updateDraft({[k]:ev.target.value})}>${opts.map(([id,zh,en])=>html`<option value=${id} ?selected=${c[k]===id}>${l(zh,en)}</option>`)}</select></label>`;
    const tabs=[l('服务连接','Connection'),l('卡片外观','Appearance'),l('云盘设置','Drives'),l('监控设置','Monitoring'),l('异常提醒','Alerts'),l('隐私与访客','Privacy'),l('高级设置','Advanced'),l('连接诊断','Diagnostics'),l('编排与预设','Layout & presets')];
    const [w,h]=sizes[this.size]||sizes['2x2'],scale=Math.min(1,190/w);
    return html`<section>
  <header class="split"><div class="row">${logo}<b>CloudDrive2 Monitor</b><small>1.0.0</small></div>${this.dirty?html`<small class="warn">${l('未保存','Unsaved')}</small>`:''}</header>
  <main><nav>${tabs.map((s,i)=>html`<button class=${i===this.tab?'sel':''} @click=${()=>{this.deleting=false;this.tab=i;this.renderRoot.querySelector('fieldset').scrollTop=0;}}>${s}</button>`)}</nav>
  <fieldset ?disabled=${this.busy}>${!this.c.key?html`<article>${l('首次配置 · ① 填写连接 → ② 只读诊断 → ③ 选择外观并保存','Setup · Connect → Check permissions → Choose style and save')}<button @click=${()=>{this.tab=this.tab===0?7:this.tab===7?1:0;}}>→</button></article>`:''}<h3>${tabs[this.tab]}</h3>
  <div class=${this.tab===0?'':'hidden'}>
  <label>${l('显示名称','Name')}<input maxlength="32" .value=${c.name} @input=${e=>this.updateDraft({name:e.target.value})}></label>
  <label>${l('服务地址','Server URL')}<input placeholder="https://cd2.example.com" .value=${this.server||''} @input=${e=>{this.server=e.target.value;this.draft={...this.draft,drives:[],admin:false,guest:false};this.dirty=true;this.drives=[];this.liveData=null;this.result='';this.renderRoot.querySelector('#secret').value='';}}></label>
  <small>${l('请在联网权限中添加可信主机。HTTP 仅限可信内网。','Allow a trusted host. Use HTTP only on trusted LANs.')}</small>
  <label>API Token<input type="password" id="secret" autocomplete="new-password" @input=${()=>{this.dirty=true;this.result='';}} placeholder=${this.c.key?l('留空沿用，填写可更换','Blank keeps current token'):l('输入只读令牌','Read-only token')}></label>
  <small>${l('凭据由私有数据节点保存。更换地址后需重新填写令牌。','Private user node. Enter a new token after changing servers.')}</small>
  <label>${l('管理后台地址（可选）','Console URL (optional)')}<input .value=${c.consoleUrl||''} @input=${e=>this.updateDraft({consoleUrl:e.target.value})}></label></div>
  ${this.tab===1?html`${select('theme','视觉主题','Theme',[['standard','标准','Standard'],['glass','玻璃','Glass'],['minimal','极简','Minimal'],['dashboard','仪表盘','Dashboard']])}${select('style','展示风格','Style',[['speed','标准监控','Standard'],['minimal','极简透明','Minimal'],['space','云盘容量','Storage'],['system','NAS 资源','Resources'],['media','媒体读取','Media']])}
  ${range('alpha','背景透明度','Transparency',0,100,'%')}${range('blur','毛玻璃模糊','Blur',0,32,' px')}${range('radius','圆角','Radius',0,32,' px')}
  ${select('accent','强调色','Accent',[['blue','云蓝','Blue'],['aqua','青绿','Teal'],['purple','紫罗兰','Violet'],['orange','日落橙','Sunset']])}
  ${select('font','字号','Text size',[['small','紧凑','Compact'],['normal','标准','Normal'],['large','大号','Large']])}
  ${select('contrast','文字对比度','Contrast',[['auto','自动','Auto'],['theme','跟随主题','Theme'],['white','白色阴影','White with shadow']])}
  ${select('mark','图标','Icon',[['cloud','云','Cloud'],['disk','磁盘','Disk'],['pulse','脉冲','Pulse']])}
${['downColor','upColor'].map((key,i)=>html`<label>${i?l('上传颜色','Upload HEX'):l('下载颜色','Download HEX')}<input maxlength="7" placeholder="#168BFC" .value=${c[key]||''} @input=${e=>this.updateDraft({[key]:e.target.value})}></label>`)}
<label>${l('下载标签','Download label')}<input maxlength="6" .value=${c.downLabel||''} @input=${e=>this.updateDraft({downLabel:e.target.value})}></label><label>${l('上传标签','Upload label')}<input maxlength="6" .value=${c.upLabel||''} @input=${e=>this.updateDraft({upLabel:e.target.value})}></label>${toggle('glow','悬停光影','Hover glow')}${toggle('border','细边框','Border')}${toggle('icon','显示云朵图标','Cloud icon')}${toggle('onlyIcon','迷你卡片仅图标','Icon only on mini')}`:''}
  ${this.tab===2?html`${toggle('rings','环形容量指示','Usage rings')}${toggle('rotate','自动轮播','Rotate drives')}${c.rotate?range('cycle','轮播间隔','Rotate every',5,60,' s'):''}${this.driveRows()}`:''}
  ${this.tab===3?html`${range('seconds','首页刷新间隔','Refresh',5,60,' s')}${select('unit','容量单位','Storage unit',[['auto','自动','Auto'],['GB','GB','GB'],['TB','TB','TB']])}${toggle('bits','网速显示为 Mbps','Show Mbps')}${range('digits','小数位','Decimals',0,2,'')}${select('idle','空闲显示','Idle display',[['speed','保持当前','Keep'],['space','容量','Capacity'],['system','资源','Resources']])}${toggle('adaptive','空闲时降低刷新频率','Adaptive polling')}${toggle('chart','显示趋势','Trend')}${toggle('mount','挂载状态','Mounts')}${toggle('capacity','云盘容量','Capacity')}${toggle('tasks','任务统计','Task counts')}`:''}
  ${this.tab===4?html`${toggle('alert','卡片异常提醒','Card alerts')}${range('repeat','连续异常次数','Consecutive failures',1,6,'')}${range('delay','延迟阈值','Latency',100,5000,' ms')}${range('threshold','默认容量阈值','Usage limit',1,100,'%')}<small>${l('挂载掉线时自动切换提醒，恢复后显示一分钟。仅在面板运行时检测。','Card alerts show mount changes while the panel is active.')}</small>`:''}
  ${this.tab===5?html`${toggle('private','隐藏账号昵称','Hide account names')}${toggle('files','隐藏文件名及路径','Hide files and paths')}
  ${this.spCtx.role===2?html`${toggle('guest','允许访客查看状态摘要','Guest summary')}${c.guest?html`<small>${l('勾选项会写入公开节点。仅管理员打开首页时更新。','Selected metrics go to a public node while the admin dashboard is open.')}</small>
  ${toggle('shareSpeed','上下行速度','Transfer speeds')}${toggle('shareCpu','CPU 和内存','CPU and memory')}${toggle('shareCount','云盘数量','Drive count')}${toggle('shareSpace','总容量与已用','Total and used')}${toggle('shareMount','挂载数量','Mount counts')}`:''}`:''}`:''}
  ${this.tab===6?html`${this.spCtx.role===2?toggle('admin','允许挂载及上传管理','Allow mount and upload controls'):''}
  <small>${l('必须是管理员、关闭路径隐藏、具有对应令牌权限并逐次确认。','Requires admin, visible paths, permissions and confirmation.')}</small>
  <button @click=${()=>this.reset(true)}>${l('恢复显示默认值','Reset preferences')}</button>
  ${this.c.key?html`<button class="warn" @click=${()=>{if(this.deleting)this.clearConnection();else this.deleting=true;}}>${this.deleting?l('再次点击清除连接与凭据','Confirm clearing credentials'):l('移除实例及私有凭据','Remove connection')}</button>`:''}
  <article>1.0.0 · ${l('主题与预设、媒体识别、历史统计、健康事件、主题标题。','Themes, presets, media, history and health events.')}</article>`:''}
  ${this.tab===7?html`<small>Sun-Panel SDK 1.0.19 · gRPC-Web Text</small>${this.report.length?html`<small>${l('系统与网络','Network')} ${this.report[0]?.error?'—':'✓'} · Token ${this.report[1]&&!this.report[1].error?'✓':'—'}</small>`:''}<button @click=${()=>this.probe('diagnose')}>${l('运行只读诊断','Run read-only checks')}</button>
  <button @click=${()=>this.exportData(this.report.map(r=>({rpc:r.m,ms:r.ms,state:r.skip?'skip':r.error?'error':'ok'})))}>${l('导出脱敏诊断','Export diagnostics')}</button>${this.report.map(r=>html`<article><b>${r.m}</b><small class=${r.error?'warn':'ok'}>${r.error||(r.skip?'—':'✓ '+r.ms+' ms')}</small></article>`)}
  <small>${l('未探测写权限，不发送修改指令。','No write permissions probed.')}</small>`:''}
${this.tab===8?this.layoutTools():''}
  </fieldset>
  <aside><b>${l('卡片预览','Preview')}</b><select aria-label="Preview size" @change=${e=>{this.size=e.target.value;}}>${Object.keys(sizes).map(id=>html`<option ?selected=${this.size===id}>${id}</option>`)}</select>
  <div class="sample" style="height:${h*scale+30}px"><div class="canvas" style="width:${w}px;height:${h}px;transform:translate(-50%,-50%) scale(${scale})">${card({...sample,...this.liveData,spCtx:this.spCtx,cfg:c},c,this.size,()=>{})}</div></div>
  <small>${l('趋势为示例，测试连接后预览容量。尺寸在面板中设置。','Sample trend. Test to load storage. Resize in Sun-Panel.')}</small>
  </aside></main>
  <footer><button ?disabled=${this.busy} @click=${()=>this.probe('test')}>${l('测试连接','Test')}</button>
  <span role="status" class=${this.success?'ok':'warn'}>${this.result}</span>
  <button ?disabled=${this.busy} @click=${()=>this.reset(false)}>${l('取消修改','Revert')}</button>
  <button class="primary" ?disabled=${this.busy} @click=${()=>this.probe('save')}>${l('保存设置','Save')}</button></footer></section>`;
  }
}
