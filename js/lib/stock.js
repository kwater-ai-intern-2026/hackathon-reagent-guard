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
/* 비커 색: 가득 찼을 때 양의 50% 이상 여유(민트), 30% 이상 보통(노랑), 30% 미만 부족(코랄). k는 남은 양 글자색(.lv)에도 쓴다 */
function level(r){
  const p=pct(r);if(p===null)return{p,k:'none',c:['#94A3B8','#64748B','148,163,184'],n:'모름'};
  if(p>=MID)return{p,k:'ok',c:['#5EEAD4','#0D9488','46,230,197'],n:'여유'};
  if(p>=30)return{p,k:'mid',c:['#FDE68A','#D97706','251,191,36'],n:'보통'};
  return{p,k:'low',c:['#FF8FA3','#E11D48','255,77,109'],n:'부족'};
}
/* 물결치는 비커 (움직임은 glass.css). 그림마다 색 번호(id)가 겹치지 않게 센다 */
let bkN=0;
function beaker(r,size=40){
  const l=level(r),[a,b,g]=l.c,h=l.p===null||+r.left<=0?0:Math.max(4,l.p*.35),y=+(51-h).toFixed(1),t=+(y-3).toFixed(1),id='bk'+(++bkN),px=Math.round(size*1.2);
  return `<svg class="bk" width="${px}" height="${px}" viewBox="6 6 52 52" fill="none" aria-hidden="true"><defs><clipPath id="${id}c"><path d="M19 15H45V45C45 48.3 42.3 51 39 51H25C21.7 51 19 48.3 19 45V15Z"/></clipPath><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect x="6.5" y="6.5" width="51" height="51" rx="14" fill="#0D203B" stroke="rgba(${g},.4)"/>${h?`<g clip-path="url(#${id}c)"><path class="wv" d="M10 ${y}Q16 ${t} 22 ${y}T34 ${y}T46 ${y}T58 ${y}T70 ${y}V56H10Z" fill="url(#${id}g)"/><circle class="b1" cx="27" cy="47" r="1.5" fill="#fff"/>${l.k==='low'?'':'<circle class="b2" cx="36" cy="48" r="1.2" fill="#fff"/>'}</g>`:''}<path d="M16 14H46V45C46 48.8 42.8 52 39 52H25C21.2 52 18 48.8 18 45V18L15 14Z" stroke="#CBD5E1" stroke-width="2" stroke-linejoin="round"/>${l.p===null?'<text x="32" y="39" text-anchor="middle" font-size="18" font-weight="700" fill="#CBD5E1">?</text>':''}</svg>`;
}
/* 남은 양 글자: 비커와 같은 색 */
const qtyLv=(r,none='비어 있음')=>r.qty?`<span class="lv ${level(r).k}"><b>${esc(r.qty)}</b>${pct(r)===null?'':` <span class="pc">(${pct(r)}%)</span>`}</span>`:`<span class="dim">${none}</span>`;
const levelText=r=>{const l=level(r);return l.p===null?'남은 양 모름':`남은 양 ${qtyText(r)}, 기준량의 ${l.p}%, ${l.n}`};
const PC={now:'stop',soon:'ask',ok:'new',done:'view',none:'view'},PT={now:'발주 필요',soon:'2주 안에 발주',ok:'여유 있음',done:'발주함',none:'계산 못 함'};
