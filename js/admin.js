/* ===== 관리자 모드: 대시보드 · 구입 승인 · 구입 이력 · 약품 현황 · 사용자 관리 / 사업장의 구입 요청 ===== */
const sObj=id=>SITES.find(s=>s.id===id)||{id,name:id||'-',region:''};
const sCell=id=>{const s=sObj(id);return `<b>${esc(s.name)}</b><div class="dim">${esc(s.region)}</div>`};
const RQ={pending:['ask','승인 대기'],approved:['new','승인됨'],rejected:['old','반려됨']};
const rqChip=q=>`<span class="chip ${RQ[q.st][0]}">${RQ[q.st][1]}</span>`;
function siteStat(id){const a=itemsOf(id);return{n:a.length,need:a.filter(r=>plan(r).s==='now').length,msds:a.filter(r=>r.st!=='new').length,exp:a.filter(r=>!r.exp||expired(r)).length,pend:db.requests.filter(q=>q.site===id&&q.st==='pending').length}}
const allStat=()=>SITES.map(s=>({s,...siteStat(s.id)}));
const arrow='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
const qLabel=q=>`${num(q.qty)} ${esc(q.unit)}`;
const empty=(t,s='')=>`<div class="pad" style="text-align:center;padding:40px 20px"><p><b>${t}</b></p>${s?`<p class="dim">${s}</p>`:''}</div>`;
const hbars=(rows,max)=>`<div class="hbs">${rows.map(([n,v])=>`<div class="hb" title="${esc(n)}: ${v}건"><span>${esc(n)}</span><div class="tr"><i style="width:${max?Math.max(v?3:0,Math.round(v/max*100)):0}%"></i></div><b>${v}<small>건</small></b></div>`).join('')}</div>`;
const aSel=(k,opts,v,label)=>`<label class="af"><span>${label}</span><select data-adm="${k}" data-cb>${opts.map(([a,b])=>`<option value="${esc(a)}" ${String(a)===String(v)?'selected':''}>${esc(b)}</option>`).join('')}</select></label>`;
const siteOpts=rg=>[['','전체 사업장'],...SITES.filter(s=>!rg||s.region===rg).map(s=>[s.id,s.name])];
const regOpts=()=>[['','전체 유역본부'],...regions().map(r=>[r,r])];

/* 월별 구입 추이: 왼쪽에서 오른쪽으로 그려지는 선 그림 */
function trend(ms,mv){
  const mx=Math.max(1,...mv),X=i=>30+i*74,Y=v=>+(110-v/mx*82).toFixed(1),L=mv.length-1;
  const line=mv.map((v,i)=>i?`C${X(i)-37} ${Y(mv[i-1])} ${X(i)-37} ${Y(v)} ${X(i)} ${Y(v)}`:`M30 ${Y(v)}`).join('');
  return `<svg class="trend" viewBox="0 0 430 138" role="img" aria-label="월별 구입 건수: ${ms.map((m,i)=>+m.slice(5)+'월 '+mv[i]+'건').join(', ')}"><defs><linearGradient id="trg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#38BDF8" stop-opacity=".34"/><stop offset="1" stop-color="#2EE6C5" stop-opacity="0"/></linearGradient><clipPath id="trc"><rect class="trr" x="0" y="-10" width="430" height="160"/></clipPath></defs>
    <path d="M20 28H410M20 69H410" stroke="rgba(255,255,255,.09)" stroke-dasharray="3 3"/><path d="M20 110H410" stroke="rgba(255,255,255,.16)"/>
    <g clip-path="url(#trc)"><path d="${line}L${X(L)} 110H30Z" fill="url(#trg)"/><path d="${line}" fill="none" stroke="#5EEAD4" stroke-width="2.5" stroke-linecap="round"/>
    ${mv.map((v,i)=>`<circle cx="${X(i)}" cy="${Y(v)}" r="${i===L?4.5:3.5}" fill="${i===L?'#5EEAD4':'#09172C'}" stroke="#5EEAD4" stroke-width="2"/><text class="v${i===L?' on':''}" x="${X(i)}" y="${Y(v)-(i===L?13:10)}">${v}</text>`).join('')}</g>
    <circle class="trp" cx="${X(L)}" cy="${Y(mv[L])}" r="7" fill="none" stroke="#5EEAD4" stroke-width="1.5"/>
    ${ms.map((m,i)=>`<text class="${i===L?'on':''}" x="${X(i)}" y="131">${+m.slice(5)}월</text>`).join('')}</svg>`;
}
/* 유역본부별 구입: 가리키거나 누른 본부가 도드라지는 고리 그림. 색은 많은 순서대로 쓴다 */
const DNC=['#2EE6C5','#38BDF8','#4C8DF6','#A78BFA','#F0ABFC','#FBBF24','#94A3B8'];
function donut(reg){
  const a=reg.filter(r=>r[1]),z=reg.filter(r=>!r[1]),t=a.reduce((n,r)=>n+r[1],0);if(!t)return '<p class="dim">아직 승인된 구입이 없습니다.</p>';
  let at=0;const gap=a.length>1?1:0,pc=v=>(v/t*100).toFixed(1)+'%';
  return `<div class="dn"><div class="dnr"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="45" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="12"/>
    ${a.map((r,i)=>{const w=r[1]/t*100,o=at;at+=w;return `<circle class="dns" data-dn="${i}" cx="60" cy="60" r="45" pathLength="100" fill="none" style="--c:${DNC[i%DNC.length]}" stroke-dasharray="${Math.max(.5,w-gap).toFixed(2)} 100" stroke-dashoffset="${(-o).toFixed(2)}"/>`}).join('')}</svg><div class="dnm" aria-hidden="true"><span></span><strong></strong><small></small></div></div>
    <ul class="dnl">${a.map((r,i)=>`<li><button type="button" data-dn="${i}" data-n="${esc(r[0])}" data-c="${r[1]}건" data-p="${pc(r[1])}" style="--c:${DNC[i%DNC.length]}"><i></i><span>${esc(r[0])}</span><b>${r[1]}건</b><span class="sr">${pc(r[1])}</span></button></li>`).join('')}${z.length?`<li class="dnz"><i></i><span>${z.map(r=>esc(r[0])).join(' / ')}</span><b>0건</b></li>`:''}</ul></div>`;
}
function dnPick(i){
  const b=document.querySelector(`.dnl [data-dn="${i}"]`);if(!b)return;S.dn=i;
  document.querySelectorAll('.dn [data-dn]').forEach(e=>e.classList.toggle('on',e.dataset.dn===String(i)));
  const m=document.querySelector('.dnm');m.style.setProperty('--c',b.style.getPropertyValue('--c'));['n','c','p'].forEach((k,x)=>m.children[x].textContent=b.dataset[k]);
}
['mouseover','focusin','click'].forEach(t=>document.addEventListener(t,e=>{const b=e.target.closest&&e.target.closest('.dn [data-dn]');if(b)dnPick(b.dataset.dn)}));
/* 화면에 들어올 때만 움직인다. 승인 등으로 다시 그릴 때는 그대로 둔다 */
function dashIn(play){
  dnPick(document.querySelector(`.dnl [data-dn="${S.dn}"]`)?S.dn:0);
  const e=$('#trn');if(!play||!e||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const n=+e.textContent,t0=performance.now(),tick=t=>{if(!e.isConnected)return;const p=Math.min(1,Math.max(0,(t-t0)/1150));e.textContent=Math.round((1-Math.pow(1-p,3))*n);if(p<1)requestAnimationFrame(tick)};requestAnimationFrame(tick);
}
function admDash(){
  const play=!document.querySelector('#main .dash');
  const st=allStat(),pend=db.requests.filter(q=>q.st==='pending'),ym=today().slice(0,7),mon=db.purchases.filter(p=>p.d.startsWith(ym));
  const sum=k=>st.reduce((a,x)=>a+x[k],0),cnt=k=>st.filter(x=>x[k]).length;
  const tile=(l,v,sub,go,c='')=>`<button class="tile" data-act="go" data-v="${go}"><span>${l}</span><strong class="${v?c:''}">${v}</strong><span class="dim">${sub}</span></button>`;
  const months=[...Array(6)].map((_,i)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-5+i);return d.getFullYear()+'-'+pad(d.getMonth()+1)}),mv=months.map(m=>db.purchases.filter(p=>p.d.startsWith(m)).length);
  const reg=regions().map(r=>[r,db.purchases.filter(p=>sObj(p.site).region===r).length]).sort((a,b)=>b[1]-a[1]),
    watch=st.filter(x=>x.n&&(x.need||x.msds||x.exp||x.pend)).sort((a,b)=>(b.need*3+b.pend*2+b.msds+b.exp)-(a.need*3+a.pend*2+a.msds+a.exp)).slice(0,5),
    logs=db.log.slice(0,5);
  return `<div class="dash ${play?'play':''}"><div class="kpis" role="group" aria-label="전체 현황">
    ${tile('승인 대기 요청',pend.length,pend.length?`가장 오래된 요청 ${days(pend.map(q=>q.when).sort()[0].slice(0,10),today())}일 전`:'모두 처리함','adm_req')}
    ${tile('발주 필요 시약',sum('need'),`${cnt('need')}개 사업장`,'adm_stock','red')}
    ${tile('이번 달 구입',mon.length,`${new Set(mon.map(p=>p.site)).size}개 사업장`,'adm_buy','mint')}
    ${tile('MSDS 확인 필요',sum('msds'),`${cnt('msds')}개 사업장`,'adm_stock','amber')}
    ${tile('유효기간 확인',sum('exp'),`${cnt('exp')}개 사업장`,'adm_stock')}
    ${tile('등록 사용자',db.users.length,`${new Set(db.users.map(u=>u.site)).size}개 사업장`,'adm_users')}</div>
  <div class="dg1">
    <section class="card pad"><div class="row between"><div><h2 class="t">월별 구입 건수 추이</h2><p class="dim">최근 6개월 · 승인된 구입</p></div><p class="trh"><b><span id="trn">${mv[5]}</span>건</b> / ${+months[5].slice(5)}월</p></div>${trend(months,mv)}</section>
    <section class="card pad"><div class="row between"><h2 class="t">유역본부별 구입 건수</h2><button class="lnk" data-act="go" data-v="adm_buy">구입 이력 보기</button></div>${donut(reg)}</section></div>
  <div class="dg2">
    <section class="card pad"><div class="row between"><h2 class="t">승인 대기 요청 <span class="cnt ${pend.length?'red':''}">${pend.length}</span></h2><button class="lnk" data-act="go" data-v="adm_req">전체 보기</button></div>
      ${pend.length?`<ul class="reqs">${pend.slice(0,5).map(q=>`<li><div class="gr"><b>${esc(q.name)} <span class="dim">${qLabel(q)}</span></b><div class="dim">${esc(sObj(q.site).region)} · <button class="lnk" data-act="admsite" data-id="${q.site}">${esc(sObj(q.site).name)}</button> · ${esc(q.by)} · ${esc(q.when.slice(5,10))}</div><div>${esc(q.reason)}</div></div><div class="row"><button class="btn" data-act="rej" data-id="${q.id}" aria-label="${esc(q.name)} 요청 반려">반려</button><button class="btn main" data-act="apr" data-id="${q.id}" aria-label="${esc(q.name)} 요청 승인">승인</button></div></li>`).join('')}</ul>`:empty('대기 중인 요청이 없습니다')}</section>
    <div class="dgr"><section class="card pad"><div class="row between"><h2 class="t">살펴볼 사업장</h2><button class="lnk" data-act="go" data-v="adm_stock">전체 현황</button></div>
      ${watch.length?`<ul class="watch">${watch.map(x=>`<li><button data-act="admsite" data-id="${x.s.id}"><span class="gr"><b>${esc(x.s.name)}</b><span class="dim">${esc(x.s.region)}</span></span><span class="tags">${x.need?`<span class="chip stop">발주 ${x.need}</span>`:''}${x.pend?`<span class="chip ask">요청 ${x.pend}</span>`:''}${x.msds?`<span class="chip warn">MSDS ${x.msds}</span>`:''}${x.need||x.pend||x.msds?'':`<span class="chip view">유효기간 ${x.exp}</span>`}</span></button></li>`).join('')}</ul>`:'<p class="dim">특별히 살펴볼 사업장이 없습니다.</p>'}</section>
    <section class="card pad"><h2 class="t">최근 활동</h2>${logs.length?`<ol class="acts">${logs.map(l=>`<li class="${/적음|고침|폐기|중지|반려|취소/.test(l.what)?'w':''}"><b>${esc(l.what)}</b><span class="dim">${esc(sObj(l.site).name)} · ${esc(l.who)} · ${esc(l.when.slice(5))}</span></li>`).join('')}</ol>`:'<p class="dim">기록이 없습니다.</p>'}</section></div></div></div>`;
}

/* ===== 관리자 화면 공통 ===== */
/* 제목 옆 표시와 오른쪽 안내 */
function admHead(v){
  if(v==='adm_buy')return['승인 완료 기준',`누적 구입 ${db.purchases.length}건`];
  if(v==='adm_stock')return[allStat().filter(x=>x.n).length+'개 사업장','여유 50% 이상 · 보통 30% 이상 · 부족 30% 미만'];
  if(v==='adm_users')return[db.users.length+'명 등록','사업장 발령과 사용자 정보'];
  return['관리자',''];
}
const finder=(k,ph)=>`<label class="sbox fnd"><span class="sr">${ph}</span><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.500"/><path d="m20 20-4.300-4.300"/></svg><input type="search" data-adm="${k}" value="${esc(S[k]||'')}" placeholder="${ph}"></label>`;
const kpi=(l,v,u='',sub='',c='')=>`<div class="card kp"><span>${l}</span><p><strong class="${c}">${v}</strong>${u?`<small>${u}</small>`:''}${sub?`<span class="dim">${sub}</span>`:''}</p></div>`;
/* 좁은 화면에서는 오른쪽 칸이 아래에 있으므로, 고르면 그쪽으로 내려간다 */
const toPane=()=>{const p=$('#pane');if(p&&matchMedia('(max-width:1100px)').matches)p.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
/* 오른쪽 칸은 목록에서 하나를 누르면 열리고, 닫기·Esc·같은 항목을 다시 누르면 닫힌다 */
const shut='<button class="shut" data-act="pclose" aria-label="닫기"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>';
function pickIn(k,id){const was=S[k];S[k]=was===id?'':id;keep();if(S[k]){if(!was)$('#pane').classList.add('in');toPane()}}
/* 왼쪽 목록의 스크롤 자리를 지키며 다시 그린다 */
function keep(){const y=($('#mdl')||{}).scrollTop||0,a=document.activeElement,id=a&&a.dataset&&a.closest('#mdl')?a.dataset.id:null;render();const m=$('#mdl');if(m){m.scrollTop=y;const b=id&&m.querySelector(`[data-id="${id}"]`);if(b)b.focus({preventScroll:true})}}

/* ===== 구입 승인: 왼쪽 요청 목록, 오른쪽 자세한 내용과 처리 ===== */
const reqItem=q=>get(q.item)||db.items.find(r=>r.site===q.site&&r.name===q.name);
function admReq(){
  const f=S.aq||'pending',sf=S.as||'',all=db.requests.filter(q=>!sf||q.site===sf),n=k=>all.filter(q=>k==='all'||q.st===k).length,rows=all.filter(q=>f==='all'||q.st===f).sort((a,b)=>(a.st==='pending'?0:1)-(b.st==='pending'?0:1)||b.when.localeCompare(a.when));
  const seg=[['pending','승인 대기'],['approved','승인됨'],['rejected','반려됨'],['all','전체']],q=rows.find(x=>x.id===S.rq);
  if(!q)S.rq=S.rqm=S.rqn='';
  return `<div class="row between fbar"><div class="seg" role="group" aria-label="요청 상태">${seg.map(([k,t])=>`<button data-act="aq" data-v="${k}" aria-pressed="${f===k}">${t} <b>${n(k)}</b></button>`).join('')}</div>${aSel('as',siteOpts(),sf,'사업장')}</div>
  <div class="md mdr${q?'':' one'}"><section class="card mdl" id="mdl" aria-label="요청 목록">${rows.length?`<ul>${rows.map(x=>`<li><button class="mi" data-act="rqpick" data-id="${x.id}" ${x===q?'aria-current="true"':''}><span class="gr"><b>${esc(x.name)}</b><span class="dim">${esc(sObj(x.site).name)} · ${esc(x.by)}</span></span><span class="mr"><b>${qLabel(x)}</b><span class="${x.st==='approved'?'ok':x.st==='rejected'?'no':'dim'}">${x.st==='pending'?esc(x.when.slice(5,10)):RQ[x.st][1]}</span></span></button></li>`).join('')}</ul>`:empty(f==='pending'?'승인을 기다리는 요청이 없습니다':'해당하는 요청이 없습니다')}</section>
  ${q?`<section class="card pane" id="pane" aria-label="요청 내용">${reqPane(q)}</section>`:''}</div>`;
}
function reqPane(q){
  const s=sObj(q.site),r=reqItem(q),m=S.rqm;
  const foot=q.st!=='pending'?`<span class="dim">${esc(q.ap)} · ${esc(q.at)}</span>${rqChip(q)}`
    :m==='no'?`<label class="w"><span>반려 사유 (요청자에게 보입니다)</span><input type="text" id="rqn" value="${esc(S.rqn||'')}" maxlength="200" placeholder="예: 5 L 이하로 줄여 다시 요청하세요."></label><p class="err w" id="rqe" role="alert" hidden></p><div class="row end"><button class="btn" data-act="rqmode" data-v="">취소</button><button class="btn rej" data-act="rqdo" data-v="no">반려 확정</button></div>`
    :m==='ok'?`<p class="dim w">승인하면 구입 이력에 올라가고, 등록된 시약은 ‘발주함’으로 표시됩니다.</p><div class="row end"><button class="btn" data-act="rqmode" data-v="">취소</button><button class="btn main" data-act="rqdo" data-v="ok">승인 확정</button></div>`
    :`<button class="lnk" data-act="admsite" data-id="${q.site}">사업장 현황 보기</button><div class="row"><button class="btn rej" data-act="rqmode" data-v="no">반려</button><button class="btn main" data-act="rqmode" data-v="ok">승인</button></div>`;
  return `<div class="pt"><div><p class="dim">${esc(s.region)} · ${esc(s.name)}</p><h2>${esc(q.name)}</h2><p class="dim">${esc(q.maker)}</p></div><p class="pq"><span class="dim">요청 수량</span><strong>${qLabel(q)}</strong></p>${shut}</div>
    <dl class="p3"><div><dt>요청자</dt><dd>${esc(q.by)}<small>${esc(q.when.slice(0,10))}</small></dd></div><div><dt>현재 재고</dt><dd>${r?`<span class="nm">${beaker(r,30)}${qtyLv(r,'모름')}</span>`:'신규 시약'}</dd></div><div><dt>필요일</dt><dd>${esc(q.need)||'<span class="dim">적지 않음</span>'}</dd></div></dl>
    <div class="pb"><h3>요청 사유</h3><p>${esc(q.reason)}</p>${q.note?`<div class="pn"><b>${q.st==='rejected'?'반려 사유':'메모'}</b><p>${esc(q.note)}</p></div>`:''}</div><div class="pf">${foot}</div>`;
}

/* ===== 사업장별 구입 이력 ===== */
const buyRows=()=>{const rg=S.br||'',sid=S.bs||'',k=(S.bq||'').trim().toLowerCase();return db.purchases.filter(p=>(!rg||sObj(p.site).region===rg)&&(!sid||p.site===sid)&&(!k||(p.name+p.maker+p.by+p.ap+sObj(p.site).name).toLowerCase().includes(k))).sort((a,b)=>b.d.localeCompare(a.d))};
/* 구입 사유는 승인된 요청에 적혀 있다. 요청 없이 올라온 옛 이력에는 사유가 없다 */
const buyWhy=p=>{const q=db.requests.find(q=>q.st==='approved'&&q.site===p.site&&q.name===p.name&&+q.qty===+p.qty&&q.unit===p.unit&&q.at.slice(0,10)===p.d);return q?q.reason:''};
function admBuy(){
  const all=db.purchases,ym=today().slice(0,7),by=g=>{const m=new Map();all.forEach(p=>{const k=g(p);m.set(k,(m.get(k)||0)+1)});return m},R=[...by(p=>sObj(p.site).region)].sort((a,b)=>b[1]-a[1]),T=by(p=>p.site),rg=S.br||'';
  const so=siteOpts(rg).map(([v,t])=>[v,v?`${t} (${T.get(v)||0}건)`:t]).sort((a,b)=>!a[0]?-1:!b[0]?1:(T.get(b[0])||0)-(T.get(a[0])||0));
  return `<div class="k4">${kpi('총 승인 구입',all.length,'건')}${kpi(`이번 달 (${+ym.slice(5)}월)`,all.filter(p=>p.d.startsWith(ym)).length,'건','','mint')}${kpi('가장 많이 구입한 본부',R[0]?esc(R[0][0]):'없음',R[0]?R[0][1]+'건':'','','tx')}${kpi('구입한 사업장',T.size,'곳')}</div>
  <div class="row between fbar"><div class="row">${aSel('br',regOpts(),rg,'유역본부')}${aSel('bs',so,S.bs||'','사업장')}</div>${finder('bq','시약명, 업체, 요청자 찾기')}</div>
  <section class="card tbl" id="admres">${buyList()}</section>`;
}
function buyList(){
  const rows=buyRows(),on=S.br||S.bs||(S.bq||'').trim();
  return `<div class="row between th1"><b aria-live="polite">${S.bs?esc(sObj(S.bs).name)+' ':''}구입 이력 ${rows.length}건</b><div class="row">${on?'<button class="lnk" data-act="bclear">조건 지우기</button>':''}<button class="btn" data-act="csv">CSV로 내려받기</button></div></div>
    ${rows.length?`<div class="scroll"><table class="list"><thead><tr><th scope="col">승인일</th><th scope="col">사업장 · 요청자</th><th scope="col">시약명 · 제조업체</th><th scope="col">수량</th><th scope="col">사유 · 승인자</th></tr></thead><tbody>${rows.map(p=>{const w=buyWhy(p);return `<tr><td class="n">${esc(p.d)}</td><td><b>${esc(sObj(p.site).name)}</b><div class="dim">${esc(sObj(p.site).region)} · ${esc(p.by)}</div></td><td><b>${esc(p.name)}</b><div class="dim">${esc(p.maker)}</div></td><td class="n"><b class="mint">${qLabel(p)}</b></td><td>${w?esc(w):''}<div class="dim">승인 ${esc(p.ap)}</div></td></tr>`}).join('')}</tbody></table></div>`:empty('조건에 맞는 구입 이력이 없습니다')}`;
}

/* ===== 사업장별 약품 현황: 위에서 사업장을 고르면 아래에 약품이 나온다 ===== */
function admStock(){
  const st=allStat(),has=st.filter(x=>x.n).sort((a,b)=>(b.need*3+b.msds+b.exp)-(a.need*3+a.msds+a.exp)),none0=st.filter(x=>!x.n);if(!has.length)return `<section class="card">${empty('아직 등록된 시약이 없습니다')}</section>`;
  const cur=has.find(x=>x.s.id===S.ss)||has[0],s=cur.s,us=db.users.filter(u=>u.site===s.id);
  const bar=r=>{const p=pct(r),l=level(r),n=p===null?0:p>0?Math.max(1,Math.round(p/10)):0;return `<div class="lvl ${l.k}" role="img" aria-label="${p===null?'남은 양 모름':p+'% '+l.n}"><span class="seg10">${Array.from({length:10},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('')}</span><span class="lpc">${p===null?'':p+'%'}</span><b>${l.n}</b></div>`};
  return `<div class="scs" role="group" aria-label="사업장 고르기">${has.map(x=>`<button class="tile sc" data-act="spick" data-id="${x.s.id}" aria-pressed="${x===cur}"><b>${esc(x.s.name)}</b><span class="dim">${esc(x.s.region)}</span><span class="al">${[x.need&&'발주 '+x.need,x.msds&&'MSDS '+x.msds,x.exp&&'유효기간 '+x.exp].filter(Boolean).join(' · ')||'확인할 것 없음'}</span></button>`).join('')}</div>
  <section class="card tbl"><div class="row between th1"><div><h2 class="t">${esc(s.name)}</h2><p class="dim">${esc(s.region)} · 담당 ${us.length?us.map(u=>esc(u.name)).join(', '):'등록된 사용자 없음'}</p></div><div class="row"><span class="dim">등록 시약 <b class="wh">${cur.n}</b>건</span><button class="btn" data-act="admsite" data-id="${s.id}">요청·구입 내역</button><button class="btn" data-act="siteview" data-id="${s.id}">사업장 화면</button></div></div>
    <div class="scroll"><table class="list"><thead><tr><th scope="col">시약명 · 제조업체</th><th scope="col">남은 양 / 기준량</th><th scope="col">재고 수준</th><th scope="col">유효기간</th><th scope="col">MSDS 상태</th></tr></thead><tbody>${itemsOf(s.id).map(r=>`<tr><td><b>${esc(r.name)}</b><div class="dim">${esc(r.maker)}</div></td><td class="n">${r.qty?esc(r.qty):'<span class="dim">모름</span>'}${+r.full>0?` <span class="dim">/ ${num(r.full)} ${esc(r.unit)}</span>`:''}</td><td>${bar(r)}</td><td class="n">${!r.exp?'<span class="bad">비어 있음</span>':expired(r)?`<span class="bad">${esc(r.exp)} 지남</span>`:esc(r.exp)}</td><td class="${r.st==='new'?'dim':'wr'}">${ST[r.st]}</td></tr>`).join('')}</tbody></table></div></section>
  ${none0.length?`<details class="none0"><summary>아직 시약을 등록하지 않은 사업장 ${none0.length}곳</summary><p class="dim">${none0.map(x=>esc(x.s.name)).join(', ')}</p></details>`:''}`;
}

/* ===== 사용자 관리: 왼쪽 사용자 목록, 오른쪽 정보와 발령 =====
   u.next = 앞으로 시행할 발령 {site,d,memo}. 시행일이 되면 js/api.js가 사업장을 옮긴다 */
const uRows=()=>{const k=(S.uq||'').trim().toLowerCase();return db.users.filter(u=>(S.ut!=='next'||u.next)&&(!k||(u.name+u.id+sObj(u.site).name+sObj(u.site).region).toLowerCase().includes(k)))};
const uDraft=u=>({id:u.id,name:u.name,site:u.next?u.next.site:u.site,d:u.next?u.next.d:today(),memo:u.next?u.next.memo||'':''});
function admUsers(){
  const w=db.users.filter(u=>u.next).length,on=new Set(db.users.map(u=>u.site)).size;
  return `<div class="k4 k3">${kpi('전체 사용자',db.users.length,'명','사업장 담당자')}${kpi('발령 대기',w,'건',w?'시행일이 되면 옮겨집니다':'예정된 발령 없음',w?'amber':'')}${kpi('담당자가 있는 사업장',on,'곳',`전체 ${SITES.length}곳`,'mint')}</div>
  <div class="md mdu${curUser()?'':' one'}"><section class="card mdl2"><div class="row between th1"><div class="seg" role="group" aria-label="사용자 구분"><button data-act="utab" data-v="" aria-pressed="${S.ut!=='next'}">전체 <b>${db.users.length}</b></button><button data-act="utab" data-v="next" aria-pressed="${S.ut==='next'}">발령 대기 <b>${w}</b></button></div>${finder('uq','이름, 사번, 사업장 찾기')}</div>
    <div class="uh" aria-hidden="true"><span>사용자 · 사번</span><span>소속 사업장</span><span>구입 요청</span><span>상태</span></div><div id="admres">${userList()}</div></section>
  ${curUser()?`<section class="card pane" id="pane" aria-label="사용자 정보와 발령">${userPane()}</section>`:''}</div>`;
}
const curUser=()=>db.users.find(u=>u.id===S.us);
const uChip=u=>u.next?'<span class="chip warn">발령 대기</span>':'<span class="chip new">재직</span>';
function userList(){
  const rows=uRows(),c=curUser();
  return rows.length?`<ul id="mdl">${rows.map(u=>`<li><button class="mi ui" data-act="upick" data-id="${u.id}" ${u===c?'aria-current="true"':''}><span class="gr"><b>${esc(u.name)}</b><span class="dim">${esc(u.id)}</span></span><span class="gr"><span>${esc(sObj(u.site).name)}</span><span class="dim">${esc(sObj(u.site).region)}</span></span><span class="un">${db.requests.filter(q=>q.by===u.name).length}건</span><span>${uChip(u)}</span></button></li>`).join('')}</ul>`:empty(S.ut==='next'&&!(S.uq||'').trim()?'예정된 발령이 없습니다':'조건에 맞는 사용자가 없습니다');
}
function userPane(){
  const u=curUser();if(!S.ud||S.ud.id!==u.id)S.ud=uDraft(u);
  const d=S.ud,s=sObj(u.site),n=u.next;
  return `<div class="pt"><div class="nm">${avatar(u)}<div><h2>${esc(u.name)}</h2><p class="dim">사번 ${esc(u.id)}</p></div></div><div class="nm">${uChip(u)}${shut}</div></div>
    <dl class="p3 p2"><div><dt>현재 사업장</dt><dd>${esc(s.name)}<small>${esc(s.region)}</small></dd></div><div><dt>최근 발령일</dt><dd>${u.moved?esc(u.moved):'<span class="dim">기록 없음</span>'}<small>사업장 담당자</small></dd></div></dl>
    ${n?`<div class="pn wn"><b>발령 대기</b><p>${esc(n.d)}에 ${esc(sObj(n.site).name)}(${esc(sObj(n.site).region)})(으)로 옮겨집니다.${n.memo?`<br>메모: ${esc(n.memo)}`:''}</p><button class="btn" data-act="ucancel" data-id="${u.id}">발령 취소</button></div>`:''}
    <div class="form uf"><label class="w"><span>이름</span><input type="text" data-ud="name" value="${esc(d.name)}" maxlength="30"></label><label class="w"><span>발령 사업장</span><select data-ud="site" data-cb>${optSites(d.site)}</select></label><label><span>발령 시행일</span><input type="date" data-ud="d" value="${esc(d.d)}" max="2099-12-31"></label><label><span>발령 메모 (선택)</span><input type="text" data-ud="memo" value="${esc(d.memo)}" maxlength="100" placeholder="예: 정기 순환 이동"></label></div>
    <div class="pf"><p class="dim w">시행일이 오늘이거나 지났으면 바로 옮겨지고, 그 뒤 날짜면 그날 옮겨집니다.</p><p class="err w" id="ude" role="alert" hidden></p><div class="row end"><button class="btn" data-act="ureset">되돌리기</button><button class="btn main" data-act="usave" data-id="${u.id}">저장</button></div></div>`;
}

function reqView(){
  const rows=db.requests.filter(q=>q.site===S.site).sort((a,b)=>b.when.localeCompare(a.when)),ed=canEdit(S.site);
  return `<div class="row between"><p class="dim">요청을 보내면 본사 관리자가 확인한 뒤 승인하거나 반려합니다.</p>${ed?'<button class="btn main" data-act="reqnew">새 시약 구입 요청</button>':''}</div>
  <section class="card" style="overflow:hidden">${rows.length?`<div class="scroll"><table class="list tcenter"><thead><tr><th scope="col">요청일</th><th scope="col">시약</th><th scope="col">수량</th><th scope="col">사유</th><th scope="col">상태</th><th scope="col" style="width:120px"></th></tr></thead><tbody>${rows.map(q=>`<tr><td class="n">${esc(q.when.slice(0,10))}<div class="dim">${esc(q.by)}</div></td><td><b>${esc(q.name)}</b><div class="dim">${esc(q.maker)}</div></td><td class="n">${qLabel(q)}</td><td style="max-width:300px">${esc(q.reason)}</td><td>${rqChip(q)}${q.st==='pending'?'':`<div class="dim">${esc(q.ap)} · ${esc(q.at.slice(5))}</div>`}${q.note?`<div class="dim">${esc(q.note)}</div>`:''}</td><td>${ed&&q.st==='pending'?`<button class="btn" data-act="reqcancel" data-id="${q.id}">요청 취소</button>`:''}</td></tr>`).join('')}</tbody></table></div>`:empty('보낸 구입 요청이 없습니다','시약 목록이나 오늘 할 일에서 요청하거나, 위 버튼으로 새 시약을 요청하세요.')}</section>`;
}
Object.assign(VIEW,{adm_dash:admDash,adm_req:admReq,adm_buy:admBuy,adm_stock:admStock,adm_users:admUsers,req:reqView});

function siteDialog(id){
  const s=sObj(id),a=itemsOf(id),us=db.users.filter(u=>u.site===id),rq=db.requests.filter(q=>q.site===id).sort((x,y)=>y.when.localeCompare(x.when)).slice(0,5),pu=db.purchases.filter(p=>p.site===id).sort((x,y)=>y.d.localeCompare(x.d)).slice(0,5);
  open(esc(s.name)+' · 약품 현황',`<p class="dim">${esc(s.region)} · 담당 ${us.length?us.map(u=>esc(u.name)).join(', '):'등록된 사용자 없음'}</p>
    ${a.length?`<div class="scroll"><table class="list"><thead><tr><th scope="col">시약</th><th scope="col">남은 양</th><th scope="col">발주</th><th scope="col">MSDS</th><th scope="col">유효기간</th></tr></thead><tbody>${a.map(r=>{const p=plan(r),q=pendingReq(r.id);return `<tr><th scope="row" style="font-weight:400"><div class="nm">${beaker(r,32)}<div><b>${esc(r.name)}</b><div class="dim">${esc(r.maker)}</div></div></div></th><td class="n">${esc(r.qty)||'<span class="dim">모름</span>'}${pct(r)===null?'':`<div class="dim">${pct(r)}%</div>`}</td><td><span class="chip ${q?'ask':PC[p.s]}">${q?'승인 대기':PT[p.s]}</span></td><td>${stSmall(r)}</td><td class="n">${!r.exp?'<span class="bad">비어 있음</span>':expired(r)?`<span class="bad">${esc(r.exp)} 지남</span>`:esc(r.exp)}</td></tr>`}).join('')}</tbody></table></div>`:'<p class="notice">이 사업장은 아직 등록된 시약 자료가 없습니다.</p>'}
    <h3>최근 구입 요청</h3>${rq.length?`<ul class="pairs">${rq.map(q=>`<li>${rqChip(q)}<span><b>${esc(q.name)}</b> ${qLabel(q)}<span class="dim"> · ${esc(q.by)} · ${esc(q.when.slice(0,10))}</span></span></li>`).join('')}</ul>`:'<p class="dim">없음</p>'}
    <h3>최근 구입 이력</h3>${pu.length?`<ul class="pairs">${pu.map(p=>`<li><span class="dim" style="flex:none;width:92px">${esc(p.d)}</span><span><b>${esc(p.name)}</b> ${qLabel(p)}</span></li>`).join('')}</ul>`:'<p class="dim">없음</p>'}`,
    `<button type="button" class="btn" data-act="siteview" data-id="${id}">사업장 화면으로 이동</button>`);
  D.classList.add('wide');
}
const optSites=cur=>regions().map(r=>`<optgroup label="${esc(r)}">${sitesOfRegion(r).map(s=>`<option value="${s.id}" ${s.id===cur?'selected':''}>${esc(s.name)}</option>`).join('')}</optgroup>`).join('');
function csvOut(name,head,rows){const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"',t='\ufeff'+[head,...rows].map(r=>r.map(q).join(',')).join('\r\n'),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
const done=(p,m)=>p.then(async()=>{await reload();toast(m)}).catch(e=>toast(e.message));
Object.assign(ACT,{
  aq:b=>{S.aq=b.dataset.v;S.rq='';render()},
  admsite:b=>siteDialog(b.dataset.id),
  siteview:b=>{D.close();ACT.site(b)},
  /* 구입 승인 */
  rqpick:b=>{S.rqm=S.rqn='';pickIn('rq',b.dataset.id)},
  pclose:()=>{const id=S.view==='adm_req'?S.rq:S.us;S.rq=S.us=S.rqm=S.rqn='';S.ud=null;keep();const n=document.querySelector(`#mdl [data-id="${id}"]`);if(n)n.focus()},
  rqmode:b=>{S.rqm=b.dataset.v;keep();const e=S.rqm==='no'?$('#rqn'):document.querySelector(S.rqm==='ok'?'[data-act=rqdo]':'[data-act=rqmode]');if(e)e.focus({preventScroll:true})},
  rqdo:b=>{const q=db.requests.find(x=>x.id===S.rq),ok=b.dataset.v==='ok',n=(S.rqn||'').trim();if(!q||q.st!=='pending'){toast('이미 처리된 요청입니다.');return}
    if(!ok&&!n){const e=$('#rqe');e.textContent='반려 사유를 적어 주세요.';e.hidden=false;$('#rqn').focus();return}
    S.rqm='';S.rqn='';done(API.reqDecide(q.id,ok,ok?'':n),`${q.name} ${ok?'구입을 승인했습니다.':'요청을 반려했습니다.'}`)},
  spick:b=>{S.ss=b.dataset.id;render();const n=document.querySelector(`[data-act=spick][data-id="${S.ss}"]`);if(n)n.focus({preventScroll:true})},
  /* 사용자 관리 */
  utab:b=>{S.ut=b.dataset.v;render()},
  upick:b=>{S.ud=null;pickIn('us',b.dataset.id)},
  ureset:()=>{S.ud=null;keep()},
  ucancel:b=>{const u=db.users.find(x=>x.id===b.dataset.id);if(!u||!u.next)return;S.ud=null;done(API.userSave(u.id,{cancel:true}),u.name+' 님의 예정된 발령을 취소했습니다.')},
  usave:b=>{const u=db.users.find(x=>x.id===b.dataset.id),d=S.ud,bad=t=>{const e=$('#ude');e.textContent=t;e.hidden=false};if(!u||!d)return;
    const name=d.name.trim(),nx=u.next,mv=d.site!==u.site,same=mv&&nx&&nx.site===d.site&&nx.d===d.d&&(nx.memo||'')===d.memo.trim();
    if(!name)return bad('이름을 입력하세요.');if(mv&&!d.d)return bad('발령 시행일을 고르세요.');
    if(!mv&&nx)return bad('예정된 발령을 없애려면 ‘발령 취소’를 누르세요.');
    if(name===u.name&&(!mv||same))return bad('바뀐 내용이 없습니다. 옮길 사업장을 고르거나 이름을 고치세요.');
    const o={name};if(mv&&!same)Object.assign(o,{site:d.site,d:d.d,memo:d.memo.trim()});S.ud=null;
    done(API.userSave(u.id,o),!o.site?'사용자 정보를 저장했습니다.':d.d>today()?`${name} 님은 ${d.d}에 ${sObj(d.site).name}(으)로 발령됩니다.`:`${name} 님을 ${sObj(d.site).name}(으)로 발령했습니다.`)},
  bclear:()=>{S.br=S.bs=S.bq='';render()},
  csv:()=>csvOut('구입이력_'+today()+'.csv',['구입일','유역본부','사업장','시약','업체','수량','단위','요청자','승인자','사유'],buyRows().map(p=>[p.d,sObj(p.site).region,sObj(p.site).name,p.name,p.maker,p.qty,p.unit,p.by,p.ap,buyWhy(p)])),
  apr:b=>{const q=db.requests.find(x=>x.id===b.dataset.id);if(!q||q.st!=='pending'){toast('이미 처리된 요청입니다.');return}
    open('구입 승인',`<table class="info"><tbody><tr><th scope="row">요청 사업장</th><td><b>${esc(sObj(q.site).name)}</b> <span class="dim">${esc(sObj(q.site).region)}</span></td></tr><tr><th scope="row">요청자</th><td>${esc(q.by)} · ${esc(q.when.slice(0,10))}</td></tr><tr><th scope="row">시약</th><td>${esc(q.name)} <span class="dim">${esc(q.maker)}</span></td></tr><tr><th scope="row">수량</th><td><b>${qLabel(q)}</b></td></tr><tr><th scope="row">사유</th><td>${esc(q.reason)}</td></tr></tbody></table><p class="dim">승인하면 구입 이력에 올라가고, 해당 시약은 ‘발주함’으로 표시됩니다.</p>`,okBtn('승인'),()=>{done(API.reqDecide(q.id,true),q.name+' 구입을 승인했습니다.')})},
  rej:b=>{const q=db.requests.find(x=>x.id===b.dataset.id);if(!q||q.st!=='pending'){toast('이미 처리된 요청입니다.');return}
    open('구입 반려',`<p><b>${esc(sObj(q.site).name)}</b>의 ${esc(q.name)} ${qLabel(q)} 요청을 반려합니다.</p><div class="form">${fld('note','반려 사유 (요청자에게 보입니다)','','area','w')}</div>`,okBtn('반려'),f=>{if(!f.note)return'반려 사유를 적어 주세요.';done(API.reqDecide(q.id,false,f.note),q.name+' 요청을 반려했습니다.')})},
  reqnew:()=>{if(!canEdit(S.site))return;
    open('새 시약 구입 요청',`<p>시약명을 입력하거나 목록에서 고르세요. 판매 업체 후보가 나오면 한 곳을 고릅니다. 수량은 모두 <b>L</b> 단위로 적습니다.</p><div class="form">${CP.html()}<label><span>수량 (L, 필수)</span><input type="number" name="qty" min="0" step="any" inputmode="decimal"></label>${needFld()}${fld('why','요청 사유 (필수)','','area','w')}</div>`,okBtn('구입 요청 보내기'),f=>{
      if(!f.name)return'시약명을 입력하세요.';if(!f.maker)return'판매 업체를 고르세요.';if(!(+f.qty>0))return'수량(L)을 0보다 크게 적으세요.';{const m=needCheck(f);if(m)return m}if(!f.why)return'요청 사유를 적어 주세요.';
      const it=db.items.find(r=>r.site===S.site&&r.name===f.name);done(API.reqAdd({item:it?it.id:'',name:f.name,maker:f.maker,qty:+f.qty,unit:'L',reason:f.why,need:f.d}),'구입 요청을 보냈습니다. 관리자에게 바로 전달되었습니다.')});
    const n=$('#rname');if(n)n.focus({preventScroll:true})},
  reqcancel:b=>done(API.reqCancel(b.dataset.id),'구입 요청을 취소했습니다.')
});
/* 관리자 화면의 선택·검색 칸 */
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!D.open&&!e.defaultPrevented&&$('#pane')&&!e.target.closest('.cbx'))ACT.pclose()});
document.addEventListener('change',e=>{const t=e.target,k=t.dataset&&t.dataset.adm;if(!k||t.tagName!=='SELECT')return;S[k]=t.value;if(k==='br')S.bs='';if(k==='as')S.rq='';render();const n=document.querySelector(`[data-adm="${k}"]`);if(n)n.focus({preventScroll:true})});
/* 찾기: 글자를 쓰는 대로 결과 칸만 다시 그린다 (입력칸은 그대로 두어 한글 입력이 끊기지 않게 한다) */
document.addEventListener('input',e=>{const t=e.target,k=t.dataset&&t.dataset.adm;if(k&&t.type==='search'&&$('#admres')){S[k]=t.value;$('#admres').innerHTML=k==='uq'?userList():buyList();return}
  if(t.id==='rqn'){S.rqn=t.value;$('#rqe').hidden=true}});
['input','change'].forEach(n=>document.addEventListener(n,e=>{const t=e.target,k=t.dataset&&t.dataset.ud;if(k&&S.ud){S.ud[k]=t.value;$('#ude').hidden=true}}));
/* 시약명을 쓰면 판매 업체(CSV 대표 업체)를 바로 채운다. 새 시약 등록 창에서 쓴다 (구입 요청 창은 js/lib/chem-picker.js) */
document.addEventListener('input',e=>{const t=e.target;if(!D.open||!t.name)return;const f=D.querySelector('form'),mk=f&&f.elements.maker;if(!mk||mk.tagName!=='INPUT')return;
  if(t.name==='maker'){mk.dataset.vauto='';return}
  if(t.name!=='name')return;const n=t.value.trim(),h=$('#chemhint');
  if(n&&(!mk.value||mk.dataset.vauto==='1')){mk.value=makerFor(n);mk.dataset.vauto='1'}else if(!n&&mk.dataset.vauto==='1')mk.value='';
  if(h){const c=(window.CHEM_DB||[]).find(x=>x.n===n&&x.c);h.hidden=!c;if(c)h.textContent='MSDS 자료에 있는 시약입니다. CAS 번호 '+c.c+(c.s?' · 신호어 '+c.s:'')}});
