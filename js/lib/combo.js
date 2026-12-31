/* ===== 콤보박스: 글자를 쓰면 걸러지고, ↑↓ Enter Esc로 고르는 목록 =====
   data-cb="이름" 이 붙은 입력칸이 콤보박스다. 설정은 CB.reg[이름]에 둔다.
     groups(q)  보여 줄 목록 [{t:'묶음 이름', a:[{v:값, l:보이는 글자, m:오른쪽 안내(HTML), on:지금 값이면 true}]}]
     pick(v,입력칸)  하나를 골랐을 때      input(입력칸)  글자를 쓸 때(선택)
     free  목록에 없는 글자도 그대로 쓴다   ro  글자는 못 쓰고 고르기만 한다(항목이 적은 목록)
     none  결과가 없을 때 안내(HTML)        max·minW·maxH  최대 개수(묶음이 여럿이면 골고루 나눔), 목록 최소 너비, 목록 최대 높이
   <select data-cb> 는 자동으로 콤보박스로 바꾸고, 원래 select는 숨긴 채 값만 이어 둔다(폼과 change 처리는 그대로). */
const CB={
  reg:{},n:0,cur:null,
  cfg:i=>CB.reg[i.dataset.cb],
  inp:el=>el.closest('.cbx').querySelector('input[data-cb]'),
  list:i=>i.closest('.cbx').querySelector('.cbx-list'),
  strip:s=>String(s==null?'':s).replace(/\s+/g,'').toLowerCase(),
  /* 쓴 글자와 같은 부분을 강조한다 (공백은 건너뛰며 찾는다) */
  hi(text,q){
    const t=String(text),k=CB.strip(q);if(!k)return esc(t);
    const i=CB.strip(t).indexOf(k);if(i<0)return esc(t);
    let a=-1,b=-1,n=0;
    for(let p=0;p<t.length;p++){if(/\s/.test(t[p]))continue;if(n===i)a=p;n++;if(n===i+k.length){b=p+1;break}}
    return a<0||b<0?esc(t):esc(t.slice(0,a))+'<mark>'+esc(t.slice(a,b))+'</mark>'+esc(t.slice(b));
  },
  /* 고른 글자가 그대로 남아 있으면 걸러내지 않고 전체를 보여 준다 */
  query:i=>(i.dataset.label!==undefined&&i.value===i.dataset.label)?'':i.value,
  /* 목록은 화면 기준 위치에 띄워서 사이드바·창 안에서 잘리거나 아래 내용을 밀지 않게 한다. 아래가 좁으면 위로 연다 */
  place(inp){
    const c=CB.cfg(inp),ul=CB.list(inp);if(!c||ul.hidden)return;
    const r=inp.closest('.cbx').getBoundingClientRect(),w=Math.min(Math.max(r.width,c.minW||0),innerWidth-16),mh=c.maxH||360;
    const below=innerHeight-r.bottom-14,above=r.top-14,up=below<Math.min(mh,230)&&above>below;
    ul.style.width=w+'px';ul.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+'px';
    if(up){ul.style.top='auto';ul.style.bottom=(innerHeight-r.top+6)+'px';ul.style.maxHeight=Math.max(140,Math.min(mh,above))+'px'}
    else{ul.style.bottom='auto';ul.style.top=(r.bottom+6)+'px';ul.style.maxHeight=Math.max(140,Math.min(mh,below))+'px'}
  },
  active(inp,li,scroll=true){
    const ul=CB.list(inp);ul.querySelectorAll('[aria-selected=true]').forEach(x=>x.setAttribute('aria-selected','false'));
    if(!li){inp.removeAttribute('aria-activedescendant');return}
    li.setAttribute('aria-selected','true');inp.setAttribute('aria-activedescendant',li.id);if(scroll)li.scrollIntoView({block:'nearest'});
  },
  open(inp){
    const c=CB.cfg(inp);if(!c)return;
    /* 목록은 한 번에 하나만 열어 둔다 */
    document.querySelectorAll('.cbx-list:not([hidden])').forEach(u=>{const i=CB.inp(u);if(i&&i!==inp)CB.close(i)});
    const ul=CB.list(inp),q=c.ro?'':CB.query(inp),MAX=c.max||60,gs=c.groups(q);
    let n=0,i=0,total=0,cur=null,html='';
    gs.forEach(g=>total+=g.a.length);
    /* 앞 묶음이 자리를 다 차지하지 않게, 묶음마다 한 칸씩 돌아가며 나눈다 */
    const cap=gs.map(()=>0);
    for(let left=Math.min(MAX,total);left>0;)gs.forEach((g,k)=>{if(left>0&&cap[k]<g.a.length){cap[k]++;left--}});
    gs.forEach((g,k)=>{
      const rows=g.a.slice(0,cap[k]).map(o=>{n++;const id=`${ul.id}-${i++}`;if(o.on)cur=id;
        return `<li role="option" id="${id}" data-v="${esc(o.v)}" aria-selected="false"><span class="cn">${CB.hi(o.l,q)}</span><span class="cm">${o.m||''}</span></li>`}).join('');
      if(rows)html+=(g.t?`<li role="presentation" class="cg">${esc(g.t)} <small>${g.a.length}</small></li>`:'')+rows;
    });
    if(!total)html=`<li role="presentation" class="cn-none">${c.none||'찾는 항목이 없습니다.'}</li>`;
    else if(total>n)html+=`<li role="presentation" class="cn-none"><small>${total-n}개 더 있습니다. 더 입력해서 좁혀 보세요.</small></li>`;
    ul.innerHTML=html;ul.hidden=false;inp.setAttribute('aria-expanded','true');CB.cur=inp;CB.place(inp);
    /* 쓴 글자가 있으면 첫 항목, 없으면 지금 값이 있는 항목을 고른 상태로 둔다 */
    const first=q.trim()?ul.querySelector('[role=option]'):null,cu=cur&&document.getElementById(cur);
    CB.active(inp,first||cu||null);
  },
  close(inp,revert=true){
    const ul=CB.list(inp);ul.hidden=true;inp.setAttribute('aria-expanded','false');inp.removeAttribute('aria-activedescendant');
    if(CB.cur===inp)CB.cur=null;
    if(revert&&inp.dataset.label!==undefined)inp.value=inp.dataset.label;   /* 고르지 않고 닫으면 원래 글자로 */
    const x=inp.closest('.cbx').querySelector('.cbx-x');if(x)x.hidden=!inp.value;
  },
  toggle(inp){CB.list(inp).hidden?CB.open(inp):CB.close(inp)},
  pick(inp,v){const c=CB.cfg(inp);CB.close(inp,false);c.pick(v,inp)},
  move(inp,d){
    const ul=CB.list(inp);if(ul.hidden){CB.open(inp);return}
    const o=[...ul.querySelectorAll('[role=option]')];if(!o.length)return;
    let i=o.findIndex(x=>x.getAttribute('aria-selected')==='true');
    i=i<0?(d>0?0:o.length-1):(i+d+o.length)%o.length;CB.active(inp,o[i]);
  },
  /* <select data-cb> 를 콤보박스로 바꾼다. 항목이 7개 이하면 글자 입력 없이 고르기만 한다 */
  enhance(sel){
    if(sel.dataset.cbDone)return;sel.dataset.cbDone='1';
    const id='cb'+(++CB.n),toO=o=>({v:o.value,l:o.textContent.trim()});
    const G=sel.querySelector('optgroup')
      ?[...sel.children].map(ch=>ch.tagName==='OPTGROUP'?{t:ch.label,a:[...ch.children].map(toO)}:{t:'',a:[toO(ch)]})
      :[{t:'',a:[...sel.options].map(toO)}];
    const ro=sel.options.length<=7,lab=()=>sel.selectedOptions[0]?sel.selectedOptions[0].textContent.trim():'';
    const w=document.createElement('div');w.className='cbx cbs'+(ro?' ro':'');
    w.innerHTML=`<input type="text" id="${id}" role="combobox" aria-expanded="false" aria-controls="${id}-list" aria-autocomplete="${ro?'none':'list'}" autocomplete="off" data-cb="${id}" ${ro?'readonly':''}>
      <button type="button" class="cbx-t" aria-label="목록 열기" tabindex="-1"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
      <ul class="cbx-list" id="${id}-list" role="listbox" hidden></ul>`;
    const inp=w.querySelector('input');inp.value=lab();inp.dataset.label=inp.value;
    const span=sel.closest('label')&&sel.closest('label').querySelector('span');
    if(span){span.id=span.id||id+'-l';inp.setAttribute('aria-labelledby',span.id)}
    else if(sel.id){const l=document.querySelector(`label[for="${sel.id}"]`);if(l){l.htmlFor=id;inp.setAttribute('aria-labelledby',(l.id=l.id||id+'-l'))}}
    CB.reg[id]={ro,minW:ro?0:260,max:300,
      groups:q=>{const k=CB.strip(q);return G.map(g=>({t:g.t,a:g.a.filter(o=>!k||CB.strip(o.l).includes(k)||CB.strip(g.t).includes(k)).map(o=>({...o,on:o.v===sel.value}))}))},
      pick:(v,i)=>{sel.value=v;sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}))}};
    /* 코드에서 select 값을 바꿔도(파일에서 자동으로 채울 때 등) 보이는 글자가 따라 바뀌게 한다 */
    const V=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value');
    Object.defineProperty(sel,'value',{configurable:true,get(){return V.get.call(sel)},set(v){V.set.call(sel,v);inp.value=lab();inp.dataset.label=inp.value}});
    const had=document.activeElement===sel;
    sel.before(w);sel.hidden=true;sel.tabIndex=-1;sel.setAttribute('aria-hidden','true');
    /* 다시 그린 직후에도 쓰던 칸에서 계속 입력할 수 있게, select에 주던 포커스를 새 칸으로 보낸다 */
    sel.focus=o=>{inp.dataset.noopen='1';inp.focus(o)};
    if(had)sel.focus({preventScroll:true});
  },
  enhanceAll(root=document){root.querySelectorAll('select[data-cb]:not([data-cb-done])').forEach(CB.enhance)}
};
/* 입력·키보드·마우스 */
document.addEventListener('input',e=>{const t=e.target;if(!t.dataset||!t.dataset.cb||t.readOnly)return;
  CB.open(t);const c=CB.cfg(t);if(c.input)c.input(t);const x=t.closest('.cbx').querySelector('.cbx-x');if(x)x.hidden=!t.value});
document.addEventListener('focusin',e=>{const t=e.target;if(!t.dataset||!t.dataset.cb)return;
  if(t.dataset.noopen){delete t.dataset.noopen;return}
  if(t.readOnly)return;
  if(t.dataset.label!==undefined&&t.value===t.dataset.label&&t.value)t.select();   /* 고른 글자 위에 바로 써서 바꿀 수 있게 */
  CB.open(t)});
document.addEventListener('keydown',e=>{const t=e.target;if(!t.dataset||!t.dataset.cb||e.isComposing)return;
  const ul=CB.list(t),isOpen=!ul.hidden,k=e.key;
  if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault();CB.move(t,k==='ArrowDown'?1:-1)}
  else if(k==='Enter'||(k===' '&&t.readOnly)){e.preventDefault();const a=ul.querySelector('[aria-selected=true]');if(isOpen&&a)CB.pick(t,a.dataset.v);else if(isOpen)CB.close(t);else if(t.readOnly)CB.open(t)}
  else if(k==='Escape'&&isOpen){e.preventDefault();e.stopPropagation();CB.close(t)}
  else if(k==='Tab'&&isOpen)CB.close(t)});
document.addEventListener('mousedown',e=>{const g=e.target;if(!g.closest)return;
  const o=g.closest('.cbx-list [role=option]');
  if(o){e.preventDefault();CB.pick(CB.inp(o),o.dataset.v);return}
  if(g.closest('.cbx-list')){e.preventDefault();return}
  const x=g.closest('.cbx-x'),tg=g.closest('.cbx-t'),ro=g.matches('input[data-cb][readonly]')?g:null;
  if(x){e.preventDefault();const i=CB.inp(x),c=CB.cfg(i);i.value='';if(c.input)c.input(i);x.hidden=true;i.focus({preventScroll:true});CB.open(i);return}
  if(tg){e.preventDefault();const i=CB.inp(tg);if(document.activeElement!==i){i.dataset.noopen='1';i.focus({preventScroll:true})}CB.toggle(i);return}
  if(ro){CB.toggle(ro);return}
  if(CB.cur&&!CB.cur.closest('.cbx').contains(g))CB.close(CB.cur)});
document.addEventListener('mousemove',e=>{const o=e.target.closest&&e.target.closest('.cbx-list [role=option]');
  if(o&&o.getAttribute('aria-selected')!=='true')CB.active(CB.inp(o),o,false)});
document.addEventListener('focusout',e=>{const t=e.target;if(!t.dataset||!t.dataset.cb)return;
  setTimeout(()=>{if(t.isConnected&&document.activeElement!==t&&!CB.list(t).hidden)CB.close(t)},120)});
/* 화면이 움직이거나 메뉴 폭이 바뀌면 목록 위치를 다시 잡는다 */
const cbPlace=()=>{if(CB.cur&&CB.cur.isConnected)CB.place(CB.cur);else CB.cur=null};
addEventListener('resize',cbPlace);
document.addEventListener('scroll',e=>{if(CB.cur&&CB.cur.isConnected&&!CB.list(CB.cur).contains(e.target))CB.place(CB.cur)},true);
document.addEventListener('transitionend',cbPlace,true);
/* 화면이 다시 그려져도 select가 자동으로 콤보박스가 되게 한다 */
let cbQueued=false;
new MutationObserver(()=>{if(cbQueued)return;cbQueued=true;queueMicrotask(()=>{cbQueued=false;CB.enhanceAll()})}).observe(document.body,{childList:true,subtree:true});
CB.enhanceAll();
