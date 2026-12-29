import {html,svg,css} from 'lit';
import {sample,attach} from './v2.js';
import {health,record} from './monitor.js';
import {message,connect} from './client.js';
export function english(ctx){return /^en/i.test(ctx?.language||'');}
const traditional=Object.fromEntries(Array.from('云盘设传输览络与备读写务连发进历开关载测间显变动户号称时间图态统计异常见数个选项级错误权实试诊断优应对认删记录归总阵隐私线额换签启间转存仅频进度页面标签检查动预视览机访问态延迟清头据为后顶细节贸运输复网类达监验证节导出组渲染调节图标').map((x,i)=>[x,'雲盤設傳輸覽絡與備讀寫務連發進歷開關載測間顯變動戶號稱時間圖態統計異常見數個選項級錯誤權實試診斷優應對認刪記錄歸總陣隱私線額換簽啟間轉存僅頻進度頁面標籤檢查動預視覽機訪問態延遲清頭據為後頂細節貨運輸復網類達監驗證節導出組渲染調節圖標'[i]]));
export function lang(ctx){return (zh,en)=>english(ctx)?en:/tw|hk|hant/i.test(ctx?.language||'')?Array.from(zh,ch=>traditional[ch]||ch).join(''):zh;}
export function bg(d,t=0){return 'rgba('+(d?'17,33,54':'255,255,255')+','+(100-Math.max(0,Math.min(100,Number(t)||0)))/100+')';}
export const logo=html`<svg viewBox="0 0 48 48" width="26" height="26" aria-hidden="true"><defs><linearGradient id="sky" x1="0" y1="0" x2="1" y2=".65"><stop stop-color="#19dcdb"/><stop offset=".62" stop-color="#198ffc"/><stop offset="1" stop-color="#304bed"/></linearGradient><linearGradient id="sea" x1="0" y1="1" x2=".9" y2="0"><stop stop-color="#2852e9"/><stop offset=".45" stop-color="#168bfc"/><stop offset="1" stop-color="#1ae2cd"/></linearGradient></defs><path fill="url(#sky)" d="M4 36C-2 30 0 18 10 16C14 2 34 2 38 17C45 18 49 25 47 31C44 23 36 21 27 26L16 32C11 35 8 36 4 36Z"/><path fill="url(#sea)" d="M6 38C14 39 24 30 32 27C39 24 46 29 45 35C43 39 40 41 35 41H14C11 41 8 40 6 38Z"/><path fill="#ffffff" fill-opacity=".18" d="M1 27C7 20 15 19 23 22L30 25C22 29 13 36 4 36C2 34 1 31 1 27Z"/></svg>`;
export const palette=['var(--blue)','var(--green)','#9885fa','#f5a248'];
export const common=css`
:host{display:block;height:100%;width:100%;font:14px/1.5 "Segoe UI","Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums;overflow:auto;--fg:#152541;--mut:#526784;--blue:#1067ec;--green:#00846d;--line:#dce6f2;--bg:white;--soft:#f1f6fd;--warn:#b3540e;color:var(--fg)}
:host([night]){color-scheme:dark;--fg:#eef6ff;--mut:#a3b9d6;--blue:#62b8ff;--green:#37e2ba;--line:#314761;--bg:#112136;--soft:#192e47;--warn:#ffbd76}
*{box-sizing:border-box}button,input,select,a{font:inherit;color:inherit}button,a{cursor:pointer;border:none;border-radius:9px;background:var(--soft);color:var(--blue);padding:8px 14px;text-decoration:none}button:hover,a:hover{filter:brightness(.94)}button:disabled{opacity:.55;cursor:wait}
.row,.split{display:flex;align-items:center;gap:9px}.split{justify-content:space-between}.mut,small{color:var(--mut)}.ok{color:var(--green)}.warn{color:var(--warn)}.blue{color:var(--blue)}.cut{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.track{height:7px;background:var(--line);border-radius:5px;overflow:hidden}.track i{display:block;height:100%;border-radius:5px}.pill{font-size:12px;font-weight:600;border-radius:20px;padding:4px 10px;background:color-mix(in srgb,currentColor 10%,transparent);white-space:nowrap}
section{min-height:100%;padding:22px;background:var(--bg)}h2,h3,p{margin:0}h2{font-size:19px}h3{font-size:16px}footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:20px;padding-top:16px;border-top:1px solid var(--line)}
@media(max-width:520px){section{padding:13px}h2{font-size:16px}}
`;
export function bar(x){return html`<div class="track"><i style="width:${x.pct??0}%;background:${palette[(x.index||0)%4]}"></i></div>`;}
export function graph(h){
  const m=Math.max(1,...h.flatMap(v=>[v.up,v.down]));
  const lo=h[0]?.at,dt=Math.max(1,h.at(-1)?.at-lo);
  return html`<svg width="100%" height="100%" viewBox="0 0 400 100" preserveAspectRatio="none" aria-label="Download / Upload">
 <defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#388cff" stop-opacity=".26"/><stop offset="1" stop-color="#388cff" stop-opacity="0"/></linearGradient></defs>
 ${[5,35,65,95].map(y=>svg`<path d="M0 ${y}H400" stroke="var(--line)" vector-effect="non-scaling-stroke"/>`)}
 ${['down','up'].map((k,j)=>{
    const line=h.map((v,i)=>{
      const x=(v.at-lo)/dt*400,y=95-v[k]*86/m;
      if(!i||v.gap)return 'M'+x+' '+y;
      const mid=(x+(h[i-1].at-lo)/dt*400)/2;
      return 'C'+mid+' '+(95-h[i-1][k]*86/m)+' '+mid+' '+y+' '+x+' '+y;
    }).join(' ');
    return svg`${!j&&h.length>1&&!h.some(x=>x.gap)?svg`<path d="${line}V100H0Z" fill="url(#area)"/>`:''}<path d="${line}" stroke="${palette[j]}" stroke-width="2" stroke-linejoin="round" fill="none" vector-effect="non-scaling-stroke"/>`;
  })}</svg>`;
}
export const live=Base=>class extends Base{
  static properties={spCtx:{attribute:false},v:{state:true},error:{state:true},m:{state:true},clouds:{state:true},count:{state:true},system:{state:true},faults:{state:true},busy:{state:true}};
  constructor(){super();this.history=[];this.faults={};this.cfg={};this.generation=0;this.timeline=[];this.events=[];this.watch={};}
  willUpdate(){this.toggleAttribute('night',!!this.spCtx?.darkMode);}
  stop(){this.generation++;if(this.timer!=null)this.spCtx.api.timer.clearTimeout(this.timer);this.timer=null;}
  disconnectedCallback(){this.stop();super.disconnectedCallback();}
  connectedCallback(){super.connectedCallback();if(this.started)this.start(this.cfg);}
  start(c={},history=[]){
    this.stop();this.started=true;if(this.cfg.key!==c.key&&!this.detail){this.timeline=[];this.events=[];this.watch={};this.ledger=null;}this.cfg=c;attach(this);this.history=history;this.session=undefined;this.health=null;this.v=this.system=this.m=this.clouds=this.count=this.error=null;this.faults={};this.busy=false;this.due={};this.call=null;this.fails=0;
    this.poll();
  }
  async poll(force=false){
    if(this.busy||!this.isConnected)return;
    if(this.timer!=null)this.spCtx.api.timer.clearTimeout(this.timer);
    const seq=this.generation,alive=()=>this.generation===seq&&this.isConnected;
    let sec=this.detail?3:([5,10,30,60].includes(this.cfg.seconds)?this.cfg.seconds:10);
    if(this.spCtx.role===0&&this.guestView){await this.guestView(seq);return;}
    if(!this.cfg.key||![1,2].includes(this.spCtx.role)){
      this.error=lang(this.spCtx)(this.cfg.key?'登录后查看':'请配置小部件',this.cfg.key?'Sign in':'Configure widget');return;
    }
    this.busy=true;
    try{
      if(document.hidden&&!force)return;
      const source=this.call||await connect(this.spCtx,this.cfg.key,false,true);const call=(m,a)=>source(m,a,force);
      if(!alive())return;
      this.call=source;
      const before=performance.now();const v=await call('GetRunningInfo');
      if(!alive())return;
      this.latency=Math.round(performance.now()-before);this.v={...v,at:Date.now()};this.error='';this.fails=0;
      record(this,this.v);
      if(!this.detail&&this.cfg.adaptive!==false&&!v.down&&!v.up&&this.history.length>=4&&this.history.slice(-4).every(a=>!a.up&&!a.down))sec=Math.min(60,sec*2);
      const load=async(k,ttl,fn)=>{
        if(!force&&this.due[k]>Date.now())return;
        try{
          const val=await fn();
          if(!alive())return;
          if(k==='m')this.health=health(this.health,val);
          this[k]=k==='system'?{ready:!!val[3],problem:!!val[5],login:!!val[1]}:val;this.faults={...this.faults,[k]:''};this.due[k]=Date.now()+ttl*1000;
        }catch(e){
          if(!alive())return;
          this[k]=null;this.faults={...this.faults,[k]:message(e,english(this.spCtx))};this.due[k]=Date.now()+30000;
        }
      };
      await Promise.all([load('system',60,()=>call('GetSystemInfo')),this.more(call,load,alive)]);
    }catch(e){if(alive()){this.error=message(e,english(this.spCtx));this.fails++;}}
    finally{if(alive()){this.busy=false;if(!document.hidden)sample(this);this.afterSample?.();this.timer=this.spCtx.api.timer.setTimeout(()=>this.poll(),Math.min(120,sec*2**Math.min(6,this.fails))*1000);}}
  }
};

