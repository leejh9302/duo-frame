/* 듀오 프레임 웹앱: 윈도우 앱(wv119)의 서버 기능을 폰에서 대신합니다. */
(()=>{
'use strict';
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'Content-Type':'application/json'}});
const realFetch=window.fetch.bind(window);
const p2=n=>String(n).padStart(2,'0');
const fmtD=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const add=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);

/* ---------- 예시 일정 (오늘 기준으로 매번 새로 만든다) ---------- */
function demoItems(from,to){
 const t=add(new Date(),0),out=[];
 const ev=(n,title,start,all)=>out.push({date:fmtD(add(t,n)),allday:!!all,start:start||'',end:'',title});
 ev(0,'치과 예약','09:30');ev(0,'점심 약속','12:00');ev(0,'준혁 회의','15:00');ev(0,'저녁 장보기','18:30');
 ev(1,'부모님 식사','',1);ev(1,'은화 요가','10:00');
 let xmas=new Date(t.getFullYear(),11,25);if(xmas<t)xmas=new Date(t.getFullYear()+1,11,25);
 out.push({date:fmtD(xmas),allday:true,start:'',end:'',title:'크리스마스'});
 ev(12,'제주 여행','',1);ev(40,'준혁 생일','',1);ev(90,'은화 생일','',1);ev(120,'결혼기념일','',1);
 return out.filter(i=>i.date>=fmtD(from)&&i.date<=fmtD(to)).sort((a,b)=>a.date!==b.date?(a.date<b.date?-1:1):a.allday!==b.allday?(a.allday?-1:1):(a.start<b.start?-1:a.start>b.start?1:0));
}
function demoWeather(){
 const b=new Date();b.setHours(0,0,0,0);const time=[],tmp=[],pr=[];
 for(let i=0;i<48;i++){const d=new Date(b.getTime()+i*36e5);time.push(`${fmtD(d)}T${p2(d.getHours())}:00`);tmp.push(Math.round((-3+7*Math.sin((d.getHours()-9)/24*2*Math.PI))*10)/10);pr.push([5,10,20,35,15,5,0,0][(i*3)%8])}
 const h=new Date().getHours();
 return{current:{weather_code:0,temperature_2m:tmp[h]},daily:{temperature_2m_max:[4,5],temperature_2m_min:[-6,-5]},hourly:{time,temperature_2m:tmp,precipitation_probability:pr}};
}

/* ---------- 사진: 예시 3장 + 내 사진 고르기(이 폰의 브라우저에만 저장) ---------- */
const SAMPLE=['img/s1.jpg','img/s2.jpg','img/s3.jpg'].map(u=>({big:u,small:u}));
let list=SAMPLE.slice(),ver=1,mine=false,blobs=[];
const DB='duo-mob',ST='photos';
const idb=()=>new Promise((res,rej)=>{try{const q=indexedDB.open(DB,1);q.onupgradeneeded=()=>q.result.createObjectStore(ST);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}catch(e){rej(e)}});
const tx=(db,mode,fn)=>new Promise((res,rej)=>{const t=db.transaction(ST,mode),r=fn(t.objectStore(ST));t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error)});
function use(all){blobs.forEach(u=>URL.revokeObjectURL(u));blobs=[];list=all.map(p=>{const a=URL.createObjectURL(p.big),b=URL.createObjectURL(p.small);blobs.push(a,b);return{big:a,small:b}});mine=true;ver++}
const ready=(async()=>{try{const db=await idb();const all=await tx(db,'readonly',s=>s.get('all'));if(all&&all.length)use(all)}catch(e){}})();
window.__photoURL=(i,small)=>{const u=list[i];return u?(small?u.small:u.big):''};
async function shrink(file,side,q,dim){
 const bmp=await createImageBitmap(file,{imageOrientation:'from-image'});
 const k=Math.min(1,side/Math.max(bmp.width,bmp.height)),w=Math.max(1,Math.round(bmp.width*k)),h=Math.max(1,Math.round(bmp.height*k));
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(bmp,0,0,w,h);
 if(dim){g.fillStyle='rgba(0,0,0,.38)';g.fillRect(0,0,w,h)}
 bmp.close&&bmp.close();
 return await new Promise(r=>c.toBlob(r,'image/jpeg',q));
}
function pick(){
 return new Promise(res=>{
  const inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.multiple=true;
  inp.onchange=async()=>{
   const files=[...inp.files].slice(0,40);if(!files.length)return res(false);
   const out=[];for(const f of files){try{out.push({big:await shrink(f,1400,.82,false),small:await shrink(f,64,.7,true)})}catch(e){}}
   if(!out.length)return res(false);
   try{const db=await idb();await tx(db,'readwrite',s=>s.put(out,'all'))}catch(e){}
   use(out);res(true)};
  inp.oncancel=()=>res(false);inp.click();
 });
}

/* ---------- 구글 시트 (시트 「분기별 자산」의 A~C열) ---------- */
const SK='m-sheet';
let seq=0;const wait={};
window.__net=(id,ok,b64)=>{const w=wait[id];if(!w)return;delete wait[id];
 const t=new TextDecoder().decode(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)));ok?w[0](t):w[1](new Error(t))};
/* 브라우저는 구글 주소를 직접 읽지 못해, 같은 사이트의 중계 경로(_redirects)로 가져온다 */
/* GitHub Pages에는 중계 서버가 없다: 구글 시트는 직접 읽고, 캘린더는 브라우저가 막아 연결할 수 없다 */
window.__download=async url=>{
 if(url.startsWith('https://calendar.google.com/'))throw new Error('이 웹페이지에서는 구글 캘린더를 연결할 수 없습니다. 안드로이드 앱에서 사용해 주세요.');
 if(!url.startsWith('https://docs.google.com/spreadsheets/d/'))throw new Error('구글 시트 주소가 아닙니다.');
 let r;try{r=await realFetch(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(30000)})}catch(e){throw new Error('시트를 읽을 수 없습니다. 공유 설정과 인터넷 연결을 확인해 주세요.')}
 if(!r.ok)throw new Error('가져오지 못했습니다 ('+r.status+'). 주소와 공유 설정을 확인해 주세요.');
 return r.text();
};
const sheetId=()=>{try{return localStorage.getItem(SK)||''}catch(e){return ''}};
let sh={data:null,err:'',updated:0,tried:0,busy:null};
function sheetSet(url){
 url=String(url||'').trim();
 if(!url){try{localStorage.removeItem(SK)}catch(e){}sh={data:null,err:'',updated:0,tried:0,busy:null};return true}
 const x=/^https:\/\/docs\.google\.com\/spreadsheets\/d\/([A-Za-z0-9_-]{20,})/.exec(url);
 if(!x)return false;
 localStorage.setItem(SK,x[1]);sh={data:null,err:'',updated:0,tried:0,busy:null};sheetRefresh();return true;
}
function csv(t){const rows=[];let r=[],v='',q=false;
 for(let i=0;i<t.length;i++){const c=t[i];
  if(q){if(c==='"'){if(t[i+1]==='"'){v+='"';i++}else q=false}else v+=c}
  else if(c==='"')q=true;else if(c===','){r.push(v);v=''}else if(c==='\n'){r.push(v);rows.push(r);r=[];v=''}else if(c!=='\r')v+=c}
 if(v||r.length){r.push(v);rows.push(r)}return rows}
const cell=s=>{const k=String(s||'').replace(/[^\d.\-]/g,'');return k===''||isNaN(+k)?null:+k};
function parseSheet(body,head){
 if(/^\s*</.test(body))throw new Error('시트를 읽을 수 없습니다. 공유를 「링크가 있는 모든 사용자 - 뷰어」로 해 주세요.');
 const rows=[],years={};
 csv(body).forEach(r=>{const l=(r[0]||'').trim(),a=cell(r[1]),b=cell(r[2]);if(!l||(a===null&&b===null)||l==='분기')return;rows.push([l,a||0,b||0])});
 if(!rows.length)throw new Error('시트에 값이 없습니다. 시트 이름이 「분기별 자산」인지 확인해 주세요.');
 rows.forEach(r=>{const x=/(\d{4}|\d{2})\D+([1-4])/.exec(r[0]);if(!x)return;const yy=x[1].length===2?2000+ +x[1]:+x[1],n=+x[2];
  if(!years[yy]||n>=years[yy].n)years[yy]={n,a:r[1],b:r[2]}});
 const y=Object.keys(years).sort().slice(-4).map(k=>[k+'년',years[k].a,years[k].b]);
 const h=/^\s*</.test(head)?[]:(csv(head)[0]||[]),names=[(h[1]||'').trim().slice(0,8),(h[2]||'').trim().slice(0,8)];
 return{q:rows.slice(-4),y:y.length?y:rows.slice(-4),names:names[0]&&names[1]?names:null};
}
function sheetRefresh(){
 const id=sheetId();
 if(!id)return Promise.resolve();
 if(sh.busy)return sh.busy;
 if(Date.now()-sh.tried<55000)return Promise.resolve();
 sh.tried=Date.now();const me=sh;
 const u='https://docs.google.com/spreadsheets/d/'+id+'/gviz/tq?tqx=out:csv&headers=0&sheet='+encodeURIComponent('분기별 자산');
 return me.busy=Promise.all([__download(u),__download(u+'&range=A1:C1')]).then(([b,h])=>{me.data=parseSheet(b,h);me.err='';me.updated=Math.floor(Date.now()/1000)})
  .catch(e=>{me.err=e.message}).finally(()=>{me.busy=null});
}
function sheetState(){const id=sheetId(),d=sh.data;return{id,ok:!!(id&&d),err:sh.err,updated:sh.updated,q:d?d.q:[],y:d?d.y:[],names:d?d.names:null}}

window.fetch=async(u,o)=>{
 const url=String(u&&u.url||u);
 if(url==='/ping')return J({});
 if(url.startsWith('/api/list')){await ready;return J({folder:mine?'내 사진':'예시 사진',count:list.length,ver,set:true})}
 if(url.startsWith('/api/pick')){return J({picked:await pick()})}
 if(url.startsWith('/api/cal')){
  const q=new URL(url,location.href).searchParams,pd=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||'');return m?new Date(+m[1],+m[2]-1,+m[3]):null};
  let from=add(new Date(),0),to=from;const f=pd(q.get('from'));if(f){from=f;to=f}const t=pd(q.get('to'));if(t&&t>=from)to=t;
  if(o&&o.method==='POST')return J({});
  return J({connected:true,ok:true,err:'',updated:Math.floor(Date.now()/1000),items:demoItems(from,to)});
 }
 if(url.startsWith('/api/sheet')){if(o&&o.method==='POST'){const ok=sheetSet(JSON.parse(o.body).url);return ok?J(sheetState()):J({},400)}await sheetRefresh();return J(sheetState())}
 if(url.startsWith('/api/autostart'))return J({on:false,supported:false});   // 없으면 설정창이 끝없이 다시 요청한다
 if(url.startsWith('/api/update'))return J({current:'10.0 (wv119 기준)',latest:'',available:false});
 if(url.startsWith('/api/')||url.startsWith('/photo/')||url==='/ping')return J({},404);
 if(url.startsWith('https://api.open-meteo.com/'))return realFetch(u,o);
 return realFetch(u,o);
};


/* ---------- 뒤로 가기: 열린 창부터 닫는다 ---------- */
window.__back=()=>{
 const $=id=>document.getElementById(id);
 const day=document.querySelector('#ycal [data-r="back"]');
 if($('ycal')&&!$('ycal').hidden&&day&&!day.hidden){day.click();return true}
 for(const id of ['ycal','bgmodal','cnmodal','smodal','setmodal','tmodal','upmodal']){const e=$(id);if(!e||e.hidden)continue;
  if(id==='ycal')e.querySelector('[data-r="x"]').click();else if(id==='tmodal')$('tok').click();else e.hidden=true;return true}
 return false;
};
window.addEventListener('DOMContentLoaded',()=>{
 if(!document.getElementById('stage'))return;
 const tag=document.createElement('div');tag.id='mtag';tag.textContent='자산은 예시 데이터';document.body.appendChild(tag);
 const upd=()=>{let real=false;try{real=!!(localStorage.getItem(SK)||localStorage.getItem('aw-state-edited'))}catch(e){}tag.hidden=real};
 upd();setInterval(upd,3000);
});
})();

/* 화면 꺼짐 방지 (지원하는 기기에서만) */
(()=>{const on=()=>{if(document.visibilityState==='visible'&&navigator.wakeLock)navigator.wakeLock.request('screen').catch(()=>{})};
 on();document.addEventListener('visibilitychange',on);document.addEventListener('touchend',on,{once:true})})();
