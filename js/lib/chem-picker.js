/* ===== 구입 요청 화면: 시약명 고르기와 판매 업체 고르기 =====
   시약명 칸은 공통 콤보박스(js/lib/combo.js)다. 시약을 고르면 그 시약의 업체 후보(2~3곳)가 카드로 나온다. */
const CP={
  /* 고를 수 있는 시약: 우리 사업장 시약 먼저, 그다음 MSDS 자료의 시약 */
  all(){
    const own=[...new Set(db.items.filter(r=>r.site===S.site).map(r=>r.name))].map(n=>({n,c:(chemFor(n)||{}).c||'',s:(chemFor(n)||{}).s||''}));
    const have=new Set(own.map(o=>vKey(o.n)));
    return {own,list:(window.CHEM_DB||[]).filter(c=>!have.has(vKey(c.n)))};
  },
  match(q){
    const {own,list}=CP.all(),k=CB.strip(q),raw=q.trim();
    const rank=c=>{if(!k)return 0;const n=CB.strip(c.n);return n.startsWith(k)?0:n.includes(k)?1:(c.c&&c.c.includes(raw))?2:-1};
    const f=a=>a.map(c=>({c,r:rank(c)})).filter(x=>x.r>=0).sort((a,b)=>a.r-b.r||a.c.n.localeCompare(b.c.n,'ko')).map(x=>x.c);
    return {own:f(own),list:f(list)};
  },
  sig:s=>s?`<b class="sg ${s==='위험'?'d':'w'}">${esc(s)}</b>`:'',
  /* 시약명이 바뀌면 안내 문구와 업체 후보를 다시 그린다 */
  after(inp){
    const f=inp.closest('form'),n=inp.value.trim(),h=f.querySelector('#chemhint'),c=chemFor(n),own=db.items.some(r=>r.site===S.site&&r.name===n);
    if(h){h.hidden=!n;h.className='dim chem-hint';
      h.textContent=!n?'':c&&c.c?`${own?'우리 사업장에서 쓰는 시약 · ':''}CAS ${c.c}${c.s?' · 신호어 '+c.s:''}`:own?'우리 사업장에서 쓰는 시약입니다.':c?'MSDS 자료에 있는 시약입니다.':'목록에 없는 시약입니다. 입력한 이름 그대로 요청합니다.'}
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
      <div class="cbx"><input type="text" id="rname" name="name" role="combobox" aria-expanded="false" aria-controls="rname-list" aria-autocomplete="list" autocomplete="off" placeholder="시약명이나 CAS 번호를 입력하거나, 눌러서 고르세요" data-cb="chem">
        <button type="button" class="cbx-x" aria-label="입력 지우기" tabindex="-1" hidden><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        <button type="button" class="cbx-t" aria-label="시약 목록 열기" tabindex="-1"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
        <ul class="cbx-list" id="rname-list" role="listbox" aria-label="시약 목록" hidden></ul></div>
      <small class="dim chem-hint" id="chemhint" hidden></small></div>
    <fieldset class="w vpick"><legend>판매 업체 (한 곳을 고르세요)</legend><div id="vgrid" class="vgrid"><p class="dim vempty">시약을 고르면 판매 업체 후보가 나옵니다.</p></div></fieldset>`;
  }
};
/* max: 한 번에 보여 줄 시약 수. 나머지는 글자를 써서 찾는다 */
CB.reg.chem={free:true,max:6,maxH:440,
  groups(q){
    const m=CP.match(q),row=(c,own)=>({v:c.n,l:c.n,m:(own?'<em class="own">보유</em>':'')+(c.c?'CAS '+esc(c.c):'')+CP.sig(c.s)});
    return [{t:'우리 사업장 시약',a:m.own.map(c=>row(c,1))},{t:'MSDS 자료의 시약',a:m.list.map(c=>row(c,0))}];
  },
  none:'목록에 없는 시약입니다.<br><small>입력한 이름 그대로 요청할 수 있습니다.</small>',
  input:inp=>CP.after(inp),
  pick:(v,inp)=>{inp.value=v;CP.after(inp);inp.focus({preventScroll:true})}};
