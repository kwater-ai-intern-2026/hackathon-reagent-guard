/* ===== MSDS 원본 보기, 읽기, 대조 ===== */
let libp=null;
const pdfLib=()=>libp||(libp=Promise.all([window.PDFREAD||new Promise((ok,no)=>{const s=document.createElement('script');s.src=API.pdfjs;s.onload=()=>ok(window.PDFREAD);s.onerror=()=>no(new Error('pdf.js'));document.head.append(s)}),API.cmaps()]).then(([lib,maps])=>{
  class KoMaps{async fetch({name}){if(!maps[name])throw new Error('cmap '+name);return{cMapData:Uint8Array.from(atob(maps[name]),c=>c.charCodeAt(0)),compressionType:1,isCompressed:true}}}
  return{lib:window.PDFREAD||lib,KoMaps}}).catch(e=>{libp=null;throw e}));
/* 원본을 화면에 그리고, 값이 적혀 있던 자리를 표시한다 */
async function docView(box,blob){
  box.innerHTML='<p class="pvmsg" role="status">원본을 여는 중입니다…</p>';
  if(/^image\//.test(blob.type)){const i=new Image();i.alt='MSDS 원본';i.src=URL.createObjectURL(blob);box.replaceChildren(i);return{marks(){},go(){return false},close(){URL.revokeObjectURL(i.src)}}}
  let task;
  try{
    const{lib,KoMaps}=await pdfLib();
    task=lib.getDocument({data:new Uint8Array(await blob.arrayBuffer()),CMapReaderFactory:KoMaps,cMapPacked:true,cMapUrl:'x/',useWorkerFetch:false,isEvalSupported:false,verbosity:0});
    const doc=await task.promise,P=[];box.replaceChildren();
    for(let n=1;n<=doc.numPages;n++){const page=await doc.getPage(n),v=page.getViewport({scale:1}),e=document.createElement('div');e.className='pv';e.style.aspectRatio=v.width+'/'+v.height;e.setAttribute('role','img');e.setAttribute('aria-label',`MSDS 원본 ${n}쪽`);box.append(e);
      /* 확대해서 지금 그림보다 커지면 더 선명하게 다시 그린다 */
      let job=null,q=0;P.push({e,draw:()=>{const w=Math.min(3300,Math.max(1100,Math.round(e.clientWidth*(devicePixelRatio||1))));if(job&&w<=q)return job;q=w;
        return job=(job||Promise.resolve()).then(async()=>{const c=document.createElement('canvas'),z=page.getViewport({scale:w/v.width});c.width=z.width;c.height=z.height;await page.render({canvasContext:c.getContext('2d'),viewport:z}).promise;const old=e.querySelector('canvas');old?old.replaceWith(c):e.prepend(c)}).catch(()=>{})}})}
    const io=new IntersectionObserver(x=>x.forEach(i=>i.isIntersecting&&P.find(p=>p.e===i.target).draw()),{root:box,rootMargin:'500px 0px'});P.forEach(p=>io.observe(p.e));
    await P[0].draw();let M={};
    return{pages:P.length,
      sharp(){const b=box.getBoundingClientRect();P.forEach(p=>{const r=p.e.getBoundingClientRect();if(r.bottom>b.top-500&&r.top<b.bottom+500)p.draw()})},
      marks(src){box.querySelectorAll('.mk').forEach(m=>m.remove());M={};Object.entries(src||{}).forEach(([k,L])=>{M[k]=L.filter(b=>P[b.p-1]).map(b=>{const m=document.createElement('i');m.className='mk';m.style.cssText=`left:${b.x*100-.4}%;top:${b.y*100-.15}%;width:${(b.X-b.x)*100+.8}%;height:${(b.Y-b.y)*100+.3}%`;P[b.p-1].e.append(m);return{m,p:P[b.p-1]}})})},
      go(k){box.querySelectorAll('.mk.on').forEach(m=>m.classList.remove('on'));const L=M[k];if(!L||!L.length)return false;L.forEach(x=>x.m.classList.add('on'));const a=L[0],r=a.m.getBoundingClientRect(),b=box.getBoundingClientRect();
        if(r.top<b.top+20||r.bottom>b.bottom-40)box.scrollTop+=r.top-b.top-b.height*.28;const d=a.p.draw();return{el:a.m,done:d}},
      close(){io.disconnect();task.destroy()}};
  }catch(e){if(task)task.destroy();box.innerHTML='<p class="pvmsg">화면에 원본을 그리지 못했습니다. 파일을 내려받아 확인하세요.</p>';return{marks(){},go(){return false},close(){}}}
}
let view=null,reading=0;
/* 원본 확대·축소: 보고 있던 곳을 가운데에 둔 채 크기만 바꾼다 */
const ZOOM=[.5,.75,1,1.25,1.5,2,2.5,3];
function zoomBy(d){
  const box=D.querySelector('.pvbox.big');if(!box||!view)return;
  const z=+box.dataset.z||1,i=ZOOM.indexOf(z),n=d?ZOOM[Math.max(0,Math.min(ZOOM.length-1,i+d))]:1;if(n===z)return;
  const x=(box.scrollLeft+box.clientWidth/2)/box.scrollWidth,y=(box.scrollTop+box.clientHeight/2)/box.scrollHeight;
  box.dataset.z=n;box.style.setProperty('--z',n);box.scrollLeft=x*box.scrollWidth-box.clientWidth/2;box.scrollTop=y*box.scrollHeight-box.clientHeight/2;
  $('#zmv').textContent=Math.round(n*100)+'%';D.querySelector('.zm [data-v="-1"]').disabled=n===ZOOM[0];D.querySelector('.zm [data-v="1"]').disabled=n===ZOOM[ZOOM.length-1];
  if(view.sharp)view.sharp();
}
let wheelAt=0;
D.addEventListener('wheel',e=>{if(!e.ctrlKey||!e.target.closest('.pvbox.big'))return;e.preventDefault();if(e.timeStamp-wheelAt<90)return;wheelAt=e.timeStamp;zoomBy(e.deltaY<0?1:-1)},{passive:false});
D.addEventListener('keydown',e=>{if(!e.target.matches('.pvbox.big')||e.ctrlKey||e.metaKey)return;const d={'+':1,'=':1,'-':-1,'0':0}[e.key];if(d===undefined)return;e.preventDefault();zoomBy(d)});
/* 요약본에서 넘어왔을 때: 원본에서 그 항목이 적힌 곳을 찾아 보여 준다 */
async function findSrc(r,k,n){
  const s=SAFE.find(x=>x[0]===k),o=await API.parseOf(r.id).catch(()=>({}));if(n!==reading||!view)return;
  const L=o.result&&o.result.src[k]||[];view.marks({[k]:L});const g=view.go(k),p=$('#srcsay');
  p.textContent=g?`노란색으로 표시한 곳이 ‘${s[1]}’ 내용입니다 (${L[0].p}쪽).`:`‘${s[1]}’ 내용의 위치를 자동으로 찾지 못했습니다. 원본의 ${s[2]}을 확인하세요.`;p.hidden=false;
}
D.addEventListener('close',()=>{if(D.open)return;reading++;if(view){view.close();view=null}});

const readerBox=()=>`<section class="w reader" id="reader"><label class="drop"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 5h17l9 9v29H12zM29 5v9h9M25 35V22M19.500 27 25 21.500 30.500 27"/></svg><span><b>MSDS PDF 넣기</b><br><span class="dim">누르거나 파일을 끌어다 놓으면 아래 칸이 채워집니다.</span></span><i class="btn">파일 고르기</i><input class="sr" type="file" name="file" accept="application/pdf,image/*"></label><div id="rd" role="status"></div>
  <details><summary>파일을 읽지 못하면 글자를 붙여 넣기</summary><label><span class="sr">MSDS 글자</span><textarea id="paste" rows="5" placeholder="MSDS의 1번부터 16번까지 글자를 복사해 붙여 넣으세요"></textarea></label><button type="button" class="btn" data-act="paste">붙여 넣은 글 나눠 적기</button></details></section>`;
function say(h,c=''){const e=$('#rd');if(e)e.innerHTML=`<p class="notice ${c}">${h}</p>`}
const FAIL={scan:'글자가 들어 있지 않은 파일입니다(사진이나 스캔). 원본으로 함께 저장되지만 내용은 자동으로 읽을 수 없습니다. 원본을 보며 직접 적어 주세요.',password:'암호가 걸린 PDF라서 읽을 수 없습니다. 암호를 푼 파일을 넣거나 글자를 붙여 넣으세요.',broken:'파일을 읽지 못했습니다. 파일이 손상되지 않았는지 확인하거나 글자를 붙여 넣으세요.',timeout:'파일이 너무 커서 읽는 데 오래 걸립니다. 원본을 보며 직접 적어 주세요.',type:'PDF나 사진만 넣을 수 있습니다. 한글·워드 파일은 PDF로 저장해 넣거나 글자를 붙여 넣으세요.'};
const FACE=[['name','시약명'],['maker','제조업체'],['no','KOSHA 번호'],['rev','최종 개정일'],['signal','신호어'],['hazard','위험성'],['tox','발암성·독성'],['ppe','보호구'],['store','취급·보관'],['avoid','함께 두면 안 되는 물질'],['flash','인화점·폭발 한계'],['eye','눈에 들어감'],['skin','피부에 묻음'],['inhale','들이마심'],['ingest','삼킴'],['fire','불이 났을 때'],['spill','쏟았을 때'],['waste','폐기·환경']];
const STEPS=['문서 넣기','스캔하기','항목 찾기','정보 뽑기','카드로 정리','원본과 대조'];
/* 원본에 내용 없이 '자료없음'만 적힌 칸은 채운 것으로 세지 않는다 */
const isNil=t=>!sq(String(t||'').replace(/(^|\n)[^:\n]{1,14}:/g,'$1').replace(/자료\s*없음|해당\s*없음|[-.()]/g,''));
const nap=t=>new Promise(ok=>setTimeout(ok,t));
const stage=()=>`<section class="scan" id="scan" aria-label="MSDS 읽기"><ol>${STEPS.map(s=>`<li>${s}</li>`).join('')}</ol><div class="flow"><div class="dock"><div class="pvbox" tabindex="0" aria-label="MSDS 원본"></div><i class="beam" aria-hidden="true"></i></div>
  <div class="cards"><dl>${FACE.map(([k,n])=>`<div data-f="${k}"><dt>${n}</dt><dd></dd></div>`).join('')}</dl></div><svg class="wire" aria-hidden="true"></svg></div><div class="scanft"><p role="status" id="scansay">문서를 여는 중입니다</p><button type="button" class="btn" id="tocmp" data-act="tocmp" hidden>원본과 대조하기</button></div></section>`;
/* 올린 파일을 실제로 읽으면서, 어디서 무엇을 옮겼는지 보여 준다 */
async function readFile(f){
  const id=++reading,form=D.querySelector('form'),live=()=>id===reading&&form.isConnected&&D.open,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  wipe(form);if(view){view.close();view=null}const e0=$('#scan');if(e0)e0.remove();cmpOff();
  const img=/^image\//.test(f.type);if(!img&&f.type!=='application/pdf'&&!/\.pdf$/i.test(f.name)){form.elements.file.value='';return say(FAIL.type,'bad')}
  if(f.size>20*1024*1024){form.elements.file.value='';return say('20MB보다 큰 파일은 넣을 수 없습니다.','bad')}
  form.dataset.busy='1';const ready=(m,c)=>{delete form.dataset.busy;say(m,c)};
  if(img){const v=docView(cmpOn(f.name),f);view=await v;if(live())ready(FAIL.scan,'bad');return}
  say('파일을 읽고 있습니다…');form.classList.add('scanning');D.classList.add('wide');$('.db').insertAdjacentHTML('afterbegin',stage());D.scrollTop=0;
  const e=$('#scan'),box=e.querySelector('.pvbox'),step=n=>{e.dataset.n=n;e.querySelectorAll('li').forEach((l,i)=>{l.classList.toggle('on',i<n);i===n-1?l.setAttribute('aria-current','step'):l.removeAttribute('aria-current')})},tell=t=>$('#scansay').textContent=t;
  step(1);const t0=Date.now(),job=API.parse(f).catch(x=>({fail:x.message}));
  const v=await docView(box,f);if(!live()){v.close();return}view=v;view.name=f.name;
  step(2);tell('문서를 훑어보고 있습니다');const o=await job;if(!calm&&!o.error&&!o.fail)await nap(Math.max(0,1700-(Date.now()-t0)));if(!live())return;
  if(o.error||o.fail){e.remove();form.classList.remove('scanning');cmpOn(f.name,box);return ready(o.fail||FAIL[o.error]||FAIL.broken,'bad')}
  const r=o.result,ok=fill(form,r);delete form.dataset.busy;
  if(!ok){e.remove();form.classList.remove('scanning');cmpOn(f.name,box);return}
  view.src=r.src;view.marks(r.src);step(3);$('#tocmp').hidden=false;
  const val=k=>{const x=form.elements[k]||form.elements['s_'+k];return x&&(x.dataset.auto||x.dataset.src)?x.value:''},found=FACE.filter(([k])=>val(k)&&!isNil(val(k))).length;tell('안전 정보가 적힌 곳을 찾았습니다');
  const card=k=>{const c=e.querySelector(`[data-f="${k}"]`),t=val(k);c.querySelector('dd').textContent=t?t.replace(/\n/g,' '):'못 찾음';c.classList.add('got');c.classList.toggle('none',!t);c.classList.toggle('nil',!!t&&isNil(t));if(k==='signal'&&t==='위험')c.classList.add('danger');return c};
  if(calm)FACE.forEach(([k])=>card(k));
  else{await nap(700);if(!live()||!e.isConnected)return;step(4);
    for(const[k,n]of FACE){const g=view.go(k);if(g)await Promise.race([g.done,nap(1200)]);if(!live()||!e.isConnected)return;tell(n+' 옮기는 중');const c=card(k);if(g)wire(e,g.el,c);await nap(g?210:90);if(!live()||!e.isConnected)return}
    await nap(350)}
  if(!live()||!e.isConnected)return;e.querySelector('.wire').replaceChildren();step(5);if(!calm)await nap(600);if(!live()||!e.isConnected)return;
  step(6);tell(`${FACE.length}개 항목 중 ${found}개를 옮겼습니다. 아직 확인 전입니다.`);const b=$('#tocmp');b.classList.add('go');b.focus({preventScroll:true});
}
function wire(e,m,c){const s=e.querySelector('.wire'),o=s.getBoundingClientRect(),a=m.getBoundingClientRect(),d=e.querySelector('.dock').getBoundingClientRect(),b=c.getBoundingClientRect();if(!o.width)return;
  const x=Math.min(a.right,d.right-6)-o.left,y=Math.max(d.top,Math.min(d.bottom,(a.top+a.bottom)/2))-o.top,X=b.left-o.left,Y=(b.top+b.bottom)/2-o.top,p=document.createElementNS('http://www.w3.org/2000/svg','path');
  p.setAttribute('d',`M${x} ${y}C${(x+X)/2} ${y} ${(x+X)/2} ${Y} ${X} ${Y}`);p.setAttribute('pathLength','1');s.append(p);while(s.children.length>3)s.firstChild.remove()}
/* 원본(왼쪽)과 적은 내용(오른쪽)을 나란히 둔다 */
function cmpOn(name,box){const w=$('#cmp'),d=w.querySelector('.docp');D.classList.add('wide');w.classList.add('on');d.hidden=false;d.querySelector('b').textContent=name;const old=d.querySelector('.pvbox');if(box)old.replaceWith(box);return box||old}
function cmpOff(){const w=$('#cmp');if(w&&w.classList.contains('on')){w.classList.remove('on');w.querySelector('.docp').hidden=true}D.querySelector('form').classList.remove('scanning')}
/* 이미 등록한 시약: 저장된 원본을 불러와 나란히 본다 */
async function compare(id){
  const r=get(id),own=db.files[id],ref=db.ref[id],n=++reading,form=D.querySelector('form'),box=cmpOn(own?own.name:'참고 자료: '+db.docs[ref]);if(view){view.close();view=null}
  $('#cmpnote').innerHTML=own?'':'<span class="bad">안전보건공단 참고 자료</span>입니다. 업체가 준 이 제품의 MSDS가 아닙니다.';
  try{const[b,o]=await Promise.all([API.file(id),API.parseOf(id).catch(()=>({}))]),v=await docView(box,b);if(n!==reading||!form.isConnected){v.close();return}view=v;
    if(!o.result)return;view.src=o.result.src;view.marks(o.result.src);
    SAFE.forEach(([k])=>{const e=form.elements['s_'+k],t=o.result.safe[k];if(!e||!(o.result.src[k]||[]).length)return;pageTag(e,k);if(own&&t&&sq(t)!==sq(e.value)&&!lockedMsds(get(id),k)){const u=document.createElement('button');u.type='button';u.className='lnk usesrc';u.dataset.act='usesrc';u.dataset.k=k;u.textContent='원본 내용으로 바꾸기';u._t=t;e.closest('label').after(u);e.closest('label').classList.add('hasuse')}})
  }catch(e){box.innerHTML=`<p class="pvmsg">${esc(e.message)}</p>`}
}
const sq=t=>String(t||'').replace(/[\s·ㆍ•]/g,'');
function pageTag(e,k){const L=view&&view.src&&view.src[k]||(e._src||[]);if(!L.length)return;const s=document.createElement('span');s.className='tag from';s.textContent=`원본 ${L[0].p}쪽`;e.closest('label').querySelector('span').append(s)}
D.addEventListener('focusin',e=>{const n=e.target.name;if(view&&n&&$('#cmp')&&$('#cmp').classList.contains('on'))view.go(n.replace(/^s_/,''))});

/* 앞서 자동으로 채운 칸만 비운다. 사람이 적은 칸은 건드리지 않는다 */
function wipe(form){form.querySelectorAll('[data-auto]').forEach(e=>{e.value='';delete e.dataset.auto});form.querySelectorAll('.tag').forEach(t=>t.remove());const c=$('#okbox');if(c){c.hidden=true;c.querySelector('input').checked=false}}
function fill(form,o){
  wipe(form);
  if(o.sections<3){say('MSDS의 항목 제목(1번~16번)을 찾지 못했습니다. 영문 자료이거나 모양이 다른 자료일 수 있습니다. 직접 적어 주세요.','bad');return false}
  const miss=[],kept=[],nil=[];let n=0;
  const put=(k,label,v,key,safe)=>{const e=form.elements[k];if(!e)return;const tag=(t,c)=>{const s=document.createElement('span');s.className='tag '+c;s.textContent=t;e.closest('label').querySelector('span').append(s)};
    if(e.value.trim()){kept.push(label);return}
    if(!v){miss.push(label);tag('못 찾음','bad');return}
    const L=o.src&&o.src[key]||[];e.value=v;e.dataset.auto='1';if(safe)isNil(v)?nil.push(label):n++;tag(L.length?`원본 ${L[0].p}쪽`:'파일에서 옮김','from');if(e.tagName==='TEXTAREA')e.dataset.grow='1'};
  if(/실험|시약|분석/.test(o.purpose))form.elements.use.value='실험실용';
  [['name','시약명'],['maker','제조업체'],['purpose','쓰는 곳'],['no','KOSHA 번호'],['rev','최종 개정일'],['signal','신호어']].forEach(([k,l])=>put(k,l,o[k],k));
  SAFE.forEach(s=>put('s_'+s[0],s[1],o.safe[s[0]],s[0],true));
  if(n||nil.length)$('#okbox').hidden=false;
  if(form.elements.kind&&!form.elements.kind.value)form.elements.kind.value=guessKind(form.elements.name.value);mixHint();grow();
  say(`<b>안전 정보 ${SAFE.length}칸 중 ${n}칸을 채웠습니다.</b> 원본과 비교해 확인하세요.`+(miss.length?`<br><b class="bad">못 찾은 칸:</b> ${miss.map(esc).join(', ')}`:'')+(nil.length?`<br><b class="bad">원본에 ‘자료없음’이라고만 적힌 칸:</b> ${nil.map(esc).join(', ')}. 위험이 없다는 뜻이 아니니 업체에 확인하세요.`:'')+(kept.length?`<br>이미 적혀 있어 그대로 둔 칸: ${kept.map(esc).join(', ')}`:'')+(o.loose.length?`<br><b class="bad">어느 칸인지 정하지 못한 문장</b> (직접 옮겨 적으세요):<br>${o.loose.map(esc).join('<br>')}`:'')+o.warn.map(w=>`<br><b class="bad">${esc(w)}</b>`).join('')+'<br>제조일자, 유효기간, 남은 양, 보관 위치는 MSDS가 아니라 병의 라벨을 보고 적으세요.');
  return true;
}
const grow=()=>D.querySelectorAll('textarea[name^=s_]').forEach(e=>{if(e.offsetParent){e.style.height='auto';e.style.height=Math.min(Math.max(e.scrollHeight+4,72),340)+'px'}});
