import {Widget} from './src/components/widget'
import {MainPage} from './src/components/mainPage'
import {WidgetConfig} from './src/components/widgetConfig'
import {initSDK} from '@sun-panel/micro-app'
initSDK({translations:{},defaultLocale:'en-US',dev:false})
const opts=new URLSearchParams(location.search),lang=opts.get('lang')||'zh-CN',type=opts.get('type')||'card'
const now=Date.now(),cfg={name:'CloudDrive2',chart:true,alpha:0,admin:true,files:false},history=Array.from({length:41},(_,i)=>({at:now-3000*(40-i),up:(6+2*Math.sin(i*.7)+2*Math.cos(1.4*i))*1048576,down:(32+12*Math.sin(i*.5)+6*Math.cos(i*1.25))*1048576}))
const v={...history.at(-1),down:34200000,up:5450000,cpu:3.8,mem:333824,uptime:1058500}
const clouds=['115 网盘','阿里云盘','中国移动云盘','OneDrive'].map((label,index)=>({label,index,pct:[68,42,25,16][index],used:5e11,total:1e12,free:5e11}))
const bin=x=>[new TextEncoder().encode(x)]
const mocks={cfg,history,v,clouds,count:{1:2,2:1,6:0,7:3.2},m:[{9:1,1:bin('/mnt/115'),2:bin('/115'),5:1},{9:1},{9:1}],items:{rows:[{1:bin('file'),2:bin('/demo.mkv'),3:1e9,4:72e7,8:3}],total:1}}
class W extends Widget{onInitialized(){}onWidgetInfoChanged(){}}
class M extends MainPage{onInitialized(){}poll(){}}
class C extends WidgetConfig{onInitialized(){this.c={...cfg,alpha:30};this.host='https://cd2.example.com';this.reset(false);this.tab=1;this.drives=clouds;}}
customElements.define('qa-card',W);customElements.define('qa-main',M);customElements.define('qa-config',C)
for(const darkMode of (type==='card'?[false,true]:[opts.has('dark')])){
 const row=document.createElement('main');document.body.append(row)
 if(darkMode)row.style.background='linear-gradient(120deg,#132438,#1b5a84)'
 for(const gridSize of type==='card'?opts.has('big')?['4x4','1xfull']:['1x1','2x1','1x2','2x2','2x4']:['2x2']){
  const el=document.createElement('qa-'+type),[w,h]={'4x4':[378,378],'1xfull':[440,84],'1x2':[84,182],'1x1':[84,84],'2x1':[169,84],'2x2':[169,182],'2x4':[310,182]}[gridSize]
  el.style.width=(type==='card'?w:Number(opts.get('w')||918))+'px';el.style.height=(type==='card'?h:566)+'px'
  el.spCtx={language:lang,role:2,darkMode,widgetInfo:{gridSize,config:cfg},api:{}}
  Object.assign(el,mocks,{tab:+opts.get('tab'),sub:1,url:'https://example.com'})
  row.append(el)
 }
}



