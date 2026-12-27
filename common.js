// 공통: 저장값 읽기/쓰기, 그림 그리기
const KEY='aw-state';
const DEF={mode:'q',goal:30000,sel:3,names:['은화','준혁'],goalLabel:'내집마련 목표',
 q:[['2025년 4분기',3000,6000],['2026년 1분기',3200,6500],['2026년 2분기',3500,7000],['2026년 3분기',4000,7300]],
 y:[['2023년',1000,2000],['2024년',2000,4000],['2025년',3000,6000],['2026년',4000,7300]]};
function load(){let s=JSON.parse(JSON.stringify(DEF));try{const t=localStorage.getItem(KEY);if(t)s=Object.assign(s,JSON.parse(t))}catch(e){}return s}
let S=load();
function GL(){return((S.goalLabel||'').trim()||'내집마련 목표').slice(0,12)}
function NM(){const n=S.names;return(Array.isArray(n)&&n.length===2&&n[0]&&n[1])?n:['은화','준혁']}
function update(fn){S=load();fn(S);try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
const $=id=>document.getElementById(id);
setInterval(()=>fetch('/ping').catch(()=>{}),2000);
const FONT="'Malgun Gothic','Apple SD Gothic Neo','Noto Sans KR','Noto Sans CJK KR',sans-serif";
const num=n=>Math.round(n).toLocaleString('ko-KR');
const won=n=>{n=Math.round(n);const e=Math.floor(n/10000),m=n%10000;return (((e?e+'억 ':'')+(m?m.toLocaleString('ko-KR')+'만':'')).trim())||'0'};
const short=l=>{let m=l.match(/(\d{4})\s*년\s*(\d)\s*분기/);if(m)return m[1].slice(2)+'.'+m[2]+'Q';
 m=l.match(/^(\d{4})\s*년?$/);if(m)return m[1];return l.length>6?l.slice(0,6):l};
const C={bg:'#e9edf2',card:'#fff',fg:'#17202b',muted:'#5d6b7a',grid:'#e3e8ee',track:'#e6ebf1',c1:'#e07a3f',c2:'#2f6fb5',c3:'#1f3b57',goal:'#2f9e75',chip:'#eef2f6'};
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function niceStep(v){const p=Math.pow(10,Math.floor(Math.log10(v)));const f=v/p;return (f<=1?1:f<=2?2:f<=5?5:10)*p}

function draw(cv,mode,sel,scale,opts){opts=opts||{};
 const cp=!!opts.compact;const W=380,H=cp?263:526;cv.width=W*scale;cv.height=H*scale;
 const c=cv.getContext('2d');c.setTransform(scale,0,0,scale,0,0);
 const rows=S[mode].map(r=>({l:r[0],a:+r[1]||0,b:+r[2]||0}));
 sel=Math.max(0,Math.min(sel,rows.length-1));
 const goal=+S.goal||30000;
 const LT=!!opts.transparent&&document.documentElement.classList.contains('lightbg');
 const P=opts.transparent?(LT?{fg:'#2a1f17',muted:'rgba(42,31,23,.62)',grid:'rgba(42,31,23,.12)',chip:'rgba(42,31,23,.07)',c1:'#e07a3f',c2:'#2f6fb5',c3:'#1f3b57',track:'rgba(42,31,23,.12)',goal:'#2f9e75'}:{fg:'#ffffff',muted:'rgba(255,255,255,.64)',grid:'rgba(255,255,255,.14)',chip:'rgba(255,255,255,.2)',c1:'#ffa062',c2:'#62b4ff',c3:'#eef2ff',track:'rgba(255,255,255,.18)',goal:'#34e8a4'}):C;
 const glass=!!opts.transparent;
 if(!opts.transparent){c.fillStyle=C.bg;c.fillRect(0,0,W,H)}
 if(!glass){c.fillStyle=C.card;rr(c,12,12,W-24,H-24,28);c.fill()}   // 유리 카드는 CSS(.gl)가 그림
 const x0=30,cw=320;
 c.textBaseline='alphabetic';
 
 const cur=rows[sel],tot=cur.a+cur.b,prev=sel>0?rows[sel-1].a+rows[sel-1].b:null;
 if(cp)cv._totRight=0;else{
c.textAlign='left';c.fillStyle=P.fg;c.font=`800 28px ${FONT}`;if(glass&&!LT){c.shadowColor='rgba(0,0,0,.35)';c.shadowBlur=6;c.shadowOffsetY=2}c.fillText(num(tot),x0,104);c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;cv._totRight=x0+c.measureText(num(tot)).width;
 c.fillStyle=P.muted;c.font=`400 14px ${FONT}`;
 {// 직전 대비: 은화, 준혁 각각의 증감액 (플러스 초록, 마이너스 빨강)
  const pr=sel>0?rows[sel-1]:null,gc=glass?(LT?'#1f8a63':'#8dffc4'):'#1f8a63',rc=glass?(LT?'#c93a32':'#ff8a82'):'#c93a32';
  let px=x0;const put=(t,col,bold)=>{c.fillStyle=col;c.font=bold?`700 16px ${FONT}`:`400 14px ${FONT}`;c.fillText(t,px,124);px+=c.measureText(t).width};
  const d=v=>(v>0?'+':v<0?'−':'')+num(Math.abs(v)),col=v=>v>0?gc:v<0?rc:P.muted;
  put('직전대비 : ',P.muted);
  if(pr){put(NM()[0]+' ',P.muted);put(d(cur.a-pr.a),col(cur.a-pr.a),1);put(', ',P.muted);put(NM()[1]+' ',P.muted);put(d(cur.b-pr.b),col(cur.b-pr.b),1)}
  else put('-',P.muted);
 }
}
 // chart
 const L=x0+34,R=x0+cw,T=cp?44:148,base=cp?196:300,ph=base-T,pw=R-L;
 const mx=Math.max(1,...rows.map(r=>r.a+r.b));
 const step=niceStep(mx/3),top=step*Math.ceil(mx*1.12/step);
 const y=v=>base-v/top*ph;
 c.font=`400 12px ${FONT}`;
 for(let t=0;t<=top+1e-6;t+=step){c.strokeStyle=P.grid;c.lineWidth=1;c.beginPath();c.moveTo(L,y(t));c.lineTo(R,y(t));c.stroke();
  c.fillStyle=P.muted;c.textAlign='right';c.fillText(num(t),L-5,y(t)+3)}
 const gw=pw/rows.length,bw=15,gap=3;
 cv._groups={L,gw,n:rows.length,W};
 rows.forEach((r,i)=>{
  const vals=[r.a,r.b,r.a+r.b],cols=[P.c1,P.c2,P.c3];
  const gx=L+gw*i,bx=gx+(gw-(bw*3+gap*2))/2;
  vals.forEach((v,k)=>{const x=bx+k*(bw+gap),yy=y(v);if(v<=0)return;
   let f=cols[k];if(glass){f=c.createLinearGradient(0,yy,0,base);f.addColorStop(0,cols[k]);f.addColorStop(1,k===2&&!LT?'rgba(233,238,255,.55)':cols[k]+'aa');if(!LT){c.shadowColor='rgba(0,0,0,.35)';c.shadowBlur=4;c.shadowOffsetY=2}}
   c.fillStyle=f;c.beginPath();c.roundRect(x,yy,bw,base-yy,[3,3,0,0]);c.fill();c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0});
  c.fillStyle=P.fg;c.font=`700 12.5px ${FONT}`;c.textAlign='center';
  if(!cp)c.fillText(num(r.a+r.b),bx+2*(bw+gap)+bw/2,y(r.a+r.b)-4);
  c.fillStyle=i===sel?P.fg:P.muted;c.font=`${i===sel?700:400} 12px ${FONT}`;c.fillText(short(r.l),gx+gw/2,base+16);
 });
 if(!cp){
 // legend
 let lx=x0,ly=348;c.textAlign='left';c.font=`400 13px ${FONT}`;
 [[NM()[0],P.c1],[NM()[1],P.c2],['합산',P.c3]].forEach(([n,col])=>{
  c.fillStyle=col;rr(c,lx,ly-8,8,8,2);c.fill();c.fillStyle=P.muted;c.fillText(n,lx+13,ly);lx+=13+c.measureText(n).width+14});
 // detail
 c.fillStyle=glass?(LT?'rgba(42,31,23,.06)':'rgba(255,255,255,.13)'):P.chip;rr(c,x0,362,cw,74,14);c.fill();if(glass){c.strokeStyle=LT?'rgba(42,31,23,.12)':'rgba(255,255,255,.24)';c.lineWidth=1;c.stroke()}
 [[NM()[0],cur.a],[NM()[1],cur.b],['합산',tot]].forEach(([n,v],i)=>{
  const yy=383+i*20;c.font=`${i==2?600:400} 14px ${FONT}`;c.fillStyle=P.fg;c.textAlign='left';c.fillText(n,x0+12,yy);
  c.font=`600 14px ${FONT}`;c.textAlign='right';c.fillText(num(v),x0+cw-12,yy)});
 // goal
 const p=tot/goal;
 c.font=`400 13px ${FONT}`;c.fillStyle=P.muted;c.textAlign='left';c.fillText(`${GL()} ${num(goal)}`,x0,458);
 c.font=`700 13px ${FONT}`;c.fillStyle=P.fg;c.textAlign='right';c.fillText((p*100).toFixed(1)+'%',x0+cw,458);
 c.fillStyle=P.track;rr(c,x0,466,cw,8,4);c.fill();
 {let gf=P.goal;if(glass){gf=c.createLinearGradient(x0,0,x0+cw,0);gf.addColorStop(0,LT?'#7bc96f':'#c6ff7a');gf.addColorStop(1,LT?'#2f9e75':'#20e0a0');if(!LT){c.shadowColor='rgba(60,240,170,.6)';c.shadowBlur=6}}c.fillStyle=gf;rr(c,x0,466,Math.max(0,Math.min(p,1))*cw,8,4);c.fill();c.shadowColor='transparent';c.shadowBlur=0}
 }
}
