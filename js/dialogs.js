/* ===== 5. 창 ===== */
let onOk=null;
function open(title,body,foot='',ok=null){
  reading++;if(view){view.close();view=null}D.classList.remove('wide');onOk=ok;D.innerHTML=`<form novalidate><div class="dh"><h2 id="dt">${title}</h2><button type="button" class="btn" data-act="close">닫기</button></div><div class="db">${body}<p class="err" role="alert" hidden></p></div>${foot?`<div class="df">${foot}</div>`:''}</form>`;
  if(!D.open)D.showModal();D.scrollTop=0;
}
const okBtn=t=>`<button type="submit" class="btn main">${t}</button>`;
document.addEventListener('submit',async e=>{if(e.target.id!=='lf')return;e.preventDefault();const a=$('#uid'),b=$('#upw'),m=e.target.querySelector('.err'),go=e.target.querySelector('.cta'),x=!a.value.trim()?a:!b.value?b:null,bad=t=>{m.textContent=t;m.hidden=false};
  if(x){bad((x===a?'아이디':'비밀번호')+'를 입력하세요.');x.focus();return}
  if(go.disabled)return;go.disabled=true;m.hidden=true;try{const{user}=await API.login(a.value.trim(),b.value);await enter(user)}catch(x){bad(x.message);b.select()}finally{go.disabled=false}});
D.addEventListener('submit',e=>{e.preventDefault();if(!onOk)return;const f={};new FormData(e.target).forEach((v,k)=>f[k]=typeof v==='string'?v.trim():v);
  const m=onOk(f);if(m){const p=D.querySelector('.err');p.textContent=m;p.hidden=false;p.scrollIntoView({block:'nearest'})}else if(m!==false)D.close()});
const fld=(k,l,v,type='text',w='',ro=false)=>`<label class="${w}${ro?' locked':''}"><span>${l}</span>${type==='area'?`<textarea name="${k}" ${ro?'readonly tabindex="0"':''}>${esc(v)}</textarea>`:`<input type="${type}" name="${k}" value="${esc(v)}" ${ro?'readonly':''} ${type==='date'?'max="2099-12-31"':''}>`}</label>`;
const fileFld='<label class="w"><span>MSDS 원본 파일 (PDF 또는 사진, 선택)</span><input type="file" name="file" accept="application/pdf,image/*"></label>';

const ACT={
  begin:()=>{const e=$('#start'),go=()=>{S.start=false;e.classList.remove('leave');render();scrollTo(0,0);$('#uid').focus({preventScroll:true})};if(matchMedia('(prefers-reduced-motion:reduce)').matches)go();else{e.classList.add('leave');setTimeout(go,430)}},
  gohome:()=>{S.more=false;S.site=S.user.site||'g';S.view=S.user.role==='admin'?'adm_dash':'home';S.home='all';S.sheet=null;clear();$('#sq').value='';$('#app').classList.remove('drawer');sideSync();render();scrollTo(0,0)},
  msdshelp:()=>open('MSDS 상태는 무슨 뜻인가요?',`<p><b>MSDS</b>는 시약이 얼마나 위험한지, 사고가 나면 어떻게 할지 적은 안내서입니다. <b>MSDS 상태</b>는 그 안내서를 <b>최신 것으로 갖춰 두었는지</b>를 뜻합니다.</p>
    <ol class="stx">${[['old','KOSHA 번호가 없는 예전 자료입니다.','업체에 새 자료를 요청하세요.'],['ask','업체에 요청했고 아직 받지 못했습니다.',WAIT+'일이 지나면 재촉할 일로 알려 줍니다.'],['new','KOSHA 번호가 적힌 자료를 갖췄습니다.','시약을 쓰는 곳에서 바로 볼 수 있게 두세요.']].map(([k,x,y],i)=>`<li class="${k}">${docIcon(k)}<b>${ST[k]}</b><p>${x}</p><p class="dim">${y}</p></li>`).join('')}</ol><p class="dim">시약의 품질이나 남은 양과는 관계가 없습니다.</p>`),
  ckall:b=>{const k=b.dataset.c,c=CHECKS.find(x=>x[0]===k),a=itemsOf(S.site),on=!a.every(r=>r.check[k]);change(S.site,`점검표 ‘${c[1]}’: 시약 ${a.length}개 모두 ${on?'확인함':'확인 취소'}`,()=>a.forEach(r=>r.check[k]=on));const n=document.querySelector(`[data-act=ckall][data-c="${k}"]`);if(n)n.focus({preventScroll:true})},
  tocmp:()=>{const e=$('#scan'),box=e.querySelector('.pvbox'),f=D.querySelector('form');reading++;f.classList.remove('scanning');cmpOn(view.name,box);e.remove();grow();D.scrollTop=0;const x=f.elements.name;if(x)x.focus({preventScroll:true});view.go('name')},
  cmp:b=>{b.hidden=true;compare(b.dataset.id)},
  usesrc:b=>{const e=D.querySelector(`[name=s_${b.dataset.k}]`);e.value=b._t;b.remove();grow();e.focus()},
  showpw:b=>{const e=$('#upw'),on=e.type==='password';e.type=on?'text':'password';b.textContent=on?'숨기기':'보기';b.setAttribute('aria-pressed',on)},
  home:b=>{const v=b.dataset.v;S.home=S.home===v?'all':v;S.more=false;render();const n=document.querySelector(`[data-act=home][data-v="${v}"]`);if(n)n.focus({preventScroll:true});const r=$('.today').getBoundingClientRect();if(r.top<0||$('#todo').getBoundingClientRect().top>innerHeight*.6)$('#todo').scrollIntoView({block:'start'})},
  logout:()=>{API.logout().catch(()=>{});signedOut(true)},
  go:b=>{S.view=b.dataset.v;render();scrollTo(0,0)},
  site:b=>{S.site=b.dataset.id;S.sheet=null;if(S.view==='account'||S.view==='req'||S.view.startsWith('adm_'))S.view='home';S.home='all';clear();$('#sq').value='';render();scrollTo(0,0)},
  use:b=>{S.use=b.dataset.v;S.q='';render()},
  filter:b=>{S.filter=b.dataset.v;S.q='';$('#q').value='';drawList()},
  clear:()=>{clear();render()},
  close:()=>D.close(),
  print:()=>window.print(),
  toorder:()=>{clear();S.filter='order';S.view='list';render();scrollTo(0,0)},
  findopen:()=>{const c=$('#app').classList;if(!mobile()&&c.contains('closed')){c.remove('closed');try{localStorage.setItem(KEY+'-side','1')}catch(e){}sideSync()}$('#sq').focus({preventScroll:true})},
  side:()=>{const m=mobile(),c=$('#app').classList;if(m)c.toggle('drawer');else{c.toggle('closed');try{localStorage.setItem(KEY+'-side',c.contains('closed')?'0':'1')}catch(e){}}sideSync(true)},
  photo:()=>$('#photo').click(),
  nophoto:()=>savePhoto(null,'기본 그림으로 바꿨습니다.'),
  reset:()=>open('시연 자료 되돌리기','<p>등록하거나 고친 내용, 올린 파일, 변경 기록이 모두 지워지고 처음 자료로 돌아갑니다. 모든 사업장에 적용됩니다.</p>',okBtn('처음으로 되돌리기'),()=>{API.reset().then(s=>{setState(s);render();toast('처음 자료로 되돌렸습니다.')},e=>toast(e.message))}),
  godiff:()=>{S.view='diff';render();scrollTo(0,0)},
  diffok:b=>{const r=get(b.dataset.id);change(r.site,`${r.name}: 개정 내용을 확인함`,()=>{r.diff=null;r.check.review=true})},
  detail:b=>{const r=get(b.dataset.id),t=todo(r),ed=canEdit(r.site);
    /* 위험성·보호구·응급조치는 1장 요약본에만 둔다. 이 창은 되도록 스크롤 없이 다 보이게 한다 */
    open(esc(r.name),`<div class="row dtop">${beaker(r,60)}<div><div style="font-size:20px">${qtyLv(r,'남은 양 모름')}</div><div class="row" style="margin-top:6px">${stChip(r)}${mode(r.site)}</div></div>${sigTag(r)}</div>
    <div class="row"><button type="button" class="btn sos" data-act="sos" data-id="${r.id}">응급 상황</button><button type="button" class="btn" data-act="tosheet" data-id="${r.id}">1장 요약본</button><button type="button" class="btn" data-act="file" data-id="${r.id}">MSDS 원본 보기</button></div>${warnOld(r)}
    <table class="info tight"><tbody>
    <tr><th scope="row">보관 위치</th><td>${esc(r.place||'비어 있음')} · ${esc(r.maker)}</td></tr>
    <tr><th scope="row">날짜</th><td>제조일자 ${esc(r.made||'비어 있음')} · 유효기간 ${esc(r.exp||'비어 있음')}${expired(r)?' <b class="bad">기한 지남</b>':''}</td></tr>
    <tr><th scope="row">KOSHA MSDS 번호</th><td><b>${esc(r.no||'없음')}</b> · 최종 개정일 ${esc(r.rev||'비어 있음')}${r.asked?' · 업체 요청일 '+esc(r.asked):''}${r.placed?' · 갖춰 둔 날 '+esc(r.placed):''}</td></tr>
    <tr><th scope="row">발주</th><td>${(p=>`<span class="chip ${PC[p.s]}">${PT[p.s]}</span>${p.need?' '+p.need:''}${r.ordered?' 발주일 '+r.ordered:''}${p.order&&!p.need?' 발주할 날 '+p.order:''}${p.u?`\n하루 ${num(p.u.v)} ${r.unit} 사용 (${p.u.by}), ${p.out}에 다 씀`:''}${p.s==='none'?' '+p.t:''}`)(plan(r))}</td></tr>
    <tr><th scope="row">떨어뜨릴 약품<small>이 사업장에 있는 것</small></th><td>${!r.kind?'<b class="bad">성질을 정하지 않아 비교하지 못했습니다.</b>':clashOf(r).map(c=>`<b class="${spot(c.b)&&spot(c.b)===spot(r)?'bad':''}">${esc(c.b.name)}</b> (${esc(c.b.place||'위치 비어 있음')}${spot(c.b)&&spot(c.b)===spot(r)?', 지금 같은 곳에 있음':''})${c.lv===1?' · 확인 필요':''}<small>${esc(c.why)}</small>`).join('')||'등록된 시약 중에서는 찾지 못했습니다. MSDS 10번도 확인하세요.'}</td></tr></tbody></table>`,
    ed?`<button type="button" class="btn" data-act="edit" data-id="${r.id}">정보 고치기</button><button type="button" class="btn" data-act="spend" data-id="${r.id}">사용량 적기</button>${r.st==='old'?`<button type="button" class="btn" data-act="place" data-id="${r.id}">새 MSDS 받았어요</button>`:''}${t[0]!=='edit'?`<button type="button" class="btn main" data-act="${t[0]}" data-id="${r.id}">${esc(t[1])}</button>`:''}`:'')},
  sos:b=>{const r=get(b.dataset.id);open('응급 상황: '+esc(r.name),`<div class="sosbox"><p><b>위급하면 먼저 119에 신고하세요.</b></p><div class="row"><a class="btn sos" href="tel:119">119 전화</a><button type="button" class="btn" data-act="file" data-id="${r.id}">MSDS 원본 보기</button></div><dl>${SAFE.filter(s=>SOS.includes(s[0])).map(s=>`<dt>${s[1]}</dt><dd>${val(r.safe[s[0]])}</dd>`).join('')}</dl></div>${warnOld(r)}<p class="dim">시연용 가상 자료입니다. 실제 사고에는 MSDS 원본과 119 안내를 따르세요.</p>`,`<button type="button" class="btn" data-act="detail" data-id="${r.id}">상세로 돌아가기</button>`)},
  file:async b=>{const r=get(b.dataset.id),k=b.dataset.k,sheet=b.dataset.from==='tosheet',own=db.files[r.id],ref=db.ref[r.id],ed=canEdit(r.site),up=ed?`<details class="upf" ${own||ref?'':'open'}><summary>${own?'다른 파일로 바꾸기':'업체가 준 원본 올리기'}</summary><div class="form">${fileFld}</div></details>`:'';
    open('MSDS 원본: '+esc(r.name),(own||ref?`${own?'':'<p class="notice bad"><b>안전보건공단의 참고 자료입니다.</b> 업체가 준 이 제품의 MSDS가 아닙니다. 업체 원본을 받으면 올려 주세요.</p>'}<div class="row between"><span>${esc(own?own.name:db.docs[ref])}</span><div class="row"><div class="zm" role="group" aria-label="원본 크기"><button type="button" data-act="zoom" data-v="-1" aria-label="축소">−</button><button type="button" data-act="zoom" data-v="0" id="zmv" aria-label="원래 크기로" aria-live="polite">100%</button><button type="button" data-act="zoom" data-v="1" aria-label="확대">+</button></div><a class="btn" id="dl" hidden>내려받기</a></div></div>${k?'<p id="srcsay" role="status" hidden></p>':''}<div class="pvbox big" tabindex="0" aria-label="MSDS 원본"></div>`:`<p><b>등록된 원본 파일이 없습니다.</b> 가지고 있는 종이 MSDS를 확인하세요.</p>`)+up,
      `<button type="button" class="btn" data-act="${sheet?'tosheet':'detail'}" data-id="${r.id}">${sheet?'1장 요약본으로':'상세로'} 돌아가기</button>${ed?okBtn('파일 올리기'):''}`,f=>{if(!f.file||!f.file.size)return'올릴 파일을 고르세요.';if(f.file.size>20*1024*1024)return'20MB보다 큰 파일은 올릴 수 없습니다.';if(!/^image\/|pdf$/i.test(f.file.type)&&!/\.pdf$/i.test(f.file.name))return'PDF나 사진만 올릴 수 있습니다.';change(r.site,`${r.name}: MSDS 원본 파일을 올림`,()=>takeFile(r.id,f))});
    if(!own&&!ref)return;D.classList.add('wide');const n=reading,box=D.querySelector('.pvbox');
    try{const x=await API.file(r.id);if(n!==reading)return;const v=await docView(box,x);if(n!==reading){v.close();return}view=v;const a=$('#dl'),u=URL.createObjectURL(x);a.href=u;a.download=own?own.name:'참고용_'+db.docs[ref];a.hidden=false;const c=v.close;v.close=()=>{URL.revokeObjectURL(u);c()};
      if(k)await findSrc(r,k,n)}
    catch(e){box.innerHTML=`<p class="pvmsg">${esc(e.message)}</p>`}},
  zoom:b=>zoomBy(+b.dataset.v),
  tosheet:b=>{const r=get(b.dataset.id);if(!r)return;open('1장 요약본: '+esc(r.name),sheetCard(r),`<button type="button" class="btn" data-act="detail" data-id="${r.id}">상세로 돌아가기</button><button type="button" class="btn main" data-act="print">인쇄 또는 PDF 저장</button>`);D.classList.add('wide')},
  ask:b=>{const r=get(b.dataset.id);
    open('업체에 요청하기: '+esc(r.name),`<p>아래 문구를 복사해 ${esc(r.maker)}에 보낸 뒤 ‘업체에 요청함’을 누르세요.</p><label><span><b>요청 문구</b></span><textarea id="msg" rows="6">안녕하세요. ${esc(siteName(r.site))} ${esc(S.user.name)}입니다.\n저희가 쓰는 ‘${esc(r.name)}’의 MSDS를 확인해 보니 KOSHA 번호가 적혀 있지 않습니다. 갖춰 둔 자료를 최신으로 바꾸려고 합니다.\nKOSHA 번호가 적힌 최신 MSDS를 보내 주시면 감사하겠습니다.</textarea></label><div><button type="button" class="btn" data-act="copy">문구 복사</button></div><div class="form">${fld('d','요청일',today(),'date')}</div>`,okBtn('업체에 요청함'),f=>{if(!f.d)return'요청일을 입력하세요.';change(r.site,`${r.name}: 업체에 새 MSDS를 요청함 (${f.d})`,()=>{r.st='ask';r.asked=f.d})})},
  copy:()=>{const m=$('#msg');m.select();const old=()=>{toast(document.execCommand('copy')?'문구를 복사했습니다.':'복사하지 못했습니다. 문구를 직접 선택해 복사하세요.')};navigator.clipboard?navigator.clipboard.writeText(m.value).then(()=>toast('문구를 복사했습니다.'),old):old()},
  place:b=>{const r=get(b.dataset.id);
    open('새 MSDS 받음: '+esc(r.name),`<p>새 MSDS에 적힌 KOSHA 번호와 개정일을 입력하세요. 둘 다 있어야 완료됩니다.</p><div class="form">${fld('no','KOSHA MSDS 번호 (고유 식별번호)','')}${fld('rev','MSDS 최종 개정일','','date')}${fld('placed','갖춰 둔 날',today(),'date')}${fileFld}</div>`,okBtn('최신 MSDS 갖춤'),f=>{
      const miss=[!f.no&&'KOSHA 번호',!f.rev&&'최종 개정일',!f.placed&&'갖춰 둔 날'].filter(Boolean);if(miss.length)return'빠진 칸: '+miss.join(', ');
      if(f.rev>today())return'최종 개정일이 오늘보다 뒤입니다. 다시 확인하세요.';
      change(r.site,`${r.name}: 최신 MSDS를 갖춤 (${f.no})`,()=>{r.diff={old:{'KOSHA 번호':r.no||'없음','최종 개정일':r.rev||'비어 있음'},now:{'KOSHA 번호':f.no,'최종 개정일':f.rev}};r.no=f.no;r.rev=f.rev;r.placed=f.placed;r.st='new';r.recheck=true;r.check.original=true;r.check.sheet=false;takeFile(r.id,f)})})},
  expire:b=>{const r=get(b.dataset.id);
    open('기한 지난 시약: '+esc(r.name),`<p>유효기간이 <b>${esc(r.exp)}</b>에 지났습니다. 처리한 내용을 고르세요.</p><div class="form"><label class="w"><span>처리 내용</span><select name="how">${r.stop?'':'<option value="stop">사용 중지로 표시</option>'}<option value="gone">폐기 완료 (목록에서 빠지고 변경 기록에 남음)</option><option value="fix">라벨을 다시 보고 유효기간 고치기</option></select></label></div>`,okBtn('저장'),f=>{
      if(f.how==='fix'){ACT.edit(b);return false}
      if(f.how==='stop')change(r.site,`${r.name}: 유효기간이 지나 사용 중지로 표시함`,()=>{r.stop=true});
      else change(r.site,`${r.name} ${r.qty} (${r.place}): 폐기 완료로 기록함`,()=>{db.items=db.items.filter(x=>x!==r)})})},
  move:b=>{const r=get(b.dataset.id);
    open('보관 위치 바꾸기: '+esc(r.name),`<p>지금 위치: <b>${esc(r.place||'비어 있음')}</b></p>${nearClash(r).map(c=>`<p class="notice bad">${esc(c.b.name)}: ${esc(c.why)}</p>`).join('')}<p>먼저 실제로 옮긴 다음, 옮긴 위치를 고르세요.</p><fieldset class="where"><legend class="sr">옮긴 위치</legend>${[...new Map(itemsOf(r.site).filter(x=>spot(x)&&spot(x)!==spot(r)).map(x=>[spot(x),x.place])).values()].map(pl=>{const c=nearClash({...r,place:pl}),b=c.filter(x=>x.lv===2);return `<label class="${b.length?'no':''}"><input type="radio" name="to" value="${esc(pl)}" ${b.length?'disabled':''}><span><b>${esc(pl)}</b><br>${b.length?`<span class="bad">둘 수 없음: ${b.map(x=>esc(x.b.name)).join(', ')}</span>`:c.length?`<span class="dim">확인 필요: ${c.map(x=>esc(x.b.name)+' ('+esc(x.why)+')').join(', ')}</span>`:'<span class="dim">찾은 위험 없음</span>'}</span></label>`}).join('')}<label><input type="radio" name="to" value=""><span><b>다른 위치 직접 적기</b></span></label></fieldset><div class="form">${fld('place','직접 적는 위치','')}${fld('s_avoid','',r.safe.avoid).replace('<label class="">','<label hidden>')}</div><p class="notice bad" id="mixhint" hidden></p>`,okBtn('옮겼음'),f=>{
      if(f.to===undefined)return'옮긴 위치를 고르세요.';if(f.to)f.place=f.to;if(!f.place)return'새 보관 위치를 적으세요.';if(spot({place:f.place})===spot(r))return'지금과 같은 위치입니다.';
      const w=nearClash({...r,place:f.place}).filter(c=>c.lv===2);if(w.length)return'이 위치에도 함께 두면 안 되는 약품이 있습니다: '+w.map(c=>c.b.name).join(', ')+'. 다른 위치를 고르세요.';
      change(r.site,`${r.name}: 보관 위치를 ${r.place||'비어 있음'}에서 ${f.place}(으)로 옮김`,()=>{r.place=f.place})});
    const q=D.querySelector('form');q.dataset.id=r.id;q.dataset.kind=r.kind;q.dataset.name=r.name},
  stock:(b,fill)=>{const r=get(b.dataset.id),p=plan(r),q0=fill&&r.orderQty?+((expired(r)?0:+r.left||0)+ +r.orderQty).toFixed(3):r.left;
    open((fill?'입고 처리: ':'남은 양 적기: ')+esc(r.name),`<div class="row" style="gap:16px;flex-wrap:nowrap"><span id="bkv">${beaker(r,72)}</span><p>${p.need?`<b class="bad">${p.need}</b>`:p.order?`<b>${p.order}</b>까지 발주하면 됩니다.`:p.t+'.'}</p></div><div class="form"><label class="w"><span>기록 종류</span><select name="how"><option value="left">남은 양만 적기</option><option value="fill" ${fill?'selected':''}>새로 들어온 시약을 채움 (합친 양)</option></select></label>
      <label><span>${fill?'합친 양':'지금 남은 양'}</span><input type="number" name="q" min="0" step="any" inputmode="decimal" value="${q0}"></label>${unitSel(r.unit)}
      <label><span>가득 찼을 때 양</span><input type="number" name="full" min="0" step="any" inputmode="decimal" value="${r.full}"></label>${fld('d','날짜',today(),'date')}
      <label><span>하루 사용량 <span class="dim" style="font-weight:400">선택</span></span><input type="number" name="daily" min="0" step="any" inputmode="decimal" value="${r.daily}"></label><label><span>발주 후 도착까지 (일)</span><input type="number" name="lead" min="0" step="1" value="${r.lead}"></label><label><span>여유 (일)</span><input type="number" name="spare" min="0" step="1" value="${r.spare}"></label>
      ${fill&&expired(r)?`<p class="w notice bad">남아 있던 ${esc(r.qty)}는 유효기간이 지나 합친 양에서 뺐습니다. 새 시약과 섞지 말고 따로 폐기하세요. 새 병의 유효기간도 꼭 적으세요.</p>`:''}${`<h3 class="w">새로 들어온 병의 라벨 <span class="dim" style="font-weight:400">새로 들어왔을 때만</span></h3>${fld('made','제조일자','','date')}${fld('exp','유효기간','','date')}`}</div>`,okBtn(fill?'입고 완료':'저장'),f=>{
      if(!f.d)return'날짜를 입력하세요.';if(f.d>today())return'날짜가 오늘보다 뒤입니다.';if(['lead','spare'].some(k=>f[k]===''||+f[k]<0||+f[k]>365))return'도착까지 걸리는 날과 여유는 0~365 사이로 적으세요.';if(f.daily!==''&&!(+f.daily>=0))return'하루 사용량을 숫자로 적으세요.';
      if(f.q===''||!(+f.q>=0))return(fill?'합친 양':'지금 남은 양')+'을 숫자로 적으세요.';if(f.full!==''&&!(+f.full>0))return'가득 찼을 때 양은 0보다 크게 적으세요.';
      const l=r.hist[r.hist.length-1];if(l&&f.d<l.d)return'마지막 기록('+l.d+')보다 앞선 날짜입니다.';
      if(f.unit!==r.unit&&l&&+f.full===+r.full&&r.full!=='')return'단위를 바꿨으면 가득 찼을 때 양도 새 단위로 고치세요.';
      if(f.how==='left'&&l&&f.unit===r.unit&&+f.q>l.q)return'지난 기록('+num(l.q)+' '+r.unit+')보다 많습니다. 새로 들어왔다면 기록 종류를 ‘새로 들어온 시약을 채움’으로 고르세요.';
      if(f.how==='fill'&&expired(r)&&!f.exp)return'지금 유효기간이 지난 상태입니다. 새로 들어온 병의 유효기간을 적으세요.';if(f.made&&f.exp&&f.exp<f.made)return'유효기간이 제조일자보다 앞섭니다. 다시 확인하세요.';if(f.made>today())return'제조일자가 오늘보다 뒤입니다. 다시 확인하세요.';
      change(r.site,`${r.name}: ${f.how==='fill'?'새로 들어온 시약을 채움':'남은 양을 적음'} (${num(f.q)} ${f.unit})`,()=>{r.daily=f.daily===''?'':+f.daily;r.lead=+f.lead;r.spare=+f.spare;if(f.unit!==r.unit)r.hist=[];const e={d:f.d,q:+f.q};
        if(f.how==='fill'){e.fill=1;r.ordered='';r.orderQty='';if(f.made)r.made=f.made;if(f.exp)r.exp=f.exp;if(!expired(r))r.stop=false}
        const n=r.hist.length;if(n&&r.hist[n-1].d===f.d&&!e.fill){if(r.hist[n-1].fill)e.fill=1;r.hist[n-1]=e}else r.hist.push(e);r.unit=f.unit;r.left=+f.q;r.full=Math.max(+f.full||0,+f.q)||'';r.qty=qtyText(r)})})},
  spend:b=>{const r=get(b.dataset.id);if(r.left===''||r.left==null){ACT.stock(b);D.querySelector('.db').insertAdjacentHTML('afterbegin','<p class="notice">지금 남은 양을 한 번 적어 두면, 다음부터는 사용량만 적으면 됩니다.</p>');return}
    const U=SAME[r.unit]||[r.unit];
    open('사용량 적기: '+esc(r.name),`${expired(r)||r.stop?`<p class="notice bad">${expired(r)?`유효기간이 ${r.exp}에 지난 시약입니다.`:'사용 중지로 표시한 시약입니다.'} 쓰지 말고 처리 방법을 먼저 확인하세요.</p>`:''}<div class="row spv"><span id="bkv">${beaker(r,72)}</span><p>지금 <b>${esc(r.qty)}</b><br>사용 후 <b id="aft">${esc(r.qty)}</b></p></div>
      <div class="form"><label><span>사용한 양</span><input type="number" name="used" min="0" step="any" inputmode="decimal" autofocus></label><label><span>단위</span><select name="uu">${U.map(u=>`<option ${u===r.unit?'selected':''}>${u}</option>`).join('')}</select></label>${fld('d','사용한 날',today(),'date')}</div>
      <div class="row"><button type="button" class="lnk" data-act="arrive" data-id="${r.id}">새로 들어온 시약 채우기</button><button type="button" class="lnk" data-act="stock" data-id="${r.id}">남은 양이 실제와 다르면 고치기</button></div>`,okBtn('사용량 저장'),f=>{
      if(!(+f.used>0))return'사용한 양을 0보다 크게 적으세요.';if(!f.d)return'사용한 날을 입력하세요.';if(f.d>today())return'사용한 날이 오늘보다 뒤입니다.';
      const h=r.hist,l=h[h.length-1];if(l&&f.d<l.d)return'마지막 기록('+l.d+')보다 앞선 날짜입니다. 빠뜨린 사용량은 '+l.d+'이나 그 뒤 날짜로 적으세요.';
      const q=spent(r,f.used,f.uu);if(q<0)return'남은 양('+r.qty+')보다 많습니다. 실제와 다르면 ‘남은 양이 실제와 다르면 고치기’를 누르세요.';
      change(r.site,`${r.name}: ${num(f.used)} ${f.uu} 사용함`,()=>{const p=r.hist,n=p.length,e={d:f.d,q};
        /* 같은 날 여러 번 쓰면 한 줄로 모은다. 그날의 첫 양은 남겨야 하루 사용량을 계산할 수 있다 */
        if(n>1&&p[n-1].d===f.d&&!p[n-1].fill)p[n-1]=e;else p.push(e);r.left=q;r.qty=qtyText(r)})})},
  moreduty:()=>{S.more=!S.more;render();$('.more').focus({preventScroll:true})},
  arrive:b=>ACT.stock(b,true),
  unorder:b=>{const r=get(b.dataset.id);open('발주 취소: '+esc(r.name),`<p>${r.ordered}에 발주한 기록을 지웁니다. 발주해야 하는 시약 목록에 다시 나올 수 있습니다.</p><p class="dim">업체에는 따로 알려야 합니다.</p>`,okBtn('발주 기록 지우기'),()=>{change(r.site,`${r.name}: 발주를 취소함`,()=>{r.ordered='';r.orderQty=''})})},
  order1:b=>orderForm([get(b.dataset.id)]),
  orderpick:()=>{const a=[...document.querySelectorAll('[data-pick]:checked')].map(e=>get(e.dataset.pick));if(!a.length){toast('발주할 시약을 하나 이상 고르세요.');return}orderForm(a)},
  next:b=>{const r=get(b.dataset.id);open('다음 확인일: '+esc(r.name),`<p>MSDS 개정 여부를 다시 확인할 날짜를 정하세요.</p><div class="form">${fld('d','다음 확인일',r.next,'date')}</div>`,okBtn('저장'),f=>{if(!f.d)return'날짜를 입력하세요.';if(f.d<today())return'오늘이나 그 뒤의 날짜를 입력하세요.';change(r.site,`${r.name}: 다음 확인일을 ${f.d}로 정함`,()=>{r.next=f.d})})},
  add:()=>form(null),
  paste:async()=>{const t=$('#paste').value;if(sq(t).length<80){say('붙여 넣은 글이 너무 짧습니다. MSDS 전체를 복사해 넣으세요.','bad');return}const n=++reading,f=D.querySelector('form');delete f.dataset.busy;try{const{result}=await API.parseText(t);if(n===reading&&f.isConnected)fill(f,result)}catch(e){say(e.message,'bad')}},
  edit:b=>form(get(b.dataset.id))
};
/* 발주: 업체별 요청 문구를 만들고, 보낸 뒤 발주함으로 기록한다 */
function orderText(){const f=D.querySelector('form'),M={};(f._items||[]).forEach(r=>(M[r.maker]=M[r.maker]||[]).push(r));
  return Object.entries(M).map(([m,L])=>`[${m}]\n안녕하세요. ${siteName(L[0].site)} ${S.user.name}입니다.\n아래 시약을 구입하려고 합니다. 견적과 도착 예정일을 알려 주시면 감사하겠습니다.\n${L.map(r=>`- ${r.name}: ${f.elements['n_'+r.id].value||'(수량)'} ${r.unit}`).join('\n')}\nKOSHA 번호가 적힌 최신 MSDS도 함께 보내 주세요.`).join('\n\n')}
/* 구입 요청: 사업장이 요청을 올리면 본사 관리자가 승인한다. 승인되면 발주함으로 기록된다 */
/* 필요한 날짜: 오늘 이후만 고를 수 있고, 처음 값은 오늘 */
const needFld=()=>`<label><span>필요한 날짜</span><input type="date" name="d" value="${today()}" min="${today()}" max="2099-12-31"></label>`;
const needCheck=f=>!f.d?'필요한 날짜를 고르세요.':f.d<today()?'필요한 날짜는 오늘이나 그 뒤여야 합니다.':'';
/* 구입 요청은 모두 L 단위로 받는다 */
const toL=(v,u)=>u==='mL'?v/1000:v;
const reqQty=r=>{const v=r.full>0?+(expired(r)?r.full:Math.max(r.full-(+r.left||0),0)).toFixed(3)||r.full:'';return v===''?'':+toL(+v,r.unit).toFixed(3)};
const pendingReq=id=>db.requests.find(q=>q.st==='pending'&&q.item===id);
function orderForm(a){
  if(!a.length||!canEdit(a[0].site)){toast('다른 사업장 자료는 볼 수만 있습니다.');return}
  const dup=a.filter(r=>pendingReq(r.id));a=a.filter(r=>!pendingReq(r.id));
  if(!a.length){toast('이미 승인을 기다리는 구입 요청이 있습니다.');return}
  open('구입 요청하기: '+(a.length>1?a.length+'건':esc(a[0].name)),`<p>요청을 보내면 본사 관리자가 확인한 뒤 승인합니다. 승인되면 ‘발주함’으로 기록됩니다.</p>${dup.length?`<p class="notice">이미 요청 중이라 뺀 시약: ${dup.map(r=>esc(r.name)).join(', ')}</p>`:''}<div class="form">${a.map(r=>`<label><span>${esc(r.name)} <span class="dim" style="font-weight:400">요청할 양(L) · 지금 ${esc(r.qty)||'모름'}</span></span><input type="number" name="n_${r.id}" min="0" step="any" inputmode="decimal" value="${reqQty(r)}"></label>`).join('')}${needFld()}${fld('why','요청 사유',a.map(r=>plan(r).need).filter(Boolean)[0]||'','area','w')}<p class="w dim" id="ordEst" role="status"></p></div>`,okBtn('구입 요청 보내기'),f=>{
    {const m=needCheck(f);if(m)return m}const z=a.filter(r=>!(+f['n_'+r.id]>0));if(z.length)return'요청할 양을 0보다 크게 적으세요: '+z.map(r=>r.name).join(', ');
    if(!f.why)return'요청 사유를 적어 주세요. 관리자가 승인할 때 봅니다.';
    Promise.all(a.map(r=>API.reqAdd({item:r.id,name:r.name,maker:r.maker,qty:+f['n_'+r.id],unit:'L',reason:f.why,need:f.d}))).then(async()=>{await reload();toast('구입 요청을 보냈습니다. 관리자 승인을 기다립니다.')}).catch(e=>toast(e.message));
  });
  estUpd();
}
/* 구입 요청 창의 예상 금액: 수량·시약명이 바뀔 때마다 다시 계산한다 */
function estUpd(){
  const f=D.querySelector('form');if(!f)return;
  const o=f.querySelector('#ordEst');
  if(o){let sum=0;f.querySelectorAll('[name^="n_"]').forEach(i=>{const r=get(i.name.slice(2));if(r)sum+=Math.max(0,+i.value||0)*unitPrice(r.name,'L')});
    const left=budgetAmt(S.site)-spentYear(S.site)-pendEst(S.site)-sum;
    o.innerHTML=sum?`예상 금액 <b>${won(sum)}</b> · 승인되면 남은 예산 <b class="${left<0?'bad':''}">${won(left)}</b>${left<0?' (배정액 초과)':''}`:'요청할 양을 적으면 예상 금액을 계산합니다.';return}
  const e=f.querySelector('#rqEst');
  if(e){const nm=String((f.elements.name&&f.elements.name.value)||'').trim(),q=+((f.elements.qty&&f.elements.qty.value)||0);
    if(!nm||!(q>0)){e.textContent='시약명과 수량을 적으면 예상 금액을 계산합니다.';return}
    const up=unitPrice(nm,'L'),sum=q*up,left=budgetAmt(S.site)-spentYear(S.site)-pendEst(S.site)-sum;
    e.innerHTML=`단가 ${won(up)}/L · 예상 금액 <b>${won(sum)}</b> · 승인되면 남은 예산 <b class="${left<0?'bad':''}">${won(left)}</b>${left<0?' (배정액 초과)':''}`;}
}
const unitSel=u=>`<label><span>단위</span><select name="unit">${UNITS.map(x=>`<option ${x===u?'selected':''}>${x}</option>`).join('')}</select></label>`;
function form(r){
  if(!canEdit(r?r.site:S.site)){toast('다른 사업장 자료는 볼 수만 있습니다.');return}
  const x=r||{safe:{},use:'수처리용'},L=k=>lockedMsds(r,k),lockN=r?SAFE.filter(s=>L(s[0])).length+(L('signal')?1:0):0;
  open(r?'정보 고치기: '+esc(r.name):'새 시약 등록: '+esc(siteName(S.site)),`<div id="cmp"><div class="docp" hidden><p><b></b><br><span id="cmpnote" class="dim"></span></p><div class="pvbox" tabindex="0" aria-label="MSDS 원본"></div></div><div class="form">${r?(db.files[r.id]||db.ref[r.id]?`<div class="w"><button type="button" class="btn" data-act="cmp" data-id="${r.id}">MSDS 원본과 나란히 보기</button></div>`:''):readerBox()}${fld('name','시약명 (필수)',x.name)}<label><span>용도</span><select name="use">${['수처리용','실험실용'].map(u=>`<option ${x.use===u?'selected':''}>${u}</option>`).join('')}</select></label>
    ${fld('purpose','쓰는 곳',x.purpose)}${fld('maker','제조업체 (필수)',x.maker)}${fld('place','보관 위치',x.place)}${r?'':`<label><span>남은 양</span><input type="number" name="q" min="0" step="any" inputmode="decimal"></label>`+unitSel('L')+`<label><span>가득 찼을 때 양</span><input type="number" name="full" min="0" step="any" inputmode="decimal"></label>`+`<label><span>하루 사용량 <span class="dim" style="font-weight:400">선택</span></span><input type="number" name="daily" min="0" step="any" inputmode="decimal"></label>`}<label><span>성질</span><select name="kind"><option value="">아직 정하지 않음</option>${Object.keys(KINDS).map(k=>`<option value="${k}" ${x.kind===k?'selected':''}>${KINDS[k]}</option>`).join('')}</select></label><p class="w notice bad" id="mixhint" hidden></p>${fld('made','제조일자',x.made,'date')}${fld('exp','유효기간',x.exp,'date')}
    ${r?'':fld('no','KOSHA MSDS 번호 (고유 식별번호)','')+fld('rev','MSDS 최종 개정일','','date')}
    ${L('signal')?fld('signal','신호어',x.signal,'text','',true):`<label><span>신호어</span><select name="signal">${['','경고','위험'].map(s=>`<option value="${s}" ${(x.signal||'')===s?'selected':''}>${s||'아직 확인하지 않음'}</option>`).join('')}</select></label>`}
    <h3 class="w">안전 정보 <span class="dim" style="font-weight:400">${lockN?'':'MSDS 원본을 보고 옮겨 적으세요'}</span></h3>${SAFE.map(s=>fld('s_'+s[0],s[1]+' <span class="dim" style="font-weight:400">'+s[2]+'</span>',x.safe[s[0]],'area','',L(s[0]))).join('')}
    ${x.recheck?'<label class="w row"><input type="checkbox" name="done" value="1" style="width:20px;height:20px"> 안전 정보가 MSDS 원본과 맞는지 확인했습니다</label>':''}
    ${r?'':'<label class="w okbox" id="okbox" hidden><input type="checkbox" name="same" value="1"> 자동으로 채운 안전 정보를 MSDS 원본과 비교해 확인했습니다 <span class="dim">(나중에 확인해도 됩니다)</span></label>'}</div></div>`,okBtn(r?'저장':'등록'),f=>{
    if(D.querySelector('form').dataset.busy)return'파일을 읽고 있습니다. 잠시 뒤에 다시 누르세요.';
    const auto=!!D.querySelector('textarea[data-auto],textarea[data-edited]')&&!f.same;
    const miss=[!f.name&&'시약명',!f.maker&&'제조업체'].filter(Boolean);if(miss.length)return'빠진 칸: '+miss.join(', ');
    if(f.made&&f.exp&&f.exp<f.made)return'유효기간이 제조일자보다 앞섭니다. 다시 확인하세요.';
    if(f.made>today())return'제조일자가 오늘보다 뒤입니다. 다시 확인하세요.';
    if(!r&&(f.q!==''&&!(+f.q>=0)||f.daily!==''&&!(+f.daily>=0)))return'남은 양과 하루 사용량은 0 이상의 숫자로 적으세요.';
    if(!r&&f.no&&!f.rev)return'KOSHA 번호를 적었다면 MSDS 최종 개정일도 입력하세요.';
    const put=t=>{['name','use','purpose','maker','place','made','exp','signal','kind'].forEach(k=>{if(!(r&&lockedMsds(r,k)))t[k]=f[k]});SAFE.forEach(s=>{if(!(r&&lockedMsds(r,s[0])))t.safe[s[0]]=f['s_'+s[0]]});if(f.done)t.recheck=t.auto=false;if(!expired(t))t.stop=false;t.guess=false};
    if(r)change(r.site,`${f.name}: 정보를 고침`,()=>put(r));
    else{const t={id:'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,8),site:S.site,st:f.no?'new':'old',no:f.no,rev:f.rev,asked:'',placed:'',next:'',recheck:false,diff:null,safe:{},check:{},left:f.q===''?'':+f.q,unit:f.unit,daily:f.daily===''?'':+f.daily,lead:14,spare:7,ordered:'',hist:f.q===''?[]:[{d:today(),q:+f.q}],full:Math.max(+f.full||0,+f.q||0)||''};t.qty=qtyText(t);clear();
      change(S.site,`${f.name}: 새로 등록함`,()=>{put(t);if(auto)t.recheck=t.auto=true;db.items.unshift(t);takeFile(t.id,f)})}
  });
  D.querySelector('form').dataset.id=r?r.id:'';if(r&&r.kind)D.querySelector('[name=kind]').dataset.set='1';mixHint();grow();if(r&&r.recheck&&db.files[r.id]&&!mobile())D.querySelector('[data-act=cmp]').click();
}
const mobile=()=>matchMedia('(max-width:860px)').matches;
/* 메뉴: 컴퓨터에서는 접으면 아이콘만 남는 좁은 줄(#app.closed), 좁은 화면에서는 밀려 나오는 서랍(#app.drawer) */
function sideSync(focus){const c=$('#app').classList,m=mobile(),on=m?c.contains('drawer'):!c.contains('closed'),x=$('#sideClose');
  $('#sideOpen').setAttribute('aria-expanded',on);x.setAttribute('aria-expanded',on);x.setAttribute('aria-label',on?'메뉴 닫기':'메뉴 열기');hideTip();
  if(focus)(m&&!on?$('#sideOpen'):x).focus({preventScroll:true})}
async function setPhoto(f){
  try{const b=await createImageBitmap(f),n=Math.min(b.width,b.height),c=document.createElement('canvas');c.width=c.height=192;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,192,192);
    g.drawImage(b,(b.width-n)/2,(b.height-n)/2,n,n,0,0,192,192);await savePhoto(c.toDataURL('image/jpeg',.88),'프로필 사진을 바꿨습니다.')}
  catch(e){toast('이 파일은 사진으로 쓸 수 없습니다. JPG나 PNG를 골라 주세요.')}
}
const savePhoto=(p,t)=>API.photo(p).then(()=>{if(p)db.photos[S.user.id]=p;else delete db.photos[S.user.id];render();toast(t)},e=>toast(e.message));
function clear(){S.q='';S.filter='all';S.use='전체 용도'}
