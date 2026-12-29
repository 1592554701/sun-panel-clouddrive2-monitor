import {bounded,pool} from './monitor.js';
export class Failure extends Error {}
function validate(status){
  if(status===16) throw new Failure('授权失败，请检查 Token 或有效期');
  if(status===7) throw new Failure('令牌没有读取运行信息的权限');
  if(status!==0) throw new Failure('gRPC 请求失败 · '+status);
}
export function decode(r,parser=metrics){
  const h=r?.headers||{};
  validate(Number(h['grpc-status']??h['Grpc-Status']??0));
  const raw=typeof r==='string'?r:r?.data;
  if(typeof raw!=='string'||!raw) throw new Failure('没有收到 gRPC 正文');
  const text=raw.trim().split(/(?<==)(?=[A-Za-z0-9+/])/).map(a=>atob(a)).join('');
  const buf=Uint8Array.from(text,c=>c.charCodeAt(0));
  const v=new DataView(buf.buffer,buf.byteOffset,buf.length);
  let data;
  for(let j=0;j<buf.length;){
    const flag=buf[j],len=v.getUint32(j+1);
    j+=5;
    if(j+len>buf.length) break;
    if(flag===128){
      const m=text.slice(j,j+len).match(/^grpc-status:\s*(\d+)/im);
      if(m) validate(+m[1]);
      if(m&&data&&j+len===buf.length) return parser(data);
      break;
    }
    if(flag!==0||data) break;
    data=buf.slice(j,j+len);
    j+=len;
  }
  throw new Failure('无效的 gRPC 响应');
}
export function fields(buf){
  const v=new DataView(buf.buffer,buf.byteOffset,buf.length);
  let j=0;
  function integer(){
    let n=0;
    for(let i=0;i<10;i++){
      const b=v.getUint8(j++);
      n+=(b&127)*2**(7*i);
      if(b<128)return n;
    }
    throw new Failure('数字格式异常');
  }

  const a={};
  while(j<buf.length){
    const tag=integer(),k=tag>>>3,wire=tag&7;
    if(!k)throw new Failure('无效字段');
    if(wire===0)a[k]=integer();
    else if(wire===1){a[k]=v.getFloat64(j,true);j+=8;}
    else if(wire===2){
      const n=integer();
      (a[k]??=[]).push(buf.subarray(j,j+n));
      j+=n;
    }else if(wire===5)j+=4;
    else throw new Failure('不支持的字段类型');
    if(j>buf.length)throw new Failure('数据被截断');
  }
  return a;
}
function metrics(buf){
  const a=fields(buf);
  return {cpu:a[1]??0,mem:a[2]??0,uptime:a[3]??0,down:a[8]??0,up:a[9]??0};
}
export function address(value){
  let url;
  try{url=new URL(value);}catch{throw new Failure('请输入有效的服务地址');}
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash||/[{}\\]/.test(value)) throw new Failure('请输入有效的服务地址');
  return url.href.replace(/\/+$/,'');
}
function varint(n){
  const a=[];
  while(n>127){a.push(128|(n&127));n=Math.floor(n/128);}
  return [...a,n];
}
export function frame(method,input){
  let data=[];
  if(['GetSpaceInfo','PauseUploadFiles','ResumeUploadFiles','Mount','Unmount'].includes(method)){
    const b=new TextEncoder().encode(input);
    if(!b.length||b.length>8192)throw new Failure('无效路径');
    data=[10,...varint(b.length),...b];
  }
  if(method==='GetUploadFileList')data=[16,30,24,...varint(input||1)];
  const b=new Uint8Array(data.length+5);
  new DataView(b.buffer).setUint32(1,data.length);
  b.set(data,5);
  return btoa(String.fromCharCode(...b));
}
export const origin='';
export async function endpoint(ctx,key){
  if(![1,2].includes(ctx.role))throw new Failure('登录后查看');
  if(!/^v1[a-f0-9]{24}$/.test(key))throw new Failure('请先配置连接');
  return address(await ctx.api.dataNode.user.getByKey('credentials','host'+key));
}
const writes=['PauseUploadFiles','ResumeUploadFiles','Mount','Unmount'];const methods=['GetSystemInfo','BackupGetAll','GetCloudAPIQps','GetRunningInfo','GetMountPoints','GetAllCloudApis','GetSpaceInfo','GetAllTasksCount','GetDownloadFileList','GetUploadFileList','GetCopyTasks'];
export async function connect(ctx,key,admin=false,shared=false){
  const base=await endpoint(ctx,key);
  const invoke=async (method,input)=>{
    if((!methods.includes(method)&&!(admin&&ctx.role===2&&writes.includes(method)))||![1,2].includes(ctx.role))throw new Failure('登录后查看');
    const mime='application/grpc-web-text+proto';
    const response=await bounded(ctx,ctx.api.network.request({
      request:{targetUrl:base+'/clouddrive.CloudDriveFileSrv/'+method,method:'POST',
        headers:{'Content-Type':mime,Accept:mime,'X-Grpc-Web':'1',Authorization:'Bearer {{token}}'},body:frame(method,input)},
      templateReplacements:[{placeholder:'{{token}}',fields:['headers'],dataNodeKey:'credentials.'+key}],
    }));
    return decode(response,method==='GetRunningInfo'?metrics:fields);
  };
  return shared&&!admin?pool(ctx,key,base,invoke):invoke;
}
export async function read(ctx,key){return (await connect(ctx,key))('GetRunningInfo');}
export function message(e,en=false){
  const zh=e instanceof Failure?e.message:'请求失败，请检查网络及联网权限';
  return en?({'登录后查看':'Sign in to view','请先配置连接':'Configure this widget','授权失败，请检查 Token 或有效期':'Invalid or expired token','令牌没有读取运行信息的权限':'Permission denied','请输入有效的服务地址':'Enter a valid HTTP(S) address'}[zh]||'Request failed. Check service and network permissions.'):zh;
}
export function bytes(n){
  if(!Number.isFinite(n)||n<0)return '—';
  const i=Math.min(5,Math.max(0,Math.floor(Math.log2(n||1)/10)));
  return (n/1024**i).toFixed(i?1:0)+' '+['B','KB','MB','GB','TB','PB'][i];
}
export const speed=n=>bytes(n)+'/s';
export const str=v=>v?.[0] instanceof Uint8Array?new TextDecoder().decode(v[0]):'';
export const list=(r,k=1)=>(r[k]||[]).map(fields);
export async function volumes(call){
  const apis=list(await call('GetAllCloudApis'));
  return apis.map((a,index)=>({label:str(a[1])||'Cloud '+(index+1),path:str(a[10]),locked:!!a[4],account:str(a[2]),nick:str(a[3]),ro:!!a[12],index}));
}
export function matchQps(x,rows=[]){
  const norm=p=>p.replace(/^\/+|\/+$/g,'');
  const direct=rows.find(y=>x.path&&norm(str(y[4]))===norm(x.path));
  if(direct)return direct;
  const same=rows.filter(y=>str(y[1])===x.label);
  return same.find(y=>x.account&&str(y[2])===x.account)||(same.length===1&&!str(same[0][2])?same[0]:null);
}
export async function spaces(call,items,alive=()=>true){
  const queue=items.slice();
  async function worker(){
    while(queue.length&&alive()){
      const x=queue.shift();
      if(x.locked||!x.path)continue;
      try{
        const r=await call('GetSpaceInfo',x.path);
        if(r[1]>0)Object.assign(x,{total:r[1],used:r[2]||0,free:r[3]??r[1]-(r[2]||0),pct:Math.min(100,Math.round(100*(r[2]||0)/r[1]))});
      }catch{x.failed=true;}
    }
  }
  await Promise.all([worker(),worker()]);
  return items;
}

