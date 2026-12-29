import {media,score} from './v2.js';
import {str} from './client.js';
import {html,css} from 'lit';
import {logo,graph,bg,lang} from './ui.js';
import {speed,bytes} from './client.js';
import {arrange} from './monitor.js';
export const sizes={'1x1':[84,84],'2x1':[182,84],'1x2':[84,182],'2x2':[182,182],'2x4':[378,182],'4x4':[378,378],'1xfull':[580,84]};
export const cardCss=css`
.cd{container-type:size;position:relative;height:100%;width:100%}
.cd .surface{display:flex;flex-direction:column;gap:3px;justify-content:space-between;width:100%;height:100%;padding:min(5.6cqw,6cqh,15px);color:var(--ink);overflow:hidden;text-align:left;font-size:clamp(10px,6.42cqw,14px);line-height:1.3;cursor:pointer}
.cd b,.cd strong{font-weight:650}.cd .surface:hover{filter:none}.cd .head,.cd .tileRow,.cd .legs,.cd .rates,.cd .base{display:flex;align-items:center;gap:5px;justify-content:space-between;width:100%;min-width:0}
.cd .head svg{width:clamp(14px,9.4cqw,20px);height:auto;flex:none}
.cd .head strong{flex:1}.cd .bulb{display:inline-block;width:6px;height:6px;background:currentColor;border-radius:50%;animation:breathe 3.2s ease-in-out infinite}
.cd .light{display:flex;align-items:center;gap:4px;font-size:.9em}.cd .light.good{color:var(--green)}.cd .light.bad{color:#fa6558}.cd .light.pending{color:var(--warn)}
.cd .legs{flex:1;min-height:0;align-items:stretch;gap:7%}
.cd .leg{flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:4px;min-width:0;overflow:hidden}
.cd .leg+.leg{border-left:1px solid color-mix(in srgb,currentColor 19%,transparent);padding-left:5%}
.cd .rates>div{min-width:0;flex:1;white-space:nowrap}.cd .rates b{font-size:clamp(13px,min(9cqw,10cqh),24px);display:inline-block;animation:rateIn .36s ease}.cd small{color:inherit;font-size:.81em;opacity:.87}
.cd .curve{width:100%;height:29%;min-height:14px}.cd .base{font-size:.95em;white-space:nowrap;border-top:1px solid color-mix(in srgb,currentColor 15%,transparent);padding-top:5px}
.cd .quota{min-width:0}.cd .track{margin-top:4px;height:5px}.cd .quota i{transition:width .4s ease}.cd .dot{display:inline-block;width:7px;height:7px;border-radius:50%;flex:none}
.cd .solo{align-items:center;justify-content:center;gap:7%;text-align:center}.cd .solo svg{width:40%;height:auto}.cd .solo .light{position:absolute;top:10%;right:10%}.cd .solo strong{max-width:100%;font-size:clamp(9px,11cqw,15px)}
.cd .strip .rates b{font-size:clamp(12px,7.4cqw,17px)}.cd .strip .rates>div:last-child{text-align:right}
.cd .full{flex-direction:row;align-items:center;gap:4%;padding:0 2.5%}.cd .full .head{width:25%}.cd .full .curve{height:52%;width:26%}.cd .full .rates{width:30%}.cd .full .rates b{font-size:1.1em}
.cd .broad .rates b{font-size:clamp(13px,4.7cqw,22px)}.cd .broad .rates small{font-size:.71em}.cd .broad .rates>div:last-child{text-align:right}.cd .curve svg{display:block}.cd .tall .rates{flex-direction:column;align-items:flex-start;gap:7px}.cd .tall .head .light{position:absolute;right:8%;top:6%}.cd .tall .head{justify-content:center;flex-wrap:wrap}.cd .tall .head strong{flex-basis:100%;text-align:center}.cd .tall .head svg{width:24px}
.cd .square .lower{height:40%;border-top:1px solid var(--line);display:flex;flex-direction:column;justify-content:space-evenly}
.cd .alert{color:var(--warn);font-size:.94em}.cd .solid{--green:#3ff1cc;--blue:#7ecbff;--warn:#ffd077;--ink:white;text-shadow:0 1px 3px #000,0 0 6px #0009}
.cd .surface{transition:box-shadow .25s}.cd .glow:hover{box-shadow:inset 0 0 20px #36aaff66}.cd .dash .leg{gap:1px}.cd .dash .rates b{font-size:1.17em}.cd .cdmark{color:var(--blue);font-size:1.35em}.cd .ring{width:15px;height:15px;border-radius:100%;mask:radial-gradient(transparent 44%,black 47%)}@keyframes rateIn{from{opacity:.5;transform:translateY(2px)}to{opacity:1;transform:none}}
@keyframes breathe{50%{box-shadow:0 0 0 3px color-mix(in srgb,currentColor 16%,transparent)}}
@container(max-width:165px){.cd .light em{display:none}.cd .head svg{max-width:15px}.cd .rates b{font-size:12px}}
@container(max-height:160px){.cd .taskLine,.cd .rateLabel{display:none}.cd .tall .head svg{display:none}}
@container(max-width:485px){.cd .full .curve,.cd .full .light em{display:none}.cd .full .head{width:33%}.cd .full .rates{width:45%}.cd .full .rates b{font-size:.94em}}
@container(max-width:360px){.cd .full .extra{display:none}.cd .full .head{width:41%}.cd .full .rates{width:55%}.cd .full{font-size:11px}}
@media(prefers-reduced-motion:reduce){.cd *{animation:none!important;transition:none!important}}
`;
export function card(o,c,s,action){
  const ctx=o.spCtx,d=ctx?.darkMode,l=lang(ctx),v=o.v;
  const mini=s==='1x1',short=s==='2x1',tall=s==='1x2',full=s==='1xfull',large=s==='4x4',wide=s==='2x4'||large;
  const m=o.m,mounted=m?.filter(x=>x[9]).length;
  const drives=arrange(o.clouds||[],c,true),offset=c.rotate&&drives.length?(o.rotation||0)%drives.length:0;
  const disks=[...drives.slice(offset),...drives.slice(0,offset)];
  const issue=o.system&&(!o.system.ready||!o.system.login||o.system.problem);
  const mountBad=mounted<m?.length;
  const quota=drives.find(x=>x.pct>=x.threshold);
  const warn=c.alert===false?'':mountBad?l('挂载异常','Mount alert')+' '+mounted+'/'+m.length:quota?quota.display+' '+quota.pct+'%':drives.some(x=>x.locked)?l('云盘锁定','Locked drive'):o.health?.recovered&&Date.now()-o.health.recovered<60000?l('挂载已恢复','Mount restored'):'';
  const status=o.error?l('异常','Error'):!v?'…':issue?l('未就绪','Not ready'):warn||Object.values(o.faults||{}).some(Boolean)?l('注意','Alert'):l('在线','Online');
  const light=html`<span class="light ${o.error?'bad':status===l('在线','Online')?'good':'pending'}"><i class="bulb"></i>${mini||tall?'':html`<em style="font-style:normal">${status}${c.alert!==false&&o.events?.[0]?.seconds==null&&o.events?.length&&Date.now()-o.events[0].at<300000?' !':''}</em>`}</span>`;
  const name=c.name||'CloudDrive2',ico=c.icon===false?'':c.mark==='disk'||c.mark==='pulse'?html`<b class="cdmark">${c.mark==='disk'?'▤':'∿'}</b>`:logo;
  const head=html`<div class="head">${ico}<strong class="cut">${name}</strong>${light}</div>`;
  const mode=v&&!v.up&&!v.down&&c.idle&&c.idle!=='speed'?c.idle:c.style;
  const minimal=c.style==='minimal'||c.theme==='minimal',alpha=c.alpha??0,blur=Math.min(32,+c.blur||0);
  const fg=c.contrast==='white'||(c.contrast!=='theme'&&alpha>55);
  const accent={orange:'#f08b22',purple:'#ac84ff',aqua:'#16bdce'}[c.accent];
  const dim=(n,def,max)=>Number.isFinite(n)?Math.min(max,Math.max(0,n)):def;
  const style=(/^#[a-f0-9]{6}$/i.test(c.downColor)?'--blue:'+c.downColor+';':'')+(/^#[a-f0-9]{6}$/i.test(c.upColor)?'--green:'+c.upColor+';':'')+'background:'+bg(d,alpha)+';--ink:'+(fg?'#fff':'var(--fg)')+';border-radius:'+dim(c.radius,14,40)+'px;backdrop-filter:blur('+blur+'px);border:'+(c.border?'1px solid #aaccff66':'none')+';'+(accent?'--blue:'+accent+';':'')+(c.font==='small'?'font-size:clamp(10px,5.7cqw,12px)':c.font==='large'?'font-size:clamp(11px,7.1cqw,16px)':'');
  const row=(n,u)=>{
    let [a,b]=speed(n).split(' ');if(c.bits){a=(n*8/1000000).toFixed(c.digits??1);b='Mbps';}else if(c.digits!=null)a=Number(a).toFixed(c.digits);const tiny=short||tall||full;
    return html`<div><span class=${u?'ok':'blue'}>${u?'↑':'↓'} ${tiny?'':html`<span class="rateLabel">${u?c.upLabel||l('上传','Up'):c.downLabel||l('下载','Down')}<br></span>`}</span><b>${a.length>4?Math.round(+a):a}</b> <small>${b}</small></div>`;
  };
  const rates=v?html`<div class="rates">${row(v.down,false)}${row(v.up,true)}</div>`:'';
  const curve=c.chart!==false&&o.history?.length?html`<div class="curve">${graph(o.history.slice(-50))}</div>`:'';
  const mounts=c.mount!==false?html`<span class="extra">${l('挂载','Mounts')} <b>${m?mounted+'/'+m.length:'—'}</b></span>`:'';
  const tasks=c.tasks!==false&&o.count?html`<div class="tileRow taskLine"><small>${l('任务','Tasks')}</small><b>↓ ${o.count[1]||0} · ↑ ${o.count[2]||0} · ⧉ ${o.count[6]||0}</b></div>`:'';
  const usage=x=>html`<div class="quota"><div class="tileRow">${c.rings?html`<i class="ring" style="background:conic-gradient(${x.color} ${x.pct||0}%,var(--line) 0)"></i>`:html`<span class="dot" style="background:${x.color}"></span>`}<span class="cut" style="flex:1">${x.display}</span>${large&&x.total?html`<small>${l('剩余','Free')} ${['GB','TB'].includes(c.unit)?(x.free/1024**(c.unit==='GB'?3:4)).toFixed(1)+' '+c.unit:bytes(x.free)}</small>`:''}<b class=${x.pct>=x.threshold?'warn':''}>${x.pct==null?'—':x.pct+'%'}</b></div><div class="track"><i style="width:${x.pct||0}%;background:${x.color}"></i></div></div>`;
  const sys=v?html`<div class="tileRow"><b>CPU ${v.cpu.toFixed(1)}%</b><b>${bytes(v.mem*1024)}</b></div>`:'';
  const space=c.capacity!==false&&mode==='space'&&disks.length&&!wide;
  const base=html`<div class="base"><span>${l('云盘','Drives')} <b>${o.clouds?.length??'—'}</b></span>${mounts}</div>`;
  const file=o.reading?.[(o.rotation||0)%(o.reading?.length||1)];
  const details=file?media(str(file[1])):null;
  const block={rates,chart:curve,base:minimal?'':base,tasks:minimal?'':tasks,system:sys,health:html`<b>${l('健康','Health')} ${score(o)}/100</b>`};
  const order=c.order||['rates','chart','base','tasks'];
  const panel=html`<div class="legs"><div class="leg">
 ${space?disks.slice(0,3).map(usage):mode==='media'?html`${rates}<b class="cut">${c.files===false&&file?details.type+' '+details.title:l('读取任务','Reading')+' '+(o.reading?.length||0)}</b><small>${file?speed(file[8]||0):'—'} ${c.files===false?details?.tags.join(' '):''}</small>`:mode==='system'?html`${sys}<small>${l('运行','Uptime')} ${Math.floor(v?.uptime/3600)} h</small>${rates}`:order.slice(0,4).map(k=>warn&&k==='base'?'':block[k])}
 ${warn?html`<b class="alert cut">${warn}</b>`:''}
 </div>${wide&&!large&&!minimal?html`<div class="leg">${mode==='system'?sys:c.capacity!==false&&disks.length?html`<b>${l('云盘空间','Storage')}</b>${disks.slice(0,3).map(usage)}`:sys}</div>`:''}</div>
 ${large&&!minimal?html`<div class="lower">${sys}${c.capacity!==false?disks.slice(0,3).map(usage):''}</div>`:''}`;
  return html`<div class="cd"><button style=${style} class="surface ${c.glow?'glow':''} ${c.theme==='dashboard'?'dash':''} ${fg?'solid':''} ${mini?'solo':short?'strip':tall?'tall':full?'full':large?'square':wide?'broad':''}" title=${o.error||warn||status} @click=${action}>
 ${mini?html`${c.onlyIcon?logo:ico}${light}${c.onlyIcon?'':html`<strong class="cut">${name}</strong>`}`:html`${head}${o.error?html`<span class="alert">${o.error}</span>`:!v?'…':full?html`${rates}${curve}${mounts}`:short||tall?html`${warn|| (space?usage(disks[0]):mode==='system'&&!tall?sys:rates)}${tall?curve:''}`:panel}`}
 </button></div>`;
}
