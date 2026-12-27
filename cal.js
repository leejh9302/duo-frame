// 구글 캘린더(비공개 iCal 주소) 연동. 내려받기는 mob.js가 담당.
(()=>{
 const K='m-ical',prev=window.fetch;
 const reply=(o,s=200)=>new Response(typeof o==='string'?o:JSON.stringify(o),{status:s});
 const p2=n=>String(n).padStart(2,'0'),day=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
 const parseDay=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
 const get=()=>{try{return localStorage.getItem(K)||''}catch(e){return ''}};


 const download=url=>window.__download(url);

 /* 해석 */
 function parse(text){
  if(!text.includes('BEGIN:VCALENDAR'))throw new Error('캘린더 형식이 아닙니다. 비공개 주소(iCal 형식)인지 확인해 주세요.');
  const root=new ICAL.Component(ICAL.parse(text));
  root.getAllSubcomponents('vtimezone').forEach(z=>ICAL.TimezoneService.register(z));
  const by={};
  root.getAllSubcomponents('vevent').forEach(v=>{const u=v.getFirstPropertyValue('uid')||Math.random();
   const g=by[u]||(by[u]={m:null,x:[]});if(v.hasProperty('recurrence-id'))g.x.push(v);else g.m=v});
  return Object.values(by);
 }
 function expand(groups,from,to){
  const out=[],limit=parseDay(to);limit.setDate(limit.getDate()+60);
  const add=(ev,s,e)=>{
   if(!s||ev.component.getFirstPropertyValue('status')==='CANCELLED')return;
   const title=ev.summary||'(제목 없음)';
   if(s.isDate){   // 종일 일정: 걸쳐 있는 날마다 표시 (끝 날짜는 포함하지 않음)
    const d=new Date(s.year,s.month-1,s.day),end=e?new Date(e.year,e.month-1,e.day):null;
    let n=0;do{const k=day(d);if(k>=from&&k<=to)out.push({date:k,allday:true,start:'',end:'',title});d.setDate(d.getDate()+1)}while(end&&d<end&&++n<400);
   }else{
    const d=s.toJSDate(),k=day(d),x=e?e.toJSDate():null,hm=v=>p2(v.getHours())+':'+p2(v.getMinutes());if(k>=from&&k<=to)out.push({date:k,allday:false,start:hm(d),end:x&&x>d&&day(x)===k?hm(x):'',title});
   }};
  for(const g of groups){
   try{
    if(!g.m){g.x.forEach(v=>{const ev=new ICAL.Event(v);add(ev,ev.startDate,ev.endDate)});continue}
    const ev=new ICAL.Event(g.m,{exceptions:g.x});
    if(!ev.isRecurring()){add(ev,ev.startDate,ev.endDate);continue}
    const it=ev.iterator();let t,n=0;
    while((t=it.next())&&n++<40000){if(t.toJSDate()>limit)break;const o=ev.getOccurrenceDetails(t);add(o.item,o.startDate,o.endDate)}
   }catch(e){console.warn('일정 하나를 건너뜀',e)}
  }
  return out.sort((a,b)=>a.date!==b.date?(a.date<b.date?-1:1):a.allday!==b.allday?(a.allday?-1:1):a.start<b.start?-1:a.start>b.start?1:0);
 }

 let groups=null,updated=0,tried=0,err='',busy=null;
 function refresh(){
  if(busy)return busy;
  const url=get();tried=Date.now();
  busy=download(url).then(t=>{if(url!==get())return;groups=parse(t);updated=Math.floor(Date.now()/1000);err=''})
   .catch(e=>{err=e.message}).finally(()=>{busy=null});
  return busy;
 }

 window.fetch=async(u,o)=>{
  const url=String(u&&u.url||u);
  if(!url.startsWith('/api/cal'))return prev(u,o);
  if(o&&o.method==='POST'){
   let a=String(JSON.parse(o.body).url||'').trim().replace(/^webcal:/i,'https:');
   if(!a){try{localStorage.removeItem(K)}catch(e){}groups=null;err='';updated=0;setTimeout(()=>{loadDday();loadAgenda()});return reply({})}
   if(!/^https:\/\/calendar\.google\.com\/calendar\/ical\/\S+\.ics$/.test(a))return reply('「비공개 주소(iCal 형식)」를 넣어 주세요. https://calendar.google.com/calendar/ical/ 로 시작하고 .ics 로 끝납니다.',400);
   try{const g=parse(await download(a));localStorage.setItem(K,a);groups=g;updated=Math.floor(Date.now()/1000);tried=Date.now();err=''}
   catch(e){return reply(e.message,400)}
   setTimeout(()=>{loadDday();loadAgenda()});return reply({});
  }
  if(!get())return reply({connected:false,ok:false,err:'',updated:0,items:[]});
  if(Date.now()-tried>(err?60000:5*60000))await refresh();else if(busy)await busy;
  const q=new URL(url,location.href).searchParams,today=day(new Date());
  const from=q.get('from')||today,to=q.get('to')||from;
  return reply({connected:true,ok:!!groups,err,updated,items:groups?expand(groups,from,to):[]});
 };
})();
