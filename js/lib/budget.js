/* ===== 사업소 예산: 시약 단가, 연도별 배정액, 집행 금액 ===== */
/* 시약별 기준 단가 (원/단위). 목록에 없는 시약은 이름으로 정해지는 가상 단가를 쓴다 (같은 이름이면 늘 같다) */
const CHEM_PRICE={'염산 35%':[4500,'L'],'황산 98%':[3800,'L'],'수산화나트륨 50%':[2200,'L'],'차아염소산나트륨 12%':[1200,'L'],'폴리염화알루미늄 17%':[850,'L'],'페놀 표준물질':[450,'mL']};
function unitPrice(name,unit){
  const u=unit||'L',p=CHEM_PRICE[String(name||'').trim()];
  if(p){if(p[1]===u)return p[0];if(p[1]==='L'&&u==='mL')return Math.round(p[0]/1000);if(p[1]==='mL'&&u==='L')return p[0]*1000}
  let h=0;for(const ch of String(name||'시약'))h=(h*31+ch.charCodeAt(0))>>>0;
  const base=[2200,3200,4800,5600,7500][h%5];
  return u==='mL'||u==='g'?Math.round(base/10):base;
}
const amtOf=p=>p.amt!=null&&p.amt!==''?+p.amt:Math.round((+p.qty||0)*unitPrice(p.name,p.unit));
const estOf=q=>q.est!=null&&q.est!==''?+q.est:Math.round((+q.qty||0)*unitPrice(q.name,q.unit||'L'));
const won=n=>Math.round(+n||0).toLocaleString('ko-KR')+'원';
const manwon=n=>{const v=Math.round(+n||0);if(!v)return '0원';const a=Math.abs(v);return a>=1e8?(v/1e8).toFixed(1).replace(/\.0$/,'')+'억원':a>=1e4?Math.round(v/1e4).toLocaleString('ko-KR')+'만원':v.toLocaleString('ko-KR')+'원'};
const curYear=()=>today().slice(0,4);
const budgetRec=(site,year=curYear())=>(db.budgets||[]).find(b=>b.site===site&&String(b.year)===String(year));
const budgetAmt=(site,year=curYear())=>+(budgetRec(site,year)?budgetRec(site,year).amount:0)||0;
const buysOf=(site,year=curYear())=>db.purchases.filter(p=>p.site===site&&p.d.startsWith(String(year)));
const spentYear=(site,year=curYear())=>buysOf(site,year).reduce((a,p)=>a+amtOf(p),0);
const spentMonth=(site,ym)=>db.purchases.filter(p=>p.site===site&&p.d.startsWith(ym)).reduce((a,p)=>a+amtOf(p),0);
const pendReqOf=site=>db.requests.filter(q=>q.site===site&&q.st==='pending');
const pendEst=site=>pendReqOf(site).reduce((a,q)=>a+estOf(q),0);
/* 과목: 시약 용도로 나눈다 (수처리용 → 정수 약품비, 실험실용 → 수질분석 시약비) */
const BG_CATS=['정수 약품비','수질분석 시약비','기타'];
const buyCat=p=>{const it=db.items.find(r=>r.name===p.name&&r.site===p.site)||db.items.find(r=>r.name===p.name);return it&&it.use==='수처리용'?'정수 약품비':it&&it.use==='실험실용'?'수질분석 시약비':'기타'};
