/* ===== 구입 요청 화면: 시약명 고르기(콤보박스)와 판매 업체 고르기 =====
   시약명 칸에 글자를 쓰면 바로 걸러지고, ↑↓ Enter Esc로도 고를 수 있다. 시약을 고르면 그 시약의 업체 후보(2~3곳)가 카드로 나온다. */
const CP={
  /* 고를 수 있는 시약: 우리 사업장 시약 먼저, 그다음 MSDS 자료의 시약 */
  all(){
    const own=[...new Set(db.items.filter(r=>r.site===S.site).map(r=>r.name))].map(n=>({n,own:1,c:(chemFor(n)||{}).c||'',s:(chemFor(n)||{}).s||''}));
    const have=new Set(own.map(o=>vKey(o.n)));
    return {own,list:(window.CHEM_DB||[]).filter(c=>!have.has(vKey(c.n)))};
  },
  match(q){
    const {own,list}=CP.all(),k=vKey(q).toLowerCase(),raw=q.trim();
    const rank=c=>{if(!k)return 0;const n=vKey(c.n).toLowerCase();return n.startsWith(k)?0:n.includes(k)?1:(c.c&&c.c.includes(raw))?2:-1};
    const f=a=>a.map(c=>({c,r:rank(c)})).filter(x=>x.r>=0).sort((a,b)=>a.r-b.r||a.c.n.localeCompare(b.c.n,'ko')).map(x=>x.c);
    return {own:f(own),list:f(list)};
  },
  hi(text,q){
    const t=String(text),k=q.trim();if(!k)return esc(t);
    const i=t.toLowerCase().replace(/\s+/g,'').indexOf(vKey(k).toLowerCase());if(i<0)return esc(t);
    /* 공백을 건너뛰며 일치한 글자 범위를 찾는다 */
    let a=-1,b=-1,n=0;const want=vKey(k).length;
    for(let p=0;p<t.length;p++){if(/\s/.test(t[p]))continue;if(n===i)a=p;n++;if(n===i+want){b=p+1;break}}
    return a<0||b<0?esc(t):esc(t.slice(0,a))+'<mark>'+esc(t.slice(a,b))+'</mark>'+esc(t.slice(b));
  },
  sig:s=>s?`<b class="sg ${s==='위험'?'d':'w'}">${esc(s)}</b>`:'',
  inp(el){return el.closest('.cbx')?.querySelector('input')},
  list(inp){return inp.closest('.cbx').querySelector('.cbx-list')},
  open(inp,show=true){
    const ul=CP.list(inp);if(!show){ul.hidden=true;inp.setAttribute('aria-expanded','false');inp.removeAttribute('aria-activedescendant');return}
    const m=CP.match(inp.value),MAX=60;let n=0,html='',i=0;
    const row=(c,own)=>{if(n>=MAX)return'';n++;return `<li role="option" id="${ul.id}-${i++}" data-v="${esc(c.n)}" aria-selected="false"><span class="cn">${CP.hi(c.n,inp.value)}</span><span class="cm">${own?'<em class="own">보유</em>':''}${c.c?'CAS '+esc(c.c):''}${CP.sig(c.s)}</span></li>`};
    const grp=(t,a,own)=>{const r=a.map(c=>row(c,own)).join('');return r?`<li role="presentation" class="cg">${t} <small>${a.length}</small></li>`+r:''};
    html=grp('우리 사업장 시약',m.own,true)+grp('MSDS 자료의 시약',m.list,false);
    const total=m.own.length+m.list.length;
    if(!total)html=`<li role="presentation" class="cn-none">목록에 없는 시약입니다.<br><small>입력한 이름 그대로 요청할 수 있습니다.</small></li>`;
    else if(total>n)html+=`<li role="presentation" class="cn-none"><small>${total-n}개 더 있습니다. 더 입력해서 좁혀 보세요.</small></li>`;
    ul.innerHTML=html;ul.hidden=false;inp.setAttribute('aria-expanded','true');inp.removeAttribute('aria-activedescendant');
    const first=ul.querySelector('[role=option]');if(first&&inp.value.trim()){first.setAttribute('aria-selected','true');inp.setAttribute('aria-activedescendant',first.id)}
  },
  move(inp,d){
    const ul=CP.list(inp);if(ul.hidden){CP.open(inp);return}
    const o=[...ul.querySelectorAll('[role=option]')];if(!o.length)return;
    let i=o.findIndex(x=>x.getAttribute('aria-selected')==='true');o.forEach(x=>x.setAttribute('aria-selected','false'));
    i=i<0?(d>0?0:o.length-1):(i+d+o.length)%o.length;o[i].setAttribute('aria-selected','true');inp.setAttribute('aria-activedescendant',o[i].id);o[i].scrollIntoView({block:'nearest'});
  },
  pick(inp,name){inp.value=name;CP.open(inp,false);CP.after(inp);inp.focus({preventScroll:true})},
  /* 시약명이 바뀌면 안내 문구와 업체 후보를 다시 그린다 */
  after(inp){
    const f=inp.closest('form'),n=inp.value.trim(),h=f.querySelector('#chemhint'),c=chemFor(n),own=db.items.some(r=>r.site===S.site&&r.name===n);
    if(h){h.hidden=!n;h.className='dim chem-hint';
      h.textContent=!n?'':c&&c.c?`${own?'우리 사업장에서 쓰는 시약 · ':''}CAS ${c.c}${c.s?' · 신호어 '+c.s:''}`:own?'우리 사업장에서 쓰는 시약입니다.':c?'MSDS 자료에 있는 시약입니다.':'목록에 없는 시약입니다. 입력한 이름 그대로 요청합니다.'}
    f.querySelector('.cbx-x').hidden=!inp.value;
    CP.vendors(f,n);
  },
  /* 업체 후보를 카드로 보여 준다. 이미 고른 업체가 후보에 있으면 그대로 둔다 */
  vendors(f,n){
    const box=f.querySelector('#vgrid'),vs=vendorsFor(n),key=vs.join('|');
    if(box.dataset.key===key)return;
    const old=f.querySelector('input[name=maker]:checked'),keep=old&&vs.includes(old.value)?old.value:vs[0];
    box.dataset.key=key;
    box.innerHTML=vs.length?vs.map((v,i)=>`<label class="vopt"><input type="radio" name="maker" value="${esc(v)}" ${v===keep?'checked':''}><i class="rd" aria-hidden="true"></i><b>${esc(v)}</b>${i===0?'<em>대표</em>':''}</label>`).join(''):'<p class="dim vempty">시약을 고르면 판매 업체 후보가 나옵니다.</p>';
  },
  /* 구입 요청 창에 들어갈 시약명·업체 칸 */
  html(){
    return `<div class="w combo"><label for="rname"><span>시약명 (필수)</span></label>
      <div class="cbx"><input type="text" id="rname" name="name" role="combobox" aria-expanded="false" aria-controls="rlist" aria-autocomplete="list" autocomplete="off" placeholder="시약명이나 CAS 번호를 입력하거나, 눌러서 고르세요" data-combo>
        <button type="button" class="cbx-x" aria-label="입력 지우기" tabindex="-1" hidden><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        <button type="button" class="cbx-t" aria-label="시약 목록 열기" tabindex="-1"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
        <ul class="cbx-list" id="rlist" role="listbox" aria-label="시약 목록" hidden></ul></div>
      <small class="dim chem-hint" id="chemhint" hidden></small></div>
    <fieldset class="w vpick"><legend>판매 업체 (한 곳을 고르세요)</legend><div id="vgrid" class="vgrid"><p class="dim vempty">시약을 고르면 판매 업체 후보가 나옵니다.</p></div></fieldset>`;
  }
};
/* 입력·키보드·마우스 */
document.addEventListener('input',e=>{const t=e.target;if(!t.matches||!t.matches('[data-combo]'))return;CP.open(t);CP.after(t)});
document.addEventListener('focusin',e=>{const t=e.target;if(t.matches&&t.matches('[data-combo]')&&CP.list(t).hidden&&!t.dataset.shown){CP.open(t)}});
document.addEventListener('keydown',e=>{const t=e.target;if(!t.matches||!t.matches('[data-combo]')||e.isComposing)return;
  const ul=CP.list(t),isOpen=!ul.hidden;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();CP.move(t,e.key==='ArrowDown'?1:-1)}
  else if(e.key==='Enter'){e.preventDefault();const a=ul.querySelector('[aria-selected=true]');if(isOpen&&a)CP.pick(t,a.dataset.v);else CP.open(t,false)}
  else if(e.key==='Escape'&&isOpen){e.preventDefault();e.stopPropagation();CP.open(t,false)}
  else if(e.key==='Tab')CP.open(t,false)});
document.addEventListener('mousedown',e=>{
  const o=e.target.closest&&e.target.closest('.cbx-list [role=option]');
  if(o){e.preventDefault();CP.pick(CP.inp(o),o.dataset.v);return}
  const x=e.target.closest&&e.target.closest('.cbx-x'),tg=e.target.closest&&e.target.closest('.cbx-t');
  if(x){e.preventDefault();const i=CP.inp(x);i.value='';CP.after(i);CP.open(i);i.focus({preventScroll:true});return}
  if(tg){e.preventDefault();const i=CP.inp(tg);if(CP.list(i).hidden){CP.open(i);i.focus({preventScroll:true})}else CP.open(i,false);return}
  document.querySelectorAll('.cbx-list:not([hidden])').forEach(u=>{if(!u.parentNode.contains(e.target))CP.open(CP.inp(u),false)})});
document.addEventListener('mousemove',e=>{const o=e.target.closest&&e.target.closest('.cbx-list [role=option]');if(!o)return;const ul=o.parentNode;if(o.getAttribute('aria-selected')==='true')return;ul.querySelectorAll('[aria-selected=true]').forEach(x=>x.setAttribute('aria-selected','false'));o.setAttribute('aria-selected','true');CP.inp(o).setAttribute('aria-activedescendant',o.id)});
document.addEventListener('focusout',e=>{const t=e.target;if(!t.matches||!t.matches('[data-combo]'))return;setTimeout(()=>{if(t.isConnected&&document.activeElement!==t)CP.open(t,false)},120)});
