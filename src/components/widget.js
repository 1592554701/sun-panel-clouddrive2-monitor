import {SunPanelWidgetElement} from '@sun-panel/micro-app';
import {css,html} from 'lit';
import {speed,list,volumes,spaces,bytes} from '../client.js';
import {live,lang,common,logo,bg} from '../ui.js';
import {summary,arrange} from '../monitor.js';
import {card,cardCss} from '../card.js';
export class Widget extends live(SunPanelWidgetElement){
  static properties={rotation:{state:true},guest:{state:true}};
  static styles=[common,cardCss,css`:host{overflow:hidden;background:transparent}.public{height:100%;padding:7%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:12px;text-align:center;border-radius:14px}`];
  onInitialized(){this.start(this.spCtx.widgetInfo?.config||{});}
  onWidgetInfoChanged(info){this.start(info?.config||{});}
  stop(){super.stop();if(this.rotateId!=null)this.spCtx.api.timer.clearInterval(this.rotateId);this.rotateId=null;}
  start(c={}){
    this.guest=null;this.rotation=0;this.sharedAt=0;
    super.start(c);
    if((c.rotate||c.style==='media')&&this.spCtx.role)this.rotateId=this.spCtx.api.timer.setInterval(()=>{if(!document.hidden)this.rotation++;},Math.max(5,Number(c.cycle)||10)*1000);
  }
  async guestView(seq){
    const c=this.cfg;
    if(!c.guest||!c.instance)return;
    let data;
    try{data=await this.spCtx.api.dataNode.user.getByKey('summary','g'+c.instance);}catch{data=null;}
    if(seq!==this.generation)return;
    this.guest=data;
    this.timer=this.spCtx.api.timer.setTimeout(()=>this.guestView(seq),30000);
  }
  afterSample(){
    const c=this.cfg;
    if(!c.guest||!c.instance||this.spCtx.role!==2||document.hidden||Date.now()-this.sharedAt<25000)return;
    this.sharedAt=Date.now();
    const data=summary(c,this.error?null:this.v,this.clouds,this.m);
    this.spCtx.api.dataNode.user.setByKey('summary','g'+c.instance,data).catch(()=>{this.sharedAt=0;});
  }
  async more(call,load,alive){
    const c=this.cfg,size=this.spCtx.widgetInfo.gridSize;
    const big=['2x4','2x2','4x4'].includes(size);
    const jobs=[];
    if(c.style==='media')jobs.push(load('reading',5,async()=>list(await call('GetDownloadFileList'),4)));
    if(c.mount!==false||c.shareMount)jobs.push(load('m',30,async()=>list(await call('GetMountPoints'))));
    if(big&&c.tasks!==false)jobs.push(load('count',10,()=>call('GetAllTasksCount')));
    if(big||c.style==='space'||c.shareCount||c.shareSpace){jobs.push(load('clouds',c.capacity===false?60:300,async()=>{
      const vs=arrange(await volumes(call),c);
      if(c.capacity!==false||c.shareSpace)await spaces(call,vs,alive);
      return vs;
    }));}
    await Promise.all(jobs);
  }
  open(){
    if(!this.cfg.key||!this.spCtx.role)return;
    this.spCtx.api.window.open({componentName:'cd2-detail',title:this.cfg.name||'CloudDrive2',windowConfig:{width:920,height:670,headerTextColor:'#000000',headerTextColorDark:'#ffffff',background:'#ffffff',backgroundDark:'#112136'},customParam:{cfg:this.cfg,history:this.history,session:this.session,health:this.health,timeline:this.timeline,events:this.events}});
  }
  render(){
    const ctx=this.spCtx;
    if(!ctx)return '';
    if(ctx.role===0){
      const c=this.cfg,g=this.guest,l=lang(ctx);
      const ok=c.guest&&g?.at&&Date.now()-g.at<150000;
      return html`<div class="public" style="background:${bg(ctx.darkMode,c.alpha)}">${logo}${!ok?l('登录后查看','Sign in'):html`<b>${g.online?l('在线','Online'):l('不可用','Offline')}</b>
   ${c.shareSpeed&&g.down!=null?'↓ '+speed(g.down)+' ↑ '+speed(g.up):''}
   ${c.shareCount&&g.count!=null?l('云盘 ','Drives ')+g.count:''}
   ${c.shareSpace&&g.space?bytes(g.space.used)+' / '+bytes(g.space.total):''}
   ${c.shareCpu&&g.cpu!=null?'CPU '+g.cpu.toFixed(1)+'% · '+bytes(g.mem*1024):''}
   ${c.shareMount&&g.mounts?l('挂载 ','Mounts ')+g.mounts.join('/'):''}
   <small>${new Date(g.at).toLocaleTimeString()}</small>`}</div>`;
    }
    return card(this,this.cfg,ctx.widgetInfo?.gridSize,this.open.bind(this));
  }
}
