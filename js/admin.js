/* ===== 관리자 모드: 대시보드 · 구입 승인 · 구입 이력 · 약품 현황 · 사용자 발령 / 사업장의 구입 요청 ===== */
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
const aSel=(k,opts,v,label)=>`<label class="af"><span>${label}</span><select data-adm="${k}">${opts.map(([a,b])=>`<option value="${esc(a)}" ${String(a)===String(v)?'selected':''}>${esc(b)}</option>`).join('')}</select></label>`;
const siteOpts=rg=>[['','전체 사업장'],...SITES.filter(s=>!rg||s.region===rg).map(s=>[s.id,s.name])];
const regOpts=()=>[['','전체 유역본부'],...regions().map(r=>[r,r])];

function admDash(){
  const st=allStat(),pend=db.requests.filter(q=>q.st==='pending'),ym=today().slice(0,7),mon=db.purchases.filter(p=>p.d.startsWith(ym));
  const sum=k=>st.reduce((a,x)=>a+x[k],0),cnt=k=>st.filter(x=>x[k]).length;
  const tile=(l,v,sub,go,bad)=>`<button class="tile" data-act="go" data-v="${go}"><span>${l}</span><strong class="${bad&&v?'bad':''}">${v}</strong><span class="dim" style="font-size:13px">${sub}</span></button>`;
  const months=[...Array(6)].map((_,i)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-5+i);return d.getFullYear()+'-'+pad(d.getMonth()+1)}),mv=months.map(m=>db.purchases.filter(p=>p.d.startsWith(m)).length),mx=Math.max(1,...mv);
  const reg=regions().map(r=>[r,db.purchases.filter(p=>sObj(p.site).region===r).length]).sort((a,b)=>b[1]-a[1]),
    watch=st.filter(x=>x.n&&(x.need||x.msds||x.exp||x.pend)).sort((a,b)=>(b.need*3+b.pend*2+b.msds+b.exp)-(a.need*3+a.pend*2+a.msds+a.exp)).slice(0,6),
    logs=db.log.slice(0,7);
  return `<div class="tiles" role="group" aria-label="전체 현황">
    ${tile('승인 대기 요청',pend.length,pend.length?`가장 오래된 요청 ${days(pend.map(q=>q.when).sort()[0].slice(0,10),today())}일 전`:'모두 처리함','adm_req',1)}
    ${tile('발주 필요 시약',sum('need'),`${cnt('need')}개 사업장`,'adm_stock',1)}
    ${tile('이번 달 구입',mon.length,`${new Set(mon.map(p=>p.site)).size}개 사업장`,'adm_buy')}
    ${tile('MSDS 확인 필요',sum('msds'),`${cnt('msds')}개 사업장`,'adm_stock',1)}
    ${tile('유효기간 확인',sum('exp'),`${cnt('exp')}개 사업장`,'adm_stock',1)}
    ${tile('등록 사용자',db.users.length,`${new Set(db.users.map(u=>u.site)).size}개 사업장`,'adm_users')}</div>
  <div class="adm2"><div style="display:grid;gap:18px;align-content:start;min-width:0">
    <section class="card"><div class="row between pad" style="padding-bottom:6px"><h2 class="t">승인 대기 요청 <span class="cnt ${pend.length?'red':''}">${pend.length}</span></h2><button class="lnk" data-act="go" data-v="adm_req">전체 보기</button></div>
      ${pend.length?`<ul class="reqs">${pend.slice(0,5).map(q=>`<li><div class="gr"><b>${esc(q.name)} <span class="dim" style="font-weight:400">${qLabel(q)}</span></b><div class="dim">${esc(sObj(q.site).region)} · <button class="lnk" style="color:var(--blue);font-weight:400" data-act="admsite" data-id="${q.site}">${esc(sObj(q.site).name)}</button> · ${esc(q.by)} · ${esc(q.when.slice(5,10))}</div><div style="font-size:14px">${esc(q.reason)}</div></div><div class="row" style="flex:none"><button class="btn" data-act="rej" data-id="${q.id}">반려</button><button class="btn main" data-act="apr" data-id="${q.id}">승인</button></div></li>`).join('')}</ul>`:empty('대기 중인 요청이 없습니다')}</section>
    <section class="card pad" style="display:grid;gap:14px"><div class="row between"><h2 class="t">월별 구입 건수</h2><span class="dim">최근 6개월 · 승인된 구입</span></div>
      <div class="mb" role="img" aria-label="월별 구입 건수: ${months.map((m,i)=>+m.slice(5)+'월 '+mv[i]+'건').join(', ')}">${months.map((m,i)=>`<div title="${m}: ${mv[i]}건"><b>${mv[i]}</b><i style="height:${Math.max(mv[i]?6:2,Math.round(mv[i]/mx*110))}px;${i===5?'background:var(--blue)':''}"></i><span class="dim">${+m.slice(5)}월</span></div>`).join('')}</div></section>
    <section class="card pad" style="display:grid;gap:12px"><div class="row between"><h2 class="t">유역본부별 구입 건수</h2><button class="lnk" data-act="go" data-v="adm_buy">구입 이력 보기</button></div>${hbars(reg,Math.max(1,...reg.map(r=>r[1])))}</section></div>
  <div style="display:grid;gap:18px;align-content:start;min-width:0">
    <section class="card pad" style="display:grid;gap:8px"><div class="row between"><h2 class="t">살펴볼 사업장</h2><button class="lnk" data-act="go" data-v="adm_stock">전체 현황</button></div>
      ${watch.length?`<ul class="watch">${watch.map(x=>`<li><button data-act="admsite" data-id="${x.s.id}"><span class="gr"><b>${esc(x.s.name)}</b><span class="dim">${esc(x.s.region)}</span></span><span class="tags">${x.need?`<span class="chip stop">발주 ${x.need}</span>`:''}${x.pend?`<span class="chip ask">요청 ${x.pend}</span>`:''}${x.msds?`<span class="chip old">MSDS ${x.msds}</span>`:''}</span></button></li>`).join('')}</ul>`:'<p class="dim">특별히 살펴볼 사업장이 없습니다.</p>'}</section>
    <section class="card pad" style="display:grid;gap:8px"><h2 class="t">최근 활동</h2>${logs.length?`<ol class="tl">${logs.map(l=>`<li><b>${esc(l.what)}</b><span class="dim">${esc(sObj(l.site).name)} · ${esc(l.who)} · ${esc(l.when.slice(5))}</span></li>`).join('')}</ol>`:'<p class="dim">기록이 없습니다.</p>'}</section></div></div>`;
}

function admReq(){
  const f=S.aq||'pending',sf=S.as||'',all=db.requests.filter(q=>!sf||q.site===sf),n=k=>all.filter(q=>k==='all'||q.st===k).length,rows=all.filter(q=>f==='all'||q.st===f).sort((a,b)=>(a.st==='pending'?0:1)-(b.st==='pending'?0:1)||b.when.localeCompare(a.when));
  const seg=[['pending','승인 대기'],['approved','승인됨'],['rejected','반려됨'],['all','전체']];
  return `<div class="row between"><div class="seg" role="group" aria-label="요청 상태">${seg.map(([k,t])=>`<button data-act="aq" data-v="${k}" aria-pressed="${f===k}">${t} ${n(k)}</button>`).join('')}</div>${aSel('as',siteOpts(),sf,'사업장')}</div>
  <section class="card" style="overflow:hidden">${rows.length?`<div class="scroll"><table class="list"><thead><tr><th scope="col">요청 사업장</th><th scope="col">시약</th><th scope="col">요청 수량</th><th scope="col">지금 재고</th><th scope="col">사유 · 필요일</th><th scope="col">상태</th><th scope="col" style="width:150px">처리</th></tr></thead><tbody>
    ${rows.map(q=>{const r=get(q.item);return `<tr><td>${sCell(q.site)}<div class="dim">${esc(q.by)} · ${esc(q.when.slice(0,10))}</div><button class="lnk" style="color:var(--blue);font-weight:400" data-act="admsite" data-id="${q.site}">사업장 현황 보기</button></td>
      <td><b>${esc(q.name)}</b><div class="dim">${esc(q.maker)}</div></td><td class="n"><b>${qLabel(q)}</b></td>
      <td>${r?`<div class="nm">${beaker(r,32)}<div>${esc(r.qty)||'모름'}<div class="dim">${pct(r)===null?'':pct(r)+'%'}</div></div></div>`:'<span class="dim">신규 시약</span>'}</td>
      <td style="max-width:300px">${esc(q.reason)}${q.need?`<div class="dim">필요일 ${esc(q.need)}</div>`:''}</td>
      <td>${rqChip(q)}${q.st==='pending'?'':`<div class="dim">${esc(q.ap)} · ${esc(q.at.slice(5))}</div>`}${q.note?`<div class="dim">${esc(q.note)}</div>`:''}</td>
      <td>${q.st==='pending'?`<div class="row" style="gap:8px"><button class="btn main" data-act="apr" data-id="${q.id}">승인</button><button class="btn" data-act="rej" data-id="${q.id}">반려</button></div>`:''}</td></tr>`}).join('')}</tbody></table></div>`:empty(f==='pending'?'승인을 기다리는 요청이 없습니다':'해당하는 요청이 없습니다')}</section>`;
}

function admBuy(){
  const rg=S.br||'',sid=S.bs||'',k=(S.bq||'').trim().toLowerCase(),pool=db.purchases.filter(p=>!rg||sObj(p.site).region===rg),rows=pool.filter(p=>(!sid||p.site===sid)&&(!k||(p.name+p.maker+p.by).toLowerCase().includes(k))).sort((a,b)=>b.d.localeCompare(a.d));
  const bySite=SITES.map(s=>[s,pool.filter(p=>p.site===s.id)]).filter(x=>x[1].length).sort((a,b)=>b[1].length-a[1].length);
  return `<div class="row" style="align-items:flex-end">${aSel('br',regOpts(),rg,'유역본부')}${aSel('bs',siteOpts(rg),sid,'사업장')}<label class="af"><span>시약·업체·요청자</span><input type="search" data-adm="bq" value="${esc(S.bq||'')}" placeholder="검색 후 Enter"></label></div>
  <section class="card pad" style="display:grid;gap:12px"><div class="row between"><h2 class="t">사업장별 구입 건수 <span class="cnt">${bySite.length}</span></h2>${sid||rg||k?'<button class="lnk" data-act="bclear">필터 지우기</button>':''}</div>
    ${bySite.length?`<div class="chips">${bySite.map(([s,a])=>`<button class="pillb" aria-pressed="${sid===s.id}" data-act="bsite" data-id="${s.id}">${esc(s.name)} <b>${a.length}</b></button>`).join('')}</div>`:'<p class="dim">구입 이력이 없습니다.</p>'}</section>
  <section class="card" style="overflow:hidden"><div class="row between pad" style="padding-top:12px;padding-bottom:12px"><b aria-live="polite">${sid?esc(sObj(sid).name)+' ':''}구입 이력 ${rows.length}건</b><button class="btn" data-act="csv">CSV로 내려받기</button></div>
    ${rows.length?`<div class="scroll"><table class="list"><thead><tr><th scope="col">구입일</th><th scope="col">사업장</th><th scope="col">시약</th><th scope="col">수량</th><th scope="col">요청자</th><th scope="col">승인자</th></tr></thead><tbody>${rows.map(p=>`<tr><td class="n">${esc(p.d)}</td><td>${sCell(p.site)}</td><td><b>${esc(p.name)}</b><div class="dim">${esc(p.maker)}</div></td><td class="n">${qLabel(p)}</td><td>${esc(p.by)}</td><td>${esc(p.ap)}</td></tr>`).join('')}</tbody></table></div>`:empty('조건에 맞는 구입 이력이 없습니다')}</section>`;
}

function admStock(){
  const rg=S.sr||'',all=S.sall==='1',k=(S.sq2||'').trim().toLowerCase(),rows=allStat().filter(x=>(!rg||x.s.region===rg)&&(all||x.n)&&(!k||x.s.name.toLowerCase().includes(k)));
  const tot=rows.reduce((a,x)=>a+x.n,0),c=v=>`<td class="n"><span class="${v?'bad':'dim'}">${v}</span></td>`;
  return `<div class="row" style="align-items:flex-end">${aSel('sr',regOpts(),rg,'유역본부')}<label class="af"><span>사업장 이름</span><input type="search" data-adm="sq2" value="${esc(S.sq2||'')}" placeholder="검색 후 Enter"></label><label class="row" style="min-height:46px;gap:8px"><input type="checkbox" data-adm="sall" ${all?'checked':''} style="width:20px;height:20px"> 자료 없는 사업장도 보기</label></div>
  <section class="card" style="overflow:hidden"><div class="pad" style="padding-top:12px;padding-bottom:12px"><b>${rows.length}개 사업장 · 시약 ${tot}건</b> <span class="dim">‘약품 현황’을 누르면 시약별 남은 양이 열립니다.</span></div>
    ${rows.length?`<div class="scroll"><table class="list"><thead><tr><th scope="col">사업장</th><th scope="col">시약</th><th scope="col">발주 필요</th><th scope="col">MSDS 확인</th><th scope="col">유효기간 확인</th><th scope="col">승인 대기 요청</th><th scope="col" style="width:150px">현황</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${sCell(x.s.id)}</td><td class="n">${x.n?`<b>${x.n}</b>`:'<span class="dim">자료 없음</span>'}</td>${c(x.need)}${c(x.msds)}${c(x.exp)}${c(x.pend)}<td><button class="btn do" data-act="admsite" data-id="${x.s.id}"><span>약품 현황</span>${arrow}</button></td></tr>`).join('')}</tbody></table></div>`:empty('조건에 맞는 사업장이 없습니다')}</section>`;
}

function admUsers(){
  const k=(S.uq||'').trim().toLowerCase(),rg=S.ur||'',rows=db.users.filter(u=>(!rg||sObj(u.site).region===rg)&&(!k||(u.name+u.id+sObj(u.site).name).toLowerCase().includes(k)));
  return `<div class="row" style="align-items:flex-end">${aSel('ur',regOpts(),rg,'유역본부')}<label class="af"><span>이름·아이디·사업장</span><input type="search" data-adm="uq" value="${esc(S.uq||'')}" placeholder="검색 후 Enter"></label></div>
  <section class="card" style="overflow:hidden"><div class="pad" style="padding-top:12px;padding-bottom:12px"><b>사용자 ${rows.length}명</b> <span class="dim">발령지를 바꾸면 그 사용자는 새 사업장의 자료를 고치게 됩니다.</span></div>
    ${rows.length?`<div class="scroll"><table class="list"><thead><tr><th scope="col">이름</th><th scope="col">아이디</th><th scope="col">현재 발령지</th><th scope="col">보낸 구입 요청</th><th scope="col" style="width:170px">관리</th></tr></thead><tbody>${rows.map(u=>`<tr><th scope="row" style="font-weight:400"><div class="nm">${avatar(u)}<b>${esc(u.name)}</b></div></th><td class="n">${esc(u.id)}</td><td>${sCell(u.site)}</td><td class="n">${db.requests.filter(q=>q.by===u.name).length}건</td><td><button class="btn do" data-act="usredit" data-id="${u.id}"><span>정보·발령 수정</span>${arrow}</button></td></tr>`).join('')}</tbody></table></div>`:empty('조건에 맞는 사용자가 없습니다')}</section>`;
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
  aq:b=>{S.aq=b.dataset.v;render()},
  admsite:b=>siteDialog(b.dataset.id),
  siteview:b=>{D.close();ACT.site(b)},
  bsite:b=>{S.bs=S.bs===b.dataset.id?'':b.dataset.id;render()},
  bclear:()=>{S.br=S.bs=S.bq='';render()},
  csv:()=>{const sid=S.bs||'',rg=S.br||'',k=(S.bq||'').trim().toLowerCase(),r=db.purchases.filter(p=>(!rg||sObj(p.site).region===rg)&&(!sid||p.site===sid)&&(!k||(p.name+p.maker+p.by).toLowerCase().includes(k)));csvOut('구입이력_'+today()+'.csv',['구입일','유역본부','사업장','시약','업체','수량','단위','요청자','승인자'],r.map(p=>[p.d,sObj(p.site).region,sObj(p.site).name,p.name,p.maker,p.qty,p.unit,p.by,p.ap]))},
  apr:b=>{const q=db.requests.find(x=>x.id===b.dataset.id);if(!q||q.st!=='pending'){toast('이미 처리된 요청입니다.');return}
    open('구입 승인',`<table class="info"><tbody><tr><th scope="row">요청 사업장</th><td><b>${esc(sObj(q.site).name)}</b> <span class="dim">${esc(sObj(q.site).region)}</span></td></tr><tr><th scope="row">요청자</th><td>${esc(q.by)} · ${esc(q.when.slice(0,10))}</td></tr><tr><th scope="row">시약</th><td>${esc(q.name)} <span class="dim">${esc(q.maker)}</span></td></tr><tr><th scope="row">수량</th><td><b>${qLabel(q)}</b></td></tr><tr><th scope="row">사유</th><td>${esc(q.reason)}</td></tr></tbody></table><p class="dim">승인하면 구입 이력에 올라가고, 해당 시약은 ‘발주함’으로 표시됩니다.</p>`,okBtn('승인'),()=>{done(API.reqDecide(q.id,true),q.name+' 구입을 승인했습니다.')})},
  rej:b=>{const q=db.requests.find(x=>x.id===b.dataset.id);if(!q||q.st!=='pending'){toast('이미 처리된 요청입니다.');return}
    open('구입 반려',`<p><b>${esc(sObj(q.site).name)}</b>의 ${esc(q.name)} ${qLabel(q)} 요청을 반려합니다.</p><div class="form">${fld('note','반려 사유 (요청자에게 보입니다)','','area','w')}</div>`,okBtn('반려'),f=>{if(!f.note)return'반려 사유를 적어 주세요.';done(API.reqDecide(q.id,false,f.note),q.name+' 요청을 반려했습니다.')})},
  usredit:b=>{const u=db.users.find(x=>x.id===b.dataset.id);if(!u)return;
    open('사용자 정보 수정: '+esc(u.name),`<div class="form">${fld('name','이름',u.name)}<label><span>발령지 (사업장)</span><select name="site">${optSites(u.site)}</select></label></div><p class="dim">현재 발령지: ${esc(sObj(u.site).region)} · ${esc(sObj(u.site).name)}</p>`,okBtn('저장'),f=>{
      if(!f.name)return'이름을 입력하세요.';if(f.name===u.name&&f.site===u.site)return'바뀐 내용이 없습니다.';
      const mv=f.site!==u.site;done(API.userSave(u.id,{name:f.name,site:f.site}),mv?`${f.name} 님을 ${sObj(f.site).name}(으)로 발령했습니다.`:'사용자 정보를 저장했습니다.')})},
  reqnew:()=>{if(!canEdit(S.site))return;
    const names=[...new Set([...db.items.map(r=>r.name),...(window.CHEM_DB||[]).map(c=>c.n)])];
    open('새 시약 구입 요청',`<p>시약명을 입력하거나 목록에서 고르면 판매 업체가 자동으로 채워집니다. 수량은 모두 <b>L</b> 단위로 적습니다.</p><div class="form"><label><span>시약명 (필수)</span><input type="text" name="name" list="rnames" autocomplete="off" placeholder="예: 염산, 황산, 수산화나트륨"><small class="dim chem-hint" id="chemhint" hidden></small></label><datalist id="rnames">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist><label><span>판매 업체 (자동 입력, 고칠 수 있음)</span><input type="text" name="maker" list="rmakers" autocomplete="off"></label><datalist id="rmakers">${(window.VENDORS||[]).map(n=>`<option value="${esc(n)}">`).join('')}</datalist><label><span>수량 (L, 필수)</span><input type="number" name="qty" min="0" step="any" inputmode="decimal"></label>${needFld()}${fld('why','요청 사유 (필수)','','area','w')}</div>`,okBtn('구입 요청 보내기'),f=>{
      if(!f.name)return'시약명을 입력하세요.';if(!(+f.qty>0))return'수량(L)을 0보다 크게 적으세요.';{const m=needCheck(f);if(m)return m}if(!f.why)return'요청 사유를 적어 주세요.';
      const it=db.items.find(r=>r.site===S.site&&r.name===f.name);done(API.reqAdd({item:it?it.id:'',name:f.name,maker:f.maker||makerFor(f.name),qty:+f.qty,unit:'L',reason:f.why,need:f.d}),'구입 요청을 보냈습니다. 관리자에게 바로 전달되었습니다.')})},
  reqcancel:b=>done(API.reqCancel(b.dataset.id),'구입 요청을 취소했습니다.')
});
/* 관리자 화면의 선택·검색 칸 */
const admSearch=k=>{const n=document.querySelector(`[data-adm="${k}"]`);if(n){n.focus({preventScroll:true});try{n.setSelectionRange(n.value.length,n.value.length)}catch(_){}}};
document.addEventListener('change',e=>{const t=e.target,k=t.dataset&&t.dataset.adm;if(!k||(t.tagName==='INPUT'&&t.type!=='checkbox'))return;S[k]=t.type==='checkbox'?(t.checked?'1':''):t.value;if(k==='br')S.bs='';render();const n=document.querySelector(`[data-adm="${k}"]`);if(n)n.focus({preventScroll:true})});
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing)return;const t=e.target,k=t.dataset&&t.dataset.adm;if(!k||t.tagName!=='INPUT'||t.type!=='search')return;e.preventDefault();if((S[k]||'')===t.value)return;S[k]=t.value;render();admSearch(k)});
document.addEventListener('search',e=>{const t=e.target,k=t.dataset&&t.dataset.adm;if(!k||t.tagName!=='INPUT'||t.type!=='search')return;if(t.value===''&&S[k]){S[k]='';render();admSearch(k)}});
/* 시약명을 쓰면 판매 업체(CSV 기준)를 바로 채운다. 새 시약 요청과 새 시약 등록에서 같이 쓴다 */
document.addEventListener('input',e=>{const t=e.target;if(!D.open||!t.name)return;const f=D.querySelector('form'),mk=f&&f.elements.maker;if(!mk)return;
  if(t.name==='maker'){mk.dataset.vauto='';return}
  if(t.name!=='name')return;const n=t.value.trim(),h=$('#chemhint');
  if(n&&(!mk.value||mk.dataset.vauto==='1')){mk.value=makerFor(n);mk.dataset.vauto='1'}else if(!n&&mk.dataset.vauto==='1')mk.value='';
  if(h){const c=(window.CHEM_DB||[]).find(x=>x.n===n&&x.c);h.hidden=!c;if(c)h.textContent='MSDS 자료에 있는 시약입니다. CAS 번호 '+c.c+(c.s?' · 신호어 '+c.s:'')}});
