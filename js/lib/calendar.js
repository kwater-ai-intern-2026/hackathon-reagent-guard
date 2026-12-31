/* ===== 날짜 달력: input[type=date]에서 브라우저 기본 달력 대신 같은 디자인의 달력을 연다 =====
   칸에 숫자를 바로 치는 것은 그대로 된다. 손가락으로 쓰는 기기에서는 기기의 달력이 더 편해서 바꾸지 않는다. */
const CAL={
  inp:null,box:null,y:0,m:0,
  fine:()=>matchMedia('(hover:hover) and (pointer:fine)').matches,
  iso:(y,m,d)=>`${y}-${pad(m+1)}-${pad(d)}`,
  open(inp,at){
    CAL.close();if(inp.readOnly||inp.disabled)return;
    const d=(inp.value||today()).split('-');CAL.inp=inp;CAL.y=+d[0];CAL.m=d[1]-1;
    const b=CAL.box=document.createElement('div');b.className='cal';b.setAttribute('role','dialog');b.setAttribute('aria-label','날짜 고르기');
    (inp.closest('dialog')||document.body).append(b);CAL.draw();CAL.place();
    if(at)CAL.focus(inp.value||today());
  },
  close(back){const i=CAL.inp;if(CAL.box)CAL.box.remove();CAL.box=CAL.inp=null;if(back&&i)i.focus({preventScroll:true})},
  place(){
    if(!CAL.box)return;if(!CAL.inp.isConnected){CAL.close();return}
    const r=CAL.inp.getBoundingClientRect(),b=CAL.box,h=b.offsetHeight,w=b.offsetWidth;
    b.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+'px';
    b.style.top=Math.max(8,r.bottom+6+h<=innerHeight-8||r.top-6-h<8?Math.min(r.bottom+6,innerHeight-h-8):r.top-6-h)+'px';
  },
  draw(){
    const{y,m,inp}=CAL,n=new Date(y,m+1,0).getDate(),f=new Date(y,m,1).getDay(),lo=inp.min||'0000',hi=inp.max||'9999',no=d=>d<lo||d>hi;
    CAL.box.innerHTML=`<div class="calh"><button type="button" data-mv="-1" aria-label="이전 달">‹</button><b aria-live="polite">${y}년 ${m+1}월</b><button type="button" data-mv="1" aria-label="다음 달">›</button></div>
      <div class="cald">${[...'일월화수목금토'].map(d=>`<span>${d}</span>`).join('')}${Array.from({length:n},(_,i)=>{const d=CAL.iso(y,m,i+1);return `<button type="button" data-d="${d}" ${i?'':`style="grid-column:${f+1}"`} class="${d===today()?'now':''}" aria-pressed="${d===inp.value}" aria-label="${m+1}월 ${i+1}일" ${no(d)?'disabled':''}>${i+1}</button>`}).join('')}</div>
      <div class="calf"><button type="button" data-d="">지우기</button><button type="button" data-d="${today()}" ${no(today())?'disabled':''}>오늘</button></div>`;
  },
  move(n){const t=new Date(CAL.y,CAL.m+n,1);if(t.getFullYear()<1900||t.getFullYear()>2099)return;CAL.y=t.getFullYear();CAL.m=t.getMonth();CAL.draw();CAL.place()},
  focus(d){const[y,m]=d.split('-');if(+y!==CAL.y||m-1!==CAL.m){CAL.y=+y;CAL.m=m-1;CAL.draw();CAL.place()}const b=CAL.box.querySelector(`.cald [data-d="${d}"]:not(:disabled)`);if(b)b.focus({preventScroll:true})},
  pick(d){const i=CAL.inp;i.value=d;['input','change'].forEach(t=>i.dispatchEvent(new Event(t,{bubbles:true})));CAL.close(true)}
};
document.addEventListener('click',e=>{
  const t=e.target;
  if(CAL.box&&CAL.box.contains(t)){e.preventDefault();const b=t.closest('button');if(!b)return;if(b.dataset.mv){CAL.move(+b.dataset.mv);const k=CAL.box.querySelector(`[data-mv="${b.dataset.mv}"]`);k.focus({preventScroll:true})}else CAL.pick(b.dataset.d);return}
  if(t.matches&&t.matches('input[type=date]')&&CAL.fine()){e.preventDefault();if(CAL.inp!==t)CAL.open(t);return}
},true);
document.addEventListener('mousedown',e=>{if(CAL.box&&!CAL.box.contains(e.target)&&e.target!==CAL.inp)CAL.close()},true);
document.addEventListener('keydown',e=>{
  const t=e.target;
  if(CAL.box&&e.key==='Escape'){e.preventDefault();e.stopPropagation();CAL.close(true);return}
  if(CAL.box&&CAL.box.contains(t)&&t.closest('.cald')){const n={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];if(n){e.preventDefault();CAL.focus(addDay(t.dataset.d,n))}return}
  if(!t.matches||!t.matches('input[type=date]')||!CAL.fine())return;
  if(e.key===' '||e.key==='F4'||(e.altKey&&e.key==='ArrowDown')){e.preventDefault();CAL.open(t,true)}
  else if(CAL.box&&e.key==='Tab')CAL.close();
},true);
/* 칸에 숫자를 직접 치면 달력도 따라간다 */
document.addEventListener('input',e=>{if(CAL.inp===e.target&&e.target.value){const[y,m]=e.target.value.split('-');if(+y>=1900){CAL.y=+y;CAL.m=m-1}CAL.draw()}});
addEventListener('resize',()=>CAL.place());
document.addEventListener('scroll',e=>{if(CAL.box&&!CAL.box.contains(e.target))CAL.place()},true);
D.addEventListener('close',()=>CAL.close());
