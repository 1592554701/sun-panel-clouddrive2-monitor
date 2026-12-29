import './test-setup.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decode,read,speed} from './src/client.js';
function frame(flag,payload){
 const header=Buffer.alloc(5);
 header[0]=flag;header.writeUInt32BE(payload.length,1);
 return Buffer.concat([header,payload]).toString('base64');
}
const data=Buffer.alloc(12);
data.set([16,128,8,65]);data.writeDoubleLE(1048576,4);
const response=frame(0,data)+frame(128,Buffer.from('grpc-status:0\r\n'));
test('split base64 and protobuf',()=>{
 const v=decode(response);
 assert.equal(v.mem,1024);assert.equal(speed(v.down),'1.0 MB/s');
});
test('authorization',()=>{
 assert.throws(()=>decode({headers:{'grpc-status':'16'}}),/授权/);
 assert.throws(()=>decode(frame(128,Buffer.from('grpc-status:7\r\n'))),/权限/);
});
test('reject truncation',()=>assert.throws(()=>decode(frame(0,data))));
test('guest cannot request',async()=>assert.rejects(read({role:0},'cd'+'a'.repeat(24)),/登录/));
test('private placeholder',async()=>{
 const key='v1'+'b'.repeat(24);
 await read({role:1,api:{dataNode:{user:{getByKey:async()=> 'https://fixture.example'}},network:{request:async o=>{
 assert.equal(o.request.headers.Authorization,'Bearer {{token}}');
 assert.equal(o.templateReplacements[0].dataNodeKey,'credentials.'+key);
 return response;
 }}}},key);
});

import {frame as pack,fields,address,connect,spaces,matchQps,list,str,volumes} from './src/client.js';
import {bg} from './src/ui.js';
const hosts={'hostv1aaaaaaaaaaaaaaaaaaaaaaaa':'https://a.example/panel','hostv1bbbbbbbbbbbbbbbbbbbbbbbb':'http://b.example:19798'};
function fixture(role,send){
 return {role,api:{network:{request:send},dataNode:{user:{getByKey:async(node,key)=>hosts[key]}}}};
}
test('two instances never share a target or placeholder key',async()=>{
 const req=[];
 const ctx=fixture(2,async o=>{req.push(o);return response;});
 await Promise.all(['a','b'].map(c=>read(ctx,'v1'+c.repeat(24))));
 for(const o of req){
  const key=o.templateReplacements[0].dataNodeKey.split('.')[1];
  assert.equal(o.request.targetUrl,hosts['host'+key]+'/clouddrive.CloudDriveFileSrv/GetRunningInfo');
  assert.equal(o.request.body,'AAAAAAA=');
 }
 assert.equal(req.length,2);
});
test('invalid addresses rejected',()=>{
 for(const url of ['ftp://example.com','javascript:void(0)','https://x:y@example.com','https://example.com/?token=abc','https://example.com/#a','https://x.example/{{x}}'])assert.throws(()=>address(url));
});
test('empty, unicode and paged RPC frames',()=>{
 const path='/云盘/'+'a'.repeat(200);
 const b=Buffer.from(pack('GetSpaceInfo',path),'base64');
 assert.equal(b.readUInt32BE(1),b.length-5);
 assert.equal(str(fields(b.subarray(5))[1]),path);
 assert.deepEqual(fields(Buffer.from(pack('GetUploadFileList',2),'base64').subarray(5)),{2:30,3:2});
});
test('nested mounts',()=>{
 const rows=list(fields(Uint8Array.of(10,2,72,1,10,2,72,0)));
 assert.equal(rows.length,2);assert.equal(rows[0][9],1);assert.equal(rows[1][9],0);
});
const text=t=>[new TextEncoder().encode(t)];
test('cloud list and isolation on quota failures',async()=>{
 const call=async(method,arg)=>{
  if(method==='GetAllCloudApis')return {1:[Uint8Array.of(10,1,65,82,1,66)]};
  if(arg==='B')return {1:200,2:70};
  throw Error();
 };
 const vs=await volumes(call);
 const out=await spaces(call,[...vs,{path:'C'},{locked:true,path:'B'}]);
 assert.equal(out[0].pct,35);assert.equal(out[0].free,130);
 assert.equal(out[1].failed,true);assert.equal(out[2].pct,undefined);
});
test('QPS matches path or account',()=>{
 const x={label:'A',path:'/A',account:'1'};
 assert.equal(matchQps(x,[{4:text('A'),5:2}])[5],2);
 assert.equal(matchQps(x,[{1:text('A'),2:text('1'),5:3}])[5],3);
 assert.equal(matchQps(x,[{1:text('A'),2:text('2'),5:3}]),null);
});
test('admin safeguards and single item controls with simulated service',async()=>{
 let sent=0;
 const run=async (role,enabled,method)=>{
  const call=await connect(fixture(role,async o=>{
   sent++;
   assert.equal(str(fields(Buffer.from(o.request.body,'base64').subarray(5))[1]),'demo');
   return frame(0,Buffer.alloc(0))+frame(128,Buffer.from('grpc-status:0\r\n'));
  }),'v1'+'a'.repeat(24),enabled);
  return call(method,'demo');
 };
 for(const m of ['Mount','Unmount','PauseUploadFiles','ResumeUploadFiles']){
  await assert.rejects(run(1,true,m));await assert.rejects(run(2,false,m));
  await run(2,true,m);
 }
 await assert.rejects(run(2,true,'RemoveMountPoint'));assert.equal(sent,4);
});
test('background alpha bounds',()=>{
 assert.equal(bg(true,30),'rgba(17,33,54,0.7)');
 assert.equal(bg(false,100),'rgba(255,255,255,0)');
 assert.equal(bg(false,-1),'rgba(255,255,255,1)');
});
import {totals,record,summary,health,capacity,arrange,pool,bounded,driveId,brand} from './src/monitor.js';
import {WidgetConfig} from './src/components/widgetConfig.js';
import {Widget} from './src/components/widget.js';
import {MainPage} from './src/components/mainPage.js';
import metadata from './config/components.config.js';
import {sizes} from './src/card.js';
import {readFileSync} from 'node:fs';
test('closing a page never invokes credential cleanup',async()=>{
 for(const c of [WidgetConfig,Widget,MainPage]){
  assert.equal(Object.hasOwn(c.prototype,'remove'),false);
  assert.equal(Object.hasOwn(c.prototype,'replaceWith'),false);
 }
 let erases=0;
 const o={c:{key:'test'},spCtx:{api:{dataNode:{user:{}}}},erase:()=>{erases++;}};
 await WidgetConfig.prototype.clearConnection.call(o);
 assert.equal(erases,0);
});
test('sizes and adaptive title in both modes',()=>{
 const p=metadata.pages['cd2-detail'];
 assert.deepEqual([p.headerTextColor,p.headerTextColorDark],['#000000','#ffffff']);
 assert.deepEqual(metadata.widgets['cd2-monitor'].size.slice().sort(),Object.keys(sizes).sort());
 assert.equal(Object.keys(sizes).length,7);
 assert.doesNotMatch(readFileSync('artwork/CloudDrive2-Monitor.svg','utf8'),/<rect/);
});
test('sample clock excludes hidden gaps and restarts',()=>{
 const o={cfg:{seconds:10},history:[]};
 for(const [at,down,uptime] of [[0,100,10],[10000,300,20],[1000000,900,1010],[1010000,100,2]])record(o,{at,down,up:10,uptime});
 assert.deepEqual(o.session,{seconds:10,down:2000,up:100,maxDown:900,maxUp:10});
 assert.equal(totals(o.history).seconds,10);
});
test('guest data is explicit, allowlisted and redacted',()=>{
 const v={cpu:3,mem:5,up:1,down:2,path:'private',token:'private'};
 const c=[{account:'private',total:10,used:3}];
 assert.equal(summary({},v,c,[]),null);
 assert.deepEqual(summary({guest:true},v,c,[],1),{online:true,at:1});
 const s=summary({guest:true,shareSpeed:true,shareSpace:true,shareCount:true,shareMount:true},v,c,[{9:1}],1);
 assert.deepEqual(s,{online:true,at:1,space:{total:10,used:3},mounts:[1,1],count:1,up:1,down:2});
});
test('mount fault streak, last good and recovery',()=>{
 const a=health(null,[{9:1}],5),b=health(health(a,[{}],6),[{}],7);
 assert.equal(b.last,5);assert.equal(b.streak,2);assert.equal(health(b,[{9:1}],8).recovered,8);
});
test('duplicate account quotas and unavailable quota',()=>{
 const a={account:'demo',total:50,used:25,label:'same'};
 assert.deepEqual(capacity([a,a,{...a,skipTotal:true,label:'B'},{label:'unavailable'}]),{used:25,total:50,count:1,pct:50});
});
test('stable ordering, alias, hide and alert limit',()=>{
 const a={account:'demo',path:'/demo',label:'OneDrive',index:2},b={label:'115',index:1};
 const cfg={drives:[{id:driveId(a),alias:'One',limit:35},{id:driveId(b),hide:true}]};
 const out=arrange([b,{...a,index:1}],cfg,true);
 assert.equal(out.length,1);assert.equal(out[0].display,'One');assert.equal(out[0].threshold,35);
 assert.equal(brand('AliYunDrive').name,'阿里云盘');
});
test('coalesce in-flight reads, isolate keys and reject guests',async()=>{
 let n=0;const f=async()=>++n;
 const a=pool({role:2},'one','host',f),b=pool({role:2},'two','host',f);
 await Promise.all([a('GetRunningInfo'),a('GetRunningInfo')]);assert.equal(n,1);
 await a('GetRunningInfo');assert.equal(n,1);await b('GetRunningInfo');assert.equal(n,2);
 await a('GetRunningInfo',undefined,true);assert.equal(n,3);
 await assert.rejects(pool({role:0},'one','host',f)('GetRunningInfo'));
});
test('timeout uses host timer and cleans up',async()=>{
 let done=false;
 const timer={setTimeout(cb){queueMicrotask(cb);return 123;},clearTimeout(x){done=x===123;}};
 await assert.rejects(bounded({api:{timer}},new Promise(()=>{})),/timeout/);assert.ok(done);
});

import {media,score,appearance,sample} from './src/v2.js';
test('media tags extracted from a filename',()=>{
 const x=media('/Demo.Show.S01E02.2160p.DV.mkv');
 assert.equal(x.title,'Demo Show');assert.equal(x.type,'▶');assert.deepEqual(x.tags,['S01E02','2160p','DV']);
});
test('appearance excludes all credentials and account fields',()=>{
 const x=appearance({key:'private',consoleUrl:'server',admin:true,drives:[{alias:'name'}],guest:true,blur:4,order:['rates','notAllowed'],upColor:'red;display:none'});
 assert.deepEqual(x,{blur:4,order:['rates']});
});
test('health score excludes unknown data',()=>{
 assert.equal(score({v:{},cfg:{}}),100);assert.equal(score({v:{},cfg:{},m:[{}]}),50);
 assert.equal(score({error:'offline',cfg:{},m:[{9:1}]}),0);
});
test('merge repeated faults and record recovery',()=>{
 const o={cfg:{},events:[],timeline:[],watch:{},error:'offline'};
 for(const t of [10000,20000,30000])sample(o,t);
 assert.equal(o.events.length,1);o.error=null;o.v={};sample(o,40000);assert.equal(o.events[0].seconds,30);
});

import {pollSeconds,recentRates} from './src/monitor.js';
test('home polling supports every whole second from 1 to 60',()=>{
 for(let i=1;i<=60;i++)assert.equal(pollSeconds(i),i);
 for(const x of [0,61,undefined,1.5])assert.equal(pollSeconds(x),2);
});
test('short bursts remain visible for five seconds without changing live values',()=>{
 const h=[999,400,0,0,0,0].map((down,i)=>({down,up:2*i,at:i*1000,uptime:i}));
 assert.deepEqual(recentRates(h),{down:{avg:80,peak:400},up:{avg:6,peak:10}});
 assert.equal(h.at(-1).down,0);
 h.at(-1).gap=true;
 assert.equal(recentRates(h).down.peak,0);
});
