/* ===== 4. 화면 ===== */
function render(){
  $('#start').hidden=!!S.user||!S.start;$('#login').hidden=!!S.user||S.start;$('#app').hidden=!S.user;
  if(!S.user){
    if(!$('#lf'))$('#login').innerHTML=`<div class="lgb"><h1>${$('.lp-logo').innerHTML}</h1>
    <form id="lf" novalidate autocomplete="off"><label><span>아이디</span><input type="text" id="uid" autocomplete="${db.mode==='demo'?'off':'username'}" autocapitalize="off" spellcheck="false"></label>
    <label><span>비밀번호</span><span class="pw"><input type="password" id="upw" autocomplete="${db.mode==='demo'?'new-password':'current-password'}"><button type="button" data-act="showpw" aria-pressed="false">보기</button></span></label>
    <p class="err" role="alert" hidden></p><button class="cta blue" type="submit">로그인</button></form>
    </div>`;return;
  }
  const adm=S.user.role==='admin',pendN=db.requests.filter(q=>q.st==='pending'&&(adm||q.site===S.user.site)).length;
  $('#me').innerHTML=adm?`<div class="me">${avatar(S.user)}<div><b>${esc(S.user.name)}</b><span>전체 사업장 관리</span></div></div>`:`<button type="button" class="me" id="acctBtn" data-act="go" data-v="account" aria-label="계정 확인">${avatar(S.user)}<div><b>${esc(S.user.name)}</b><span>${esc(siteName(S.user.site))}</span></div></button>`;
  $('#navAdm').hidden=!adm;$('#navSite').hidden=adm&&S.view.startsWith('adm_');$('[data-v=req]').hidden=adm;
  [['#reqBadge',adm],['#myReqBadge',!adm]].forEach(([k,on])=>{const e=$(k);e.textContent=pendN;e.hidden=!on||!pendN});
  document.querySelectorAll('aside [data-v]').forEach(b=>b.dataset.v===S.view?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  if(S.view.startsWith('adm_'))$('#head').innerHTML=`<p class="dim">관리자</p><div class="row"><h1>${VN[S.view]}</h1><span class="chip ask">관리자</span>${db.mode==='demo'?'<button class="btn" data-act="reset" style="margin-left:auto">시연 자료 되돌리기</button>':''}</div>`;
  else if(S.view==='req')$('#head').innerHTML=`<p class="dim">${VN.req}</p><div class="row"><h1>${esc(siteName(S.site))}</h1>${mode(S.site)}</div>`;
  else $('#head').innerHTML=`<p class="dim">${VN[S.view]}</p><div class="row"><h1>${esc(siteName(S.site))}</h1>${mode(S.site)}${canEdit(S.site)?'':adm?'<button class="btn main" data-act="go" data-v="adm_dash">관리자 대시보드로</button>':'<button class="btn" data-act="site" data-id="'+S.user.site+'">내 사업장으로</button>'}</div>`;
  $('#app').dataset.view=S.view;   /* 유리 투명도를 화면마다 다르게 쓴다 (assets/css/glass.css) */
  $('#main').innerHTML=VIEW[S.view]();
  if(S.view==='list')drawList();
  try{sessionStorage.setItem('rg-view',JSON.stringify({v:S.view,s:S.site}))}catch(e){}
}
const readOnly=()=>canEdit(S.site)?'':'<p class="notice noprint">다른 사업장 자료입니다. 현황을 볼 수 있지만 고칠 수는 없습니다.</p>';
function nums(id){const a=itemsOf(id);const n=k=>a.filter(TEST[k]).length;const c=k=>n(k)?'bad':'';
  return `<div class="nums"><div><b>${a.length}</b>시약</div><div><b class="${c('no')}">${n('no')}</b>번호 없음</div><div><b class="${c('ask')}">${n('ask')}</b>요청 중</div><div><b class="${c('exp')}">${n('exp')}</b>유효기간</div></div>`}
/* 오늘 할 일: 급한 순서로 모은다. g 1=지금 바로, 2=이번 주, 3=그다음 */
const NEAR=30,WAIT=7;
function duties(site){
  const a=itemsOf(site),L=[],add=(g,n,k,tag,r,t,why,act,btn)=>L.push({g,n,k,tag,r,t,why,act,btn});
  a.forEach((x,i)=>a.slice(i+1).forEach(y=>{const c=spot(x)&&spot(x)===spot(y)&&clash(x,y);if(c&&c.lv===2)add(1,0,'mix','위험',y,`${x.name}${(c=>c>=0&&c%28?'과':'와')(x.name.charCodeAt(x.name.length-1)-44032)} ${y.name}, 떨어뜨리기`,`${x.place}에 함께 있습니다. ${c.why}`,'move','옮기기')}));
  a.forEach(r=>{
    if(expired(r)){const n=days(r.exp,today());r.stop?add(2,900-n,'over',n+'일 지남',r,`${r.name} 폐기하기`,'사용 중지한 시약입니다.','expire','폐기 기록'):add(1,900-n,'over',n+'일 지남',r,`${r.name} 사용 멈추기`,`유효기간이 ${r.exp}에 끝났습니다.`,'expire','처리하기')}
    else if(r.exp){const n=days(today(),r.exp);if(n<=NEAR)add(n<=7?1:2,n,'soon',n?'D-'+n:'D-day',r,`${r.name} 유효기간 임박`,`${r.exp}에 끝납니다. 남은 양 ${r.qty||'모름'}`,'detail','확인하기')}
    if(r.st==='old')add(1,950,'old','번호 없음',r,`${r.name} 새 MSDS 요청하기`,'KOSHA 번호가 없는 옛 MSDS만 있습니다.','ask','요청하기');
    if(r.st==='ask'){const n=Math.max(0,days(r.asked,today()));add(n>=WAIT?2:3,500-n,'ask',n?n+'일 경과':'오늘 요청',r,`${r.name} MSDS 답변 ${n>=WAIT?'재촉하기':'기다리는 중'}`,`${r.maker}에 ${r.asked} 요청`,'place','받았어요')}
    const blank=SAFE.filter(s=>!r.safe[s[0]]).length;
    if(r.recheck||blank)add(2,400,'safe','미확인',r,`${r.name} 안전 정보 확인하기`,r.recheck?(r.auto?'파일에서 옮긴 내용을 아직 원본과 비교하지 않았습니다.':'새 MSDS와 맞는지 아직 확인하지 않았습니다.'):`${blank}칸이 비어 있습니다.`,'edit','확인하기');
    if(plan(r).s==='now')add(2,600,'buy','발주',r,`${r.name} 발주하기`,`${plan(r).need}. 남은 양 ${r.qty||'모름'}`,'order1','구입 요청하기');
    if(r.diff)add(3,700,'diff','개정',r,`${r.name} 개정 내용 확인하기`,Object.keys(r.diff.now).join(', ')+' 변경','godiff','비교하기');
  });
  return L.sort((x,y)=>x.g-y.g||x.n-y.n);
}
const HOME=[['soon','유효기간 임박'],['over','기간 지남'],['ask','새 MSDS 기다림'],['diff','MSDS 개정 확인'],['safe','안전 정보 미확인']];
const LEVEL=[['g1','지금 바로'],['g2','이번 주'],['g3','그다음']],SHOW=5;
/* 할 일 종류마다 쓰는 상태 색 (glass.css의 .stop 코랄, .warn 노랑, .ask 하늘, .new 민트, .view 회색) */
const TONE={mix:'stop',over:'stop',old:'ask',ask:'ask',soon:'new',buy:'warn',diff:'warn',safe:'view'};
function homeView(){
  const all=duties(S.site),ed=canEdit(S.site),k=S.home,lv=/^g\d$/.test(k),L=k==='all'?all:all.filter(d=>lv?'g'+d.g===k:d.k===k),top=S.more?L:L.slice(0,SHOW);
  const name=k==='all'?'먼저 할 순서':lv?({g1:'지금 바로 할 일',g2:'이번 주 안에 할 일',g3:'그다음에 할 일'})[k]:HOME.find(h=>h[0]===k)[1];
  const row=d=>`<li><button class="go g${d.g}" data-act="${ed?d.act:'detail'}" data-id="${d.r.id}"><span class="tg ${TONE[d.k]}">${d.tag}</span><span class="tx"><b>${esc(d.t)}</b><small>${esc(d.why)}</small></span><span class="do2">${ed?d.btn:'보기'}<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></span></button></li>`;
  const low=itemsOf(S.site).filter(r=>['low','mid'].includes(level(r).k)).sort((a,b)=>(pct(a)||0)-(pct(b)||0)).slice(0,4);
  return readOnly()+`<section class="today"><div class="tl1"><p>${+today().slice(5,7)}월 ${+today().slice(8)}일${ed?'':' · '+esc(siteName(S.site))}</p>
      <h2>${ed?esc(S.user.name)+' 님,<br>':''}${all.length?`오늘의 할 일<span class="n"><strong>${all.length}</strong>건 있어요</span>`:'오늘의 할 일이 없어요'}</h2>
      ${all.length?`<div class="lvs" role="group" aria-label="급한 정도로 보기">${LEVEL.map(([g,n])=>{const c=all.filter(d=>'g'+d.g===g).length;return `<button class="${g}" data-act="home" data-v="${g}" aria-pressed="${k===g}" ${c?'':'disabled'}><i></i>${n}<b>${c}</b></button>`}).join('')}</div>`:''}</div>
    <div class="tl2" id="todo"><div class="row between"><h3>${name}${k==='all'?'':` <span class="cnt">${L.length}</span>`}</h3>${k==='all'?'':'<button class="lnk" data-act="home" data-v="all">전체 보기</button>'}</div>
      ${L.length?`<ul aria-label="오늘의 할 일">${top.map(row).join('')}</ul>${L.length>SHOW?`<button class="more" data-act="moreduty" aria-expanded="${!!S.more}">${S.more?'접기':`나머지 ${L.length-SHOW}건 더 보기`}</button>`:''}`:`<p class="dim emp">${k==='all'?'할 일을 찾지 못했습니다. 자료가 최근 내용인지 확인하세요.':'해당하는 시약이 없습니다. 이 조건만 확인한 결과입니다.'}</p>`}</div></section>
  <div class="stats" role="group" aria-label="할 일 종류">${HOME.map(([k,n])=>`<button class="stat" data-act="home" data-v="${k}" aria-pressed="${S.home===k}"><span>${n}<i class="dot ${TONE[k]}" aria-hidden="true"></i></span><strong>${all.filter(x=>x.k===k).length}<small>건</small></strong></button>`).join('')}</div>
  <div class="cols">${low.length?`<section class="card pad"><div class="row between"><h2 class="t">남은 양이 적은 시약</h2><button class="lnk" data-act="toorder">발주현황</button></div><div class="lows">${low.map(r=>`<button class="jar" data-act="detail" data-id="${r.id}">${beaker(r,44)}<b>${esc(r.name)}</b>${qtyLv(r)}${r.ordered?'<span class="dim">발주함</span>':''}</button>`).join('')}</div></section>`:''}
</div>`;
}
/* 신호어 표시: 상세 창과 1장 요약본의 오른쪽 위 */
const sigTag=r=>`<span class="sig ${r.signal==='위험'?'d':r.signal==='경고'?'w':''}">신호어: ${esc(r.signal||'아직 확인하지 않음')}</span>`;
function sheetCard(r){
  return `<article class="card sheet"><div class="row between"><div><h2>${esc(r.name)}</h2><p class="dim">${esc(siteName(r.site))} · ${esc(r.place)} · ${esc(r.maker)}</p></div>${sigTag(r)}</div>
    <p>KOSHA MSDS 번호(고유 식별번호): <b>${esc(r.no||'없음')}</b> · 최종 개정일 ${esc(r.rev||'비어 있음')}</p>${warnOld(r)}
    <table class="info"><tbody>${safeRows(r)}</tbody></table><p><b>MSDS 원본과 함께 시약 가까이에 두세요.</b></p></article>`;
}
const VIEW={
  home:()=>homeView(),
  list:()=>`${readOnly()}
    <div class="row between" ><div class="sbox"><label for="q" class="sr">시약 찾기</label><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.500"/><path d="m20 20-4.300-4.300"/></svg><input id="q" type="search" value="${esc(S.q)}" placeholder="시약명 또는 KOSHA 번호로 찾기"></div>
    <div class="seg" role="group" aria-label="용도">${['전체 용도','수처리용','실험실용'].map(u=>`<button data-act="use" data-v="${u}" aria-pressed="${S.use===u}">${u}</button>`).join('')}</div>
    ${canEdit(S.site)?'<button class="btn main" data-act="add">새 시약 등록</button>':''}</div>
    <div id="list" style="display:grid;gap:18px"></div>
    <section style="display:grid;gap:12px"><div class="row between"><h2 class="t">시약이 있는 사업장 <span class="cnt">${SITES.filter(s=>itemsOf(s.id).length).length}</span></h2><span class="dim">전체 ${SITES.length}곳 중</span></div><div class="sites">${SITES.filter(s=>itemsOf(s.id).length).map(s=>`<article class="card site ${s.id===S.site?'on':''}">
      <div class="row between"><h3>${esc(s.name)}</h3><span class="dim">${canEdit(s.id)?'내 사업장':'보기 전용'}</span></div><div class="dim" style="font-size:13px;margin-top:-10px">${esc(s.region)}</div>${nums(s.id)}
      <ul>${itemsOf(s.id).slice(0,3).map(r=>`<li><span>${esc(r.name)}</span>${stSmall(r)}</li>`).join('')}${itemsOf(s.id).length>3?`<li class="dim">외 ${itemsOf(s.id).length-3}건</li>`:''}</ul>
      ${s.id===S.site?'<p class="dim" style="margin-top:auto">지금 보고 있는 사업장</p>':`<button class="btn" data-act="site" data-id="${s.id}">시약·MSDS 현황 보기</button>`}</article>`).join('')}</div></section>`,
  account:()=>`<div class="card pad" style="display:grid;gap:14px;max-width:720px"><div class="row" style="gap:18px"><span style="zoom:1.9">${avatar(S.user)}</span><div style="display:grid;gap:8px"><h2 class="t">${esc(S.user.name)}</h2><div class="row"><button class="btn" data-act="photo">프로필 사진 바꾸기</button>${db.photos&&db.photos[S.user.id]?'<button class="btn" data-act="nophoto">기본 그림으로</button>':''}</div><input type="file" id="photo" accept="image/*" hidden></div></div>
    <table class="info"><tbody><tr><th scope="row">이름</th><td>${esc(S.user.name)}</td></tr><tr><th scope="row">소속 사업장</th><td>${esc(siteName(S.user.site))}</td></tr></tbody></table>
    <table><thead><tr><th scope="col">사업장</th><th scope="col">할 수 있는 일</th></tr></thead><tbody><tr><th scope="row">${esc(siteName(S.user.site))}</th><td><b>보기, 등록, 수정, 폐기 기록</b></td></tr><tr><th scope="row">그 밖의 사업장 ${SITES.length-1}곳</th><td>보기만</td></tr></tbody></table>
    <div class="row"><button class="btn" data-act="logout">로그아웃</button></div></div>`,
  sheet:()=>{const a=itemsOf(S.site);const r=a.find(x=>x.id===S.sheet)||a[0];if(!r)return none('등록된 시약이 없습니다');
    return `<div class="row noprint"><label for="ss"><b>시약 고르기</b></label><select id="ss" data-cb>${a.map(x=>`<option value="${x.id}" ${x===r?'selected':''}>${esc(x.name)} · ${esc(x.place)}</option>`).join('')}</select><button class="btn main" data-act="print">인쇄 또는 PDF 저장</button></div>
    ${sheetCard(r)}`},
  diff:()=>{const a=itemsOf(S.site).filter(r=>r.diff);
    return readOnly()+(a.length?a.map(r=>`<section class="card"><div class="row between pad"><h2 class="t">${esc(r.name)}</h2>${canEdit(r.site)?`<button class="btn main" data-act="diffok" data-id="${r.id}">개정 내용 확인함</button>`:'<span class="dim">아직 확인하지 않음</span>'}</div>
    <div class="scroll"><table><thead><tr><th scope="col">항목</th><th scope="col">이전 MSDS</th><th scope="col">새 MSDS</th></tr></thead><tbody>${Object.keys(r.diff.now).map(k=>`<tr><th scope="row">${esc(k)}</th><td>${esc(r.diff.old[k])}</td><td><b>${esc(r.diff.now[k])}</b></td></tr>`).join('')}</tbody></table></div></section>`).join(''):none('확인을 기다리는 개정 내용이 없습니다','지금 가진 MSDS가 최신이라는 뜻은 아닙니다. 업체에 새 개정본이 있는지 따로 확인하세요.'))},
  check:()=>{const a=itemsOf(S.site),ed=canEdit(S.site);if(!a.length)return none('등록된 시약이 없습니다');const all=a.length*CHECKS.length,ok=a.reduce((n,r)=>n+CHECKS.filter(c=>r.check[c[0]]).length,0),p=Math.round(ok/all*100);
    return readOnly()+`<div class="card pad cksum"><div class="row between"><h2 class="t">전체 점검</h2><b>${p}% <span class="dim" style="font-weight:400">${all}개 중 ${ok}개 확인</span></b></div><div class="bar"><i style="width:${p}%"></i></div></div>
    <p class="dim">${ed?'항목마다 확인을 마친 시약을 누르세요.':'항목마다 확인을 마친 시약이 표시됩니다.'}</p>`+
    CHECKS.map(c=>{const n=a.filter(r=>r.check[c[0]]).length,done=n===a.length;return `<section class="card pad ckc ${done?'done':''}"><div class="ckh"><div><h3>${c[1]}</h3><p class="dim">${c[2]}</p></div><div class="ckn"><b>${n}<small>/${a.length}</small></b><div class="bar"><i style="width:${n/a.length*100}%"></i></div></div>${ed?`<button class="btn" data-act="ckall" data-c="${c[0]}">${done?'모두 해제':'모두 선택'}</button>`:''}</div>
      <div class="ckl" role="group" aria-label="${c[1]}: 확인한 시약">${a.map(r=>`<label><input type="checkbox" data-chk="${c[0]}" data-id="${r.id}" ${r.check[c[0]]?'checked':''} ${ed?'':'disabled'}><span><b>${esc(r.name)}</b><small>${esc(r.place||'위치 비어 있음')}</small></span></label>`).join('')}</div></section>`}).join('')},
  budget:()=>budgetView(),
  log:()=>{const a=db.log.filter(l=>l.site===S.site);return a.length?`<section class="card scroll"><table class="tcenter"><thead><tr><th scope="col">언제</th><th scope="col">누가</th><th scope="col">무엇을</th></tr></thead><tbody>${a.map(l=>`<tr><td style="white-space:nowrap">${esc(l.when)}</td><td style="white-space:nowrap">${esc(l.who)}</td><td>${esc(l.what)}</td></tr>`).join('')}</tbody></table></section>`:none('아직 변경 기록이 없습니다','시약을 등록하거나 고치면 여기에 남습니다.')}
};
const none=(h,p='',b='')=>`<div class="card empty"><h3>${h}</h3>${p?`<p class="dim">${p}</p>`:''}${b}</div>`;
const warnOld=r=>(r.auto?'<p class="notice bad">파일에서 자동으로 옮긴 안전 정보입니다. 아직 MSDS 원본과 비교하지 않았습니다.</p>':'')+(r.st!=='new'?'<p class="notice bad">옛 MSDS를 보고 적은 내용입니다. 새 MSDS로 다시 확인하세요.</p>':r.recheck&&!r.auto?'<p class="notice bad">MSDS가 바뀌었습니다. 안전 정보가 새 MSDS와 맞는지 확인이 필요합니다.</p>':'');
/* go(글자)를 주면 확인이 필요한 곳을 누를 수 있는 단추로 만든다 */
const val=(v,go=t=>`<b class="bad">${t}</b>`)=>v?esc(v).split(NOTE).join(go(NOTE.replace(/[\[\]]/g,''))):'<b class="bad">아직 입력하지 않았습니다. 위험이 없다는 뜻이 아닙니다.</b> '+go('MSDS 원본 확인 필요');
/* 요약본의 '원본 확인 필요': 누르면 MSDS 원본에서 그 내용이 적힌 곳을 연다 */
const toSrc=(r,k)=>t=>`<button type="button" class="srcb" data-act="file" data-id="${r.id}" data-k="${k}" data-from="tosheet">${t}</button>`;
const safeRows=(r,keys)=>SAFE.filter(s=>!keys||keys.includes(s[0])).map(s=>`<tr><th scope="row">${s[1]}<small>${s[2]}</small></th><td>${val(r.safe[s[0]],toSrc(r,s[0]))}</td></tr>`).join('');

function drawList(){
  const a=itemsOf(S.site),k=S.q.trim().toLowerCase(),u=a.filter(r=>S.use==='전체 용도'||r.use===S.use),ed=canEdit(S.site);
  const rows=k?a.filter(r=>(r.name+' '+r.no).toLowerCase().includes(k)):u.filter(TEST[S.filter]);
  const cond=[S.filter==='all'?'':FN[S.filter],S.use==='전체 용도'?'':S.use].filter(Boolean).join(' · ');
  const tiles=`<div class="tiles" role="group" aria-label="확인할 시약 고르기">${Object.keys(FN).map(f=>{const n=u.filter(TEST[f]).length;return `<button class="tile" data-act="filter" data-v="${f}" aria-pressed="${!k&&S.filter===f}"><span>${FN[f]}</span>${f==='order'?`<span class="two"><span><strong class="${n?'bad':''}">${n}</strong> 필요</span><span><strong>${u.filter(x=>x.ordered).length}</strong> 발주함</span></span>`:`<strong class="${f!=='all'&&n?'bad':''}">${n}</strong>`}</button>`}).join('')}</div>`;
  const title=k?`‘${esc(S.q.trim())}’ 검색 결과 ${rows.length}건`:cond?`${cond} ${rows.length}건 (등록 ${a.length}건 중)`:`등록된 시약 ${a.length}건`;
  const legend='<span class="lg"><span><i class="ok"></i>여유 (50% 이상)</span><span><i class="mid"></i>보통 (30% 이상)</span><span><i class="low"></i>부족 (30% 미만)</span></span>';
  let body;
  if(a.length&&!k&&S.filter==='order')body=orderBoard(u,ed);
  else if(a.length&&!k&&S.filter==='mix')body=placeBoard(a,ed);
  else if(!a.length)body=none('등록된 시약이 없습니다',ed?'‘새 시약 등록’을 눌러 첫 시약을 등록하세요.':'');
  else if(!rows.length)body=k?none(`‘${esc(S.q.trim())}’(으)로 찾은 시약이 없습니다`,'이름이나 번호가 다르거나 아직 등록하지 않은 시약일 수 있습니다.','<button class="btn" data-act="clear">검색어 지우기</button>'):none(`등록된 ${a.length}건 중 ‘${cond}’인 시약은 없습니다`,'이 조건만 확인한 결과이며, 모두 문제없다는 뜻은 아닙니다.','<button class="btn" data-act="clear">전체 보기</button>');
  else body=`<section class="card" style="overflow:hidden"><div class="row between pad" style="padding-top:12px;padding-bottom:12px"><b aria-live="polite">${title}</b><span class="dim"><b>KOSHA 번호</b>는 MSDS마다 붙는 고유 식별번호입니다.</span>${legend}</div>
    <div class="scroll"><table class="list tcenter"><thead><tr><th scope="col">시약명</th><th scope="col">제조업체 · 보관 위치</th><th scope="col">KOSHA MSDS 번호<br><span style="font-weight:400">고유 식별번호</span></th><th scope="col">MSDS<br>최종 개정일</th><th scope="col">제조일자</th><th scope="col">유효기간</th><th scope="col">남은 양</th><th scope="col">MSDS 상태 <button class="help" data-act="msdshelp" aria-label="MSDS 상태가 무슨 뜻인지 보기">?</button></th><th scope="col" style="width:172px">${ed?'다음에 할 일':'자세히'}</th></tr></thead><tbody>
    ${rows.map(r=>{const t=todo(r);return `<tr><th scope="row" style="font-weight:400"><div class="nm"><button class="bkb" data-act="${ed?'spend':'detail'}" data-id="${r.id}" aria-label="${esc(r.name)}: ${esc(levelText(r))}${ed?'. 사용량 적기':''}" title="${esc(levelText(r))}">${beaker(r)}</button><div><button class="name" data-act="detail" data-id="${r.id}">${esc(r.name)}</button><div class="dim">${esc(r.use)}${r.purpose?' · '+esc(r.purpose):''}</div></div></div></th>
      <td>${esc(r.maker)}<div class="${TEST.mix(r)?'bad':'dim'}">${esc(r.place)}</div>${TEST.mix(r)?`<button class="lnk" data-act="filter" data-v="mix">함께 보관 주의</button>`:''}</td><td class="n">${r.no?esc(r.no):'<span class="bad">없음</span>'}</td><td class="n">${r.rev?esc(r.rev):'<span class="bad">비어 있음</span>'}</td>
      <td class="n">${r.made?esc(r.made):'<span class="bad">비어 있음</span>'}</td><td class="n">${!r.exp?'<span class="bad">비어 있음</span>':expired(r)?`<span class="bad">${esc(r.exp)}<br>기한 지남</span>`:esc(r.exp)}</td><td class="n">${qtyLv(r)}${(p=>p.s==='now'?'<div class="bad">발주 필요</div>':p.s==='soon'?`<div class="dim">${+p.order.slice(5,7)}/${+p.order.slice(8)}까지 발주</div>`:p.s==='done'?'<div style="color:var(--blue)">발주함</div>':'')(plan(r))}${ed?`<button class="lnk sp" data-act="spend" data-id="${r.id}">사용량 적기</button>`:''}</td>
      <td>${stChip(r)}</td>
      <td>${ed?`<button class="btn do" data-act="${t[0]}" data-id="${r.id}"><span>${esc(t[1])}</span><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>`:`<button class="btn do" data-act="detail" data-id="${r.id}"><span>상세 보기</span><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>`}</td></tr>`}).join('')}</tbody></table></div></section>`;
  $('#list').innerHTML=tiles+body;
}
/* 발주현황: 해야 할 것과 이미 한 것을 나눠 보여 준다 */
function orderBoard(a,ed){
  const P=a.map(x=>({x,p:plan(x)})),by=(m,n)=>(m.p.order||'').localeCompare(n.p.order||''),need=P.filter(o=>o.p.s==='now').sort(by),soon=P.filter(o=>o.p.s==='soon').sort(by),done=P.filter(o=>o.x.ordered).sort((m,n)=>m.x.ordered.localeCompare(n.x.ordered)),no=P.filter(o=>o.p.s==='none');
  const left=x=>`${esc(x.qty)||'남은 양 모름'}${pct(x)===null?'':` (${pct(x)}%)`}`;
  const line=(o,on)=>`<li>${ed?`<label class="pick"><input type="checkbox" data-pick="${o.x.id}" ${on?'checked':''} aria-label="${esc(o.x.name)} 발주할 시약으로 고르기"></label>`:''}${beaker(o.x)}<div class="gr"><button class="name" data-act="detail" data-id="${o.x.id}">${esc(o.x.name)}</button><div class="dim">${esc(o.x.maker)} · ${left(o.x)}</div><div>${o.p.need?`<span class="bad">${o.p.need}</span>`:`${o.p.order}까지 발주`}${o.p.u&&!o.p.byExp?`<span class="dim"> · 하루 ${num(o.p.u.v)} ${o.x.unit}, ${o.p.out}에 다 씀</span>`:''}</div></div></li>`;
  return `<div class="board"><section class="card"><div class="pad"><h2 class="t">발주해야 하는 시약 <span class="cnt red">${need.length}</span></h2></div>
      ${need.length?`<ul>${need.map(o=>line(o,true)).join('')}</ul>`:'<p class="pad dim">지금 발주할 시약이 없습니다. 남은 양을 최근에 적었는지 확인하세요.</p>'}
      ${soon.length?`<h3 class="sub">2주 안에 발주할 시약 ${soon.length}</h3><ul>${soon.map(o=>line(o,false)).join('')}</ul>`:''}
      ${ed&&(need.length||soon.length)?'<div class="pad"><button class="btn main" data-act="orderpick" style="width:100%">고른 시약 발주하기</button></div>':''}</section>
    <section class="card"><div class="pad"><h2 class="t">발주한 시약 <span class="cnt">${done.length}</span></h2></div>
      ${done.length?`<ul>${done.map(({x})=>{const due=addDay(x.ordered,+x.lead||0),late=due<today();return `<li>${beaker(x)}<div class="gr"><button class="name" data-act="detail" data-id="${x.id}">${esc(x.name)}</button><div class="dim">${esc(x.maker)} · ${left(x)}</div><div>발주 ${x.ordered}${x.orderQty?` · ${num(x.orderQty)} ${x.unit}`:''}<br><span class="${late?'bad':''}">도착 예정 ${due}${late?' · 예정일 지남':''}</span></div>${ed?`<div class="row" style="margin-top:8px"><button class="btn main" data-act="arrive" data-id="${x.id}">입고 처리</button><button class="btn" data-act="unorder" data-id="${x.id}">발주 취소</button></div>`:''}</div></li>`}).join('')}</ul>`:'<p class="pad dim">도착을 기다리는 시약이 없습니다.</p>'}</section></div>
    ${no.length?`<p class="notice">발주할 날을 계산하지 못한 시약: ${no.map(o=>ed?`<button class="lnk" data-act="stock" data-id="${o.x.id}">${esc(o.x.name)}</button>`:esc(o.x.name)).join(', ')}. 남은 양과 하루 사용량을 적으면 계산합니다.</p>`:''}`;
}
/* 사업소 예산: 올해 배정액 · 집행액 · 남은 예산, 월별·과목별 집행, 구입 이력 */
function budgetView(){
  const site=S.site,ed=canEdit(site),yr=curYear(),amt=budgetAmt(site,yr),sp=spentYear(site,yr),pr=amt?Math.round(sp/amt*100):0,
        pend=pendReqOf(site),pe=pendEst(site),left=amt-sp,after=left-pe,bg=buysOf(site,yr).slice().sort((a,b)=>b.d.localeCompare(a.d)),
        canSet=ed||S.user.role==='admin';
  const tile=(l,v,sub,bad)=>`<div class="tile"><span>${l}</span><strong class="${bad&&v?'bad':''}">${v}</strong><span class="dim" style="font-size:13px">${sub}</span></div>`;
  const months=[...Array(6)].map((_,i)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-5+i);return d.getFullYear()+'-'+pad(d.getMonth()+1)}),
        mv=months.map(m=>spentMonth(site,m)),mx=Math.max(1,...mv);
  const cats=BG_CATS.map(c=>[c,bg.filter(p=>buyCat(p)===c).reduce((a,p)=>a+amtOf(p),0)]),cmax=Math.max(1,...cats.map(c=>c[1]));
  const note=amt?(pend.length?`승인 대기 ${pend.length}건(예상 ${won(pe)})을 모두 승인하면 남은 예산은 ${won(after)}${after<0?' — 배정액을 넘습니다.':'.'}`:'승인 대기 중인 요청이 없습니다.'):`아직 올해 배정액이 정해지지 않았습니다.${canSet?' ‘배정액 바꾸기’로 입력하세요.':''}`;
  return readOnly()+`
    <div class="tiles" role="group" aria-label="${yr}년 예산 요약">
      ${tile(yr+'년 배정액',amt?manwon(amt):'미정',amt?won(amt):'배정액을 입력하세요')}
      ${tile('집행액',manwon(sp),amt?`구입 ${bg.length}건 · 집행률 ${pr}%`:`구입 ${bg.length}건`)}
      ${tile('남은 예산',amt?manwon(left):'—',amt?(left<0?'배정액을 넘었습니다':`승인 대기 예상 ${won(pe)} 반영 전`):'배정액을 입력하면 계산합니다',left<0)}
      ${tile('승인 대기 요청',pend.length+'건',pend.length?`예상 ${won(pe)}`:'대기 중인 요청 없음')}
    </div>
    <section class="card pad bgtop"><div class="row between"><h2 class="t">${yr}년 예산 집행률</h2>${canSet?`<button class="btn" data-act="budgetEdit" data-id="${site}">배정액 바꾸기</button>`:''}</div>
      <div class="row between bglab"><b>${amt?pr+'%':'배정액 미정'}</b><span class="dim">${amt?`${won(sp)} / ${won(amt)}`:`지금까지 구입 ${won(sp)}`}</span></div>
      <div class="bar ${pr>=90?'over':''}" role="img" aria-label="예산 집행률 ${pr}%"><i style="width:${Math.min(100,Math.max(0,pr))}%"></i></div>
      <p class="${amt&&after<0?'bad':'dim'}">${note}</p>
    </section>
    <div class="bgcols">
      <section class="card"><h2 class="t">최근 6개월 집행액</h2>
        <div class="mb" role="img" aria-label="최근 6개월 집행액: ${months.map((m,i)=>+m.slice(5)+'월 '+(mv[i]?won(mv[i]):'0원')).join(', ')}">${months.map((m,i)=>`<div title="${m}: ${won(mv[i])}"><b>${mv[i]?manwon(mv[i]):'0'}</b><i style="height:${Math.max(mv[i]?6:2,Math.round(mv[i]/mx*110))}px;${i===5?'background:var(--blue)':''}"></i><span class="dim">${+m.slice(5)}월</span></div>`).join('')}</div>
        ${mv.some(Boolean)?'':'<p class="dim">최근 6개월 동안 구입한 기록이 없습니다.</p>'}</section>
      <section class="card"><h2 class="t">과목별 집행액</h2>
        ${cats.some(c=>c[1])?`<div class="hbs bgh">${cats.filter(c=>c[1]).map(([n,v])=>`<div class="hb" title="${esc(n)}: ${won(v)}"><span>${esc(n)}</span><div class="tr"><i style="width:${Math.max(3,Math.round(v/cmax*100))}%"></i></div><b>${manwon(v)}</b></div>`).join('')}</div>`:'<p class="dim">올해 구입 기록이 없습니다.</p>'}
        <p class="dim bgcap">과목은 시약 용도로 나눕니다 (수처리용 → 정수 약품비, 실험실용 → 수질분석 시약비).</p></section>
    </div>
    ${pend.length?`<section class="card"><div class="row between pad" style="padding-bottom:6px"><h2 class="t">승인을 기다리는 요청 <span class="cnt">${pend.length}</span></h2><button class="lnk" data-act="go" data-v="req">구입 요청 보기</button></div>
      <ul class="bgrq">${pend.map(q=>`<li><div><b>${esc(q.name)}</b> <span class="dim">${num(q.qty)} ${esc(q.unit)} · ${esc(q.maker||'')}</span><div class="dim">${esc(q.by)} · ${esc(q.when.slice(0,10))} · ${esc(q.reason)}</div></div><div class="bga"><b>${won(estOf(q))}</b><span class="dim">대기 전체 예상 ${won(pe)}</span></div></li>`).join('')}</ul></section>`:''}
    <section class="card" style="overflow:hidden"><div class="row between pad" style="padding-top:12px;padding-bottom:12px"><h2 class="t">${yr}년 구입 이력 <span class="cnt">${bg.length}</span></h2><b>합계 ${won(sp)}</b></div>
      ${bg.length?`<div class="scroll"><table class="bgtbl"><thead><tr><th scope="col">구입일</th><th scope="col">시약</th><th scope="col">수량</th><th scope="col">단가</th><th scope="col">금액</th><th scope="col">요청자</th></tr></thead><tbody>${bg.map(p=>`<tr><td class="n">${esc(p.d)}</td><td><b>${esc(p.name)}</b><div class="dim">${esc(p.maker||'')}</div></td><td class="n">${num(p.qty)} ${esc(p.unit)}</td><td class="n">${won(unitPrice(p.name,p.unit))}/${esc(p.unit)}</td><td class="n"><b>${won(amtOf(p))}</b></td><td>${esc(p.by)}</td></tr>`).join('')}</tbody></table></div>`:`<p class="pad dim">올해 구입 이력이 없습니다.</p>`}</section>`;
}
/* 함께 보관: 보관 위치마다 선반처럼 늘어놓고, 부딪치는 약품을 표시한다 */
function placeBoard(a,ed){
  const G={};a.forEach(x=>{const k=spot(x)||'-';(G[k]=G[k]||{name:x.place||'위치를 적지 않은 시약',none:!spot(x),L:[],C:[]}).L.push(x)});
  const all=[];a.forEach((x,i)=>a.slice(i+1).forEach(y=>{const c=clash(x,y);if(!c)return;all.push(c);if(spot(x)&&spot(x)===spot(y))G[spot(x)].C.push(c)}));
  const gs=Object.values(G).sort((m,n)=>Math.max(0,...n.C.map(c=>c.lv))-Math.max(0,...m.C.map(c=>c.lv))||m.none-n.none),no=a.filter(x=>!x.kind),guess=a.filter(x=>x.guess);
  const why=c=>`${esc(c.why)}<span class="dim"> (${c.doc.length?c.doc.map(esc).join(', ')+'의 MSDS 10번':'일반적인 혼합 위험'})</span>`;
  return `<p class="notice">표시가 없어도 안전하다는 보증은 아닙니다. MSDS 10번을 함께 확인하세요.</p>
    <div class="places">${gs.map(g=>{const m=Math.max(0,...g.C.map(c=>c.lv)),hot=new Set();g.C.filter(c=>c.lv===2).forEach(c=>{hot.add(c.a.id);hot.add(c.b.id)});
      return `<section class="card place ${m===2?'hot':''}"><div class="row between"><h3>${esc(g.name)}</h3>${g.none?'<span class="chip view">비교 못 함</span>':m===2?'<span class="chip stop">떨어뜨려 보관</span>':m===1?'<span class="chip view">확인 필요</span>':'<span class="chip new">찾은 위험 없음</span>'}</div>
      <div class="shelf">${g.L.map(x=>`<button class="jar ${hot.has(x.id)?'hot':''}" data-act="detail" data-id="${x.id}">${beaker(x,44)}<b>${esc(x.name)}</b><span class="dim">${x.kind?KINDS[x.kind]:'성질 모름'}</span></button>`).join('')}</div>
      ${g.C.sort((p,q)=>q.lv-p.lv).map(c=>`<div class="cl ${c.lv===2?'hot':''}"><p><b>${esc(c.a.name)} + ${esc(c.b.name)}</b>${c.lv===1?' <span class="dim">확인 필요</span>':''}<br>${why(c)}</p>${ed?`<div class="row">${[c.a,c.b].map(x=>`<button class="btn" data-act="move" data-id="${x.id}">${esc(x.name)} 옮기기</button>`).join('')}</div>`:''}</div>`).join('')}</section>`}).join('')}</div>
    ${no.length?`<p class="notice bad">성질을 정하지 않아 비교하지 못한 시약: ${no.map(x=>ed?`<button class="lnk" data-act="edit" data-id="${x.id}">${esc(x.name)}</button>`:esc(x.name)).join(', ')}</p>`:''}
    ${guess.length?`<p class="notice">이름을 보고 성질을 추정한 시약: ${guess.map(x=>`${esc(x.name)}(${KINDS[x.kind]})`).join(', ')}. ‘정보 고치기’에서 맞는지 확인해 주세요.</p>`:''}
    ${all.length?`<details class="card pad"><summary>이 사업장에서 함께 두면 안 되거나 확인할 조합 모두 보기 (${all.length})</summary><ul class="pairs">${all.sort((p,q)=>q.lv-p.lv).map(c=>`<li>${lvChip(c.lv)}<div><b>${esc(c.a.name)} + ${esc(c.b.name)}</b><br>${why(c)}</div></li>`).join('')}</ul></details>`:''}`;
}
