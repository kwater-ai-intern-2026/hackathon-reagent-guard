/* 시작 화면: 뛰어다니는 물방울을 잡으면 윙크하며 깡충 뛰고, 비가 내린다 */
(function(){
  const lp=document.getElementById('start'),box=document.getElementById('lpRain'),lane=lp&&lp.querySelector('.lp-drops');
  if(!lp||!box||!lane)return;
  const WINK='#lpF3',WORDS=['톡!','톡톡!','잡았다!'];
  let timer=null,built=false;
  const face=d=>d.querySelector('.lp-hop use');
  function build(){
    if(built)return;built=true;const f=document.createDocumentFragment(),R=Math.random;
    for(let i=0;i<64;i++){
      const r=document.createElement('i');
      r.style.left=(R()*112-6).toFixed(1)+'%';
      r.style.setProperty('--d',(.55+R()*.5).toFixed(2)+'s');
      r.style.setProperty('--dl',(-R()*1.4).toFixed(2)+'s');
      r.style.setProperty('--l',(16+R()*24).toFixed(0)+'px');
      r.style.setProperty('--o',(.3+R()*.55).toFixed(2));
      r.style.setProperty('--a',(R()*14-7).toFixed(0)+'px');
      f.appendChild(r);
    }
    box.appendChild(f);
  }
  function rain(){
    build();box.classList.add('on');
    clearTimeout(timer);timer=setTimeout(()=>box.classList.remove('on'),4300);
  }
  function caught(d){
    if(d.classList.contains('hit'))return;
    const u=face(d);
    if(u&&!d.dataset.face)d.dataset.face=u.getAttribute('href')||'';
    if(u&&d.dataset.face)u.setAttribute('href',WINK);
    d.classList.add('hit');
    clearTimeout(d._ht);clearTimeout(d._ft);
    d._ht=setTimeout(()=>d.classList.remove('hit'),620);
    d._ft=setTimeout(()=>{if(u&&d.dataset.face)u.setAttribute('href',d.dataset.face)},1500);
    const pop=document.createElement('span');
    pop.className='lp-pop';pop.textContent=WORDS[Math.floor(Math.random()*WORDS.length)];
    d.appendChild(pop);setTimeout(()=>pop.remove(),950);
    rain();
  }
  lp.addEventListener('pointerdown',e=>{const d=e.target.closest&&e.target.closest('.lp-drop');if(d&&lane.contains(d))caught(d)});
})();
