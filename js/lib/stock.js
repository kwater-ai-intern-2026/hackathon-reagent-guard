/* ===== 9. 남은 양과 구입 시기 ===== */
const UNITS=['L','mL','kg','g','병','개'];
const SAME={L:['L','mL'],mL:['mL','L'],kg:['kg','g'],g:['g','kg']},BIG={L:1000,kg:1000};
/* 사용하고 남는 양. 단위가 달라도(L와 mL, kg와 g) 맞춰 뺀다 */
const spent=(r,n,u)=>+(r.left-n*(BIG[u]||1)/(BIG[r.unit]||1)).toFixed(6);
const addDay=(d,n)=>{const t=new Date(d+'T12:00:00');t.setDate(t.getDate()+n);return t.getFullYear()+'-'+pad(t.getMonth()+1)+'-'+pad(t.getDate())};
const days=(a,b)=>Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5);
const num=v=>Number(v).toLocaleString('ko-KR',{maximumFractionDigits:3});
const qtyText=r=>r.left===''||r.left==null?'':num(r.left)+' '+r.unit;
/* 하루 사용량: 7일 이상 떨어진 기록이 있으면 기록으로, 없으면 직접 적은 값으로 */
function rate(r){
  const h=r.hist||[];let s=0;for(let i=1;i<h.length;i++)if(h[i].fill)s=i;const k=h.slice(s),a=k[0],b=k[k.length-1];
  if(k.length>1&&days(a.d,b.d)>=7&&a.q>b.q)return{v:(a.q-b.q)/days(a.d,b.d),by:`${a.d}~${b.d} 기록으로 계산`};
  return r.daily>0?{v:+r.daily,by:'직접 적은 사용량'}:null;
}
/* 기준량(가득 찼을 때) 대비 남은 비율. 20% 이하면 발주해야 하는 것으로 본다 */
const LOW=20,MID=50;
const pct=r=>r.left===''||r.left==null||!(r.full>0)?null:Math.max(0,Math.min(100,Math.round(r.left/r.full*100)));
function plan(r){
  const h=r.hist||[],last=h[h.length-1],u=rate(r),p=pct(r);let o={};
  if(r.left===''||r.left==null||!last)return{s:r.ordered?'done':'none',t:r.ordered?'발주함':'남은 양을 적으세요'};
  if(u){const out=+r.left<=0?last.d:addDay(last.d,Math.min(Math.floor(r.left/u.v),3650)),end=r.exp&&r.exp<out?r.exp:out;o={u,out,end,order:addDay(end,-(+r.lead+ +r.spare)),byExp:end!==out}}
  else if(expired(r))o={end:r.exp,order:r.exp,byExp:true};
  o.need=+r.left<=0?'다 썼습니다':o.byExp&&o.order<=today()?'유효기간이 '+(r.exp<today()?'지났습니다':'곧 끝납니다'):p!==null&&p<=LOW?'기준량의 '+LOW+'% 이하입니다':o.order&&o.order<=today()?'발주할 날이 되었습니다':'';
  if(r.ordered)return{...o,s:'done',t:'발주함'};
  if(o.need)return{...o,s:'now',t:'발주 필요'};
  if(!o.order)return{...o,s:'none',t:'사용량을 적으면 발주할 날을 계산합니다'};
  return{...o,s:days(today(),o.order)<=14?'soon':'ok',t:o.order+'까지 발주'};
}
/* 비커: 여유 #00B9ED, 중간 #FF9933, 발주할 때 빨강 */
function level(r){
  const p=pct(r),q=plan(r);if(p===null)return{p,c:'#c3ccd5',n:'모름'};
  if(q.need)return{p,c:'#dc2626',n:'발주 필요'};
  if(p<=MID||q.order&&days(today(),q.order)<=14)return{p,c:'#ff9933',n:'중간'};
  return{p,c:'#00b9ed',n:'여유'};
}
function beaker(r,size=40){
  const l=level(r),h=l.p===null||+r.left<=0?0:Math.max(3,Math.round(l.p*.31)),y=39-h,k=Math.min(4,h);
  return `<svg class="bk" width="${size}" height="${Math.round(size*1.1)}" viewBox="0 0 40 44" aria-hidden="true">${h?`<path d="M8 ${y}H32V${39-k}a${k} ${k} 0 0 1-${k} ${k}H${8+k}a${k} ${k} 0 0 1-${k}-${k}z" fill="${l.c}"/><ellipse cx="20" cy="${y}" rx="12" ry="1.600" fill="#fff" opacity=".45"/>`:''}<path d="M4 4h32M7 4v31a5 5 0 0 0 5 5h16a5 5 0 0 0 5-5V4" fill="none" stroke="#3d4a57" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 15.700h6M28 23.500h4M26 31.200h6" stroke="#3d4a57" stroke-width="1.400" stroke-linecap="round"/>${l.p===null?'<text x="19" y="28" text-anchor="middle" font-size="16" font-weight="700" fill="#52606d">?</text>':''}</svg>`;
}
const levelText=r=>{const l=level(r);return l.p===null?'남은 양 모름':`남은 양 ${qtyText(r)}, 기준량의 ${l.p}%, ${l.n}`};
const PC={now:'stop',soon:'ask',ok:'new',done:'view',none:'view'},PT={now:'발주 필요',soon:'2주 안에 발주',ok:'여유 있음',done:'발주함',none:'계산 못 함'};
