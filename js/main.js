/* ===== 6. 누르기와 입력 ===== */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&ACT[b.dataset.act]){if(!b.closest('aside')){b.classList.add('hit');setTimeout(()=>b.classList.remove('hit'),350)}const side=b.closest('aside')&&b.dataset.act!=='side';if(b.closest('.menu')||side)$('#app').classList.remove('drawer');ACT[b.dataset.act](b);if(b.closest('.menu')||side)sideSync()}});
document.addEventListener('input',e=>{if(D.open&&e.target.name){const f=D.querySelector('form'),n=e.target.name;if(n.startsWith('n_')&&f._items)$('#msg').value=orderText();if((n==='used'||n==='uu')&&f.elements.used){const r=get(D.querySelector('[data-act=stock]').dataset.id),q=spent(r,+f.elements.used.value||0,f.elements.uu.value),a=$('#aft');a.textContent=q<0?'남은 양보다 많음':num(q)+' '+r.unit;a.className=q<0?'bad':'';$('#bkv').innerHTML=beaker({...r,left:Math.max(q,0),hist:[...r.hist,{d:today(),q:Math.max(q,0)}]},72)}if(n==='place'&&f.elements.to)f.querySelector('[name=to][value=""]').checked=true;
    if(['q','full'].includes(n)&&$('#bkv')){const q=f.elements.q.value,u=+f.elements.full.value;$('#bkv').innerHTML=beaker({left:q,full:Math.max(u,+q),hist:q===''?[]:[{d:today(),q:+q}],unit:'',lead:0,spare:0},72)}}
  if(D.open&&['name','place','kind','s_avoid'].includes(e.target.name)){const k=D.querySelector('[name=kind]');if(e.target.name==='name'&&k&&!k.dataset.set)k.value=guessKind(e.target.value);if(e.target.name==='kind')k.dataset.set='1';mixHint()}if(e.target.id==='q'){S.q=e.target.value;S.filter='all';if(S.use!=='전체 용도'){S.use='전체 용도';document.querySelectorAll('.seg button').forEach((b,i)=>b.setAttribute('aria-pressed',i===0))}drawList()}if(e.target.id==='sq')find();if(e.target.dataset.auto){delete e.target.dataset.auto;const g=e.target.closest('label').querySelector('.tag');if(g){g.textContent='고쳐 적음';g.className='tag from'}e.target.dataset.edited='1'}});
document.addEventListener('change',e=>{const t=e.target;if(t.name==='file'&&t.closest('.reader')&&t.files[0]){readFile(t.files[0]);return}if(t.id==='photo'&&t.files[0]){setPhoto(t.files[0]);return}if(t.id==='ss'){S.sheet=t.value;render()}
  if(t.dataset.chk){const r=get(t.dataset.id),c=CHECKS.find(x=>x[0]===t.dataset.chk),on=t.checked;change(r.site,`${r.name}: 점검표 ‘${c[1]}’ ${on?'확인함':'확인 취소'}`,()=>{r.check[c[0]]=on});const n=document.querySelector(`[data-chk="${c[0]}"][data-id="${r.id}"]`);if(n)n.focus({preventScroll:true})}});
/* 사이드바 사업장 검색: 콤보박스. 목록은 화면 위에 띄워서 아래 메뉴를 밀지 않는다 */
CB.reg.site={max:300,maxH:440,
  groups(q){
    const k=CB.strip(q),hit=s=>!k||CB.strip(s.name).includes(k)||CB.strip(s.region).includes(k),mine=S.user&&SITES.find(s=>s.id===S.user.site);
    const o=s=>({v:s.id,l:s.name,on:s.id===S.site,m:s.id===S.site?'<em class="own">보는 중</em>':''});
    const g=[];if(!k&&mine)g.push({t:'내 사업장',a:[o(mine)]});
    regions().forEach(r=>{const a=SITES.filter(s=>s.region===r&&hit(s)&&!(!k&&mine&&s.id===mine.id));if(a.length)g.push({t:r,a:a.map(o)})});
    return g},
  none:'찾는 사업장이 없습니다.<br><small>이름을 다시 확인하세요.</small>',
  pick(v,inp){inp.value='';inp.dataset.label='';ACT.site({dataset:{id:v}});if(mobile()){$('#app').classList.remove('drawer');sideSync()}inp.blur()}};
$('#sq').dataset.label='';
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('#app').classList.contains('drawer'))ACT.side()}});
/* 파일을 끌어다 놓기 */
['dragover','dragleave','drop'].forEach(t=>D.addEventListener(t,e=>{const z=$('#reader');if(!z)return;e.preventDefault();z.classList.toggle('over',t==='dragover');if(t==='drop'&&e.dataTransfer.files[0]){const i=z.querySelector('input[type=file]');i.files=e.dataTransfer.files;i.dispatchEvent(new Event('change',{bubbles:true}))}}));
/* ===== 7. 시작 ===== */
/* 발표·시연 바로가기: index.html?as=staff&v=list (또는 #as=staff&v=diff), as 에는 사번도 된다
   이 탭만 그 계정으로 연다(sessionStorage rg-as, js/api.js가 읽는다). 다른 탭의 로그인은 그대로 둔다 */
try{const _q=new URLSearchParams(location.search||'');if(!_q.get('as')&&(location.hash||'').indexOf('as=')>=0)new URLSearchParams(location.hash.replace(/^#/,'')).forEach((v,k)=>_q.set(k,v));const _as=_q.get('as'),_v=_q.get('v');if(_as){const _id=({'staff':'40054156','김하은':'40054156',user:'40054156',admin:'40054178','박이완':'40054178'})[_as]||_as,_ad=_id==='40054178';sessionStorage.setItem('rg-as',_id);if(_v)sessionStorage.setItem('rg-view',JSON.stringify({v:_v,s:_ad?'hq':'gg17'}));else sessionStorage.removeItem('rg-view')}}catch(e){}
async function enter(user,restore){setState(await API.state());S.user=user;S.site=user.site||'g';S.start=false;S.view=user.role==='admin'?'adm_dash':'home';S.home='all';
  if(restore)try{const o=JSON.parse(sessionStorage.getItem('rg-view')||'null');if(o&&VIEW[o.v]&&SITES.some(s=>s.id===o.s)&&(user.role==='admin'?o.v!=='req':!o.v.startsWith('adm_'))){S.view=o.v;S.site=o.s}}catch(e){}
  clear();$('#login').innerHTML='';render();scrollTo(0,0);}
function signedOut(own){S.user=null;S.start=false;$('#sq').value='';if(D.open)D.close();render();scrollTo(0,0);if(!own)toast('로그인 시간이 끝났습니다. 다시 로그인하세요.')}
try{if(localStorage.getItem(KEY+'-side')==='0')$('#app').classList.add('closed')}catch(e){}sideSync();
API.session().then(async o=>{db.mode=o.mode;if(o.user)await enter(o.user,true);else render()}).catch(e=>{render();toast(e.message)});
/* 접힌 메뉴(아이콘만 남은 줄)에서 단추 이름을 바로 보여 준다. 마우스를 올리거나 키보드로 옮길 때 */
const TIPS='aside .menu button,aside .me,#sideClose,aside .sidefind-btn';
function tipText(el){if(el.classList.contains('me')){const d=el.querySelector('div');return d?[...d.children].map(x=>x.textContent).join(' · '):''}
  const l=el.querySelector('.lb');return (l?l.textContent:el.getAttribute('aria-label')||'').trim()}
function showTip(el){const t=$('#tip');if(!t||mobile())return;const rail=$('#app').classList.contains('closed');const tab=el.id==='sideClose';if(!rail&&!tab)return;
  const s=tipText(el);if(!s)return;t.textContent=s;t.hidden=false;const r=el.getBoundingClientRect(),w=t.offsetWidth,h=t.offsetHeight;
  if(rail||tab){t.style.left=(r.right+10)+'px';t.style.top=Math.max(8,r.top+r.height/2-h/2)+'px'}
  else{t.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';t.style.top=(r.bottom+8)+'px'}}
function hideTip(){const t=$('#tip');if(t)t.hidden=true}
document.addEventListener('mouseover',e=>{const el=e.target.closest&&e.target.closest(TIPS);if(el)showTip(el);else hideTip()});
document.addEventListener('focusin',e=>{const el=e.target.closest&&e.target.closest(TIPS);if(el&&el.matches(':focus-visible'))showTip(el);else hideTip()});
document.addEventListener('focusout',hideTip);document.addEventListener('mouseleave',hideTip);
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest(TIPS))hideTip()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideTip()});
