/* 시작 화면 미니 게임: 떨어지는 빗방울을 피해요. 스페이스바(또는 방울 누르기)로 점프, 맞으면 몸집이 점점 커진다 */
(function(){
  const lp=document.getElementById('start'),layer=document.getElementById('lpGame'),player=document.getElementById('lpPlayer'),
        body=player&&player.querySelector('.lp-pbody'),face=document.getElementById('lpPFace'),
        scoreEl=document.getElementById('lpScore'),bestEl=document.getElementById('lpBest'),sizeEl=document.getElementById('lpSize'),
        shower=document.getElementById('lpRain');
  if(!lp||!layer||!player||!body||!face)return;
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const KEY='reagent-guard-rain-best',JUMP_MS=640,ROUND_MS=880,GROW=.1,SIZE_MAX=2,JUMP_H=96;
  let best=0;try{best=+localStorage.getItem(KEY)||0}catch(e){}
  let score=0,size=1,jumpT=-1,inv=0,spawnIn=450,last=0,raf=0,wetT=0;
  const drops=[];
  const setFace=h=>face.setAttribute('href',h);
  const sizeTxt=()=>'×'+(Math.round(size*10)/10).toFixed(1);
  const setSize=v=>{size=Math.min(SIZE_MAX,Math.round(v*100)/100);player.style.setProperty('--sz',size.toFixed(2));if(sizeEl)sizeEl.textContent=sizeTxt()};
  const hud=()=>{if(scoreEl)scoreEl.textContent=score;if(bestEl)bestEl.textContent=best;if(sizeEl)sizeEl.textContent=sizeTxt()};
  hud();setSize(1);
  function pop(txt){const p=document.createElement('span');p.className='lp-pop';p.textContent=txt;player.appendChild(p);setTimeout(()=>p.remove(),950)}
  function jump(){if(jumpT<0)jumpT=0}
  function spawn(){
    const e=document.createElement('span');e.className='rn';e.innerHTML='<svg viewBox="0 0 20 28"><use href="#lpR"/></svg>';
    const k=.78+Math.random()*.42,W=layer.clientWidth,cx=W/2,near=Math.random()<.62,
      reach=Math.max(26,body.getBoundingClientRect().width*.36),
      x=near?cx+(Math.random()*2-1)*reach:W*(.06+Math.random()*.88),
      d={el:e,x,y:-34,k,speed:(.46+Math.random()*.14+Math.min(score*.006,.34))*layer.clientHeight};
    e.style.transform='translate3d('+x.toFixed(1)+'px,'+d.y+'px,0) scale('+k.toFixed(2)+')';
    layer.appendChild(e);drops.push(d);
  }
  function out(d){d.el.classList.add('spl');const el=d.el;setTimeout(()=>el.remove(),340)}
  function step(now){
    raf=0;
    if(lp.hidden||document.hidden)return;
    const dt=Math.min(now-(last||now),50);last=now;
    const lr=layer.getBoundingClientRect(),groundY=player.getBoundingClientRect().bottom-lr.top,JH=JUMP_H*size;
    if(jumpT>=0){
      jumpT+=dt;
      if(jumpT>=JUMP_MS){jumpT=-1;player.style.setProperty('--py','0px');player.style.setProperty('--sh','1')}
      else{const u=jumpT/JUMP_MS,py=4*JH*u*(1-u);player.style.setProperty('--py',py.toFixed(1)+'px');player.style.setProperty('--sh',(1-py/JH*.45).toFixed(2))}
    }
    if(inv>0)inv-=dt;
    const pr=body.getBoundingClientRect(),box={l:pr.left+pr.width*.24,r:pr.right-pr.width*.24,t:pr.top+pr.height*.16,b:pr.bottom-pr.height*.05};
    const boost=shower&&shower.classList.contains('on')?.55:1;
    spawnIn-=dt;
    if(spawnIn<=0){spawn();spawnIn=Math.max(330,800-score*11)*(.72+Math.random()*.55)*boost}
    for(let i=drops.length-1;i>=0;i--){
      const d=drops[i];d.y+=d.speed*dt/1000;
      d.el.style.transform='translate3d('+d.x.toFixed(1)+'px,'+d.y.toFixed(1)+'px,0) scale('+d.k.toFixed(2)+')';
      const r=d.k*11,sx=lr.left+d.x,sy=lr.top+d.y;
      if(inv<=0&&sx+r>box.l&&sx-r<box.r&&sy+r>box.t&&sy-r<box.b){
        /* 빗방울을 맞으면 몸집이 커진다 */
        out(d);drops.splice(i,1);inv=ROUND_MS;score=0;
        setSize(size+GROW);hud();
        setFace('#lpF4');player.classList.remove('wet');void player.offsetWidth;player.classList.add('wet');
        clearTimeout(wetT);wetT=setTimeout(()=>{setFace('#lpF2');player.classList.remove('wet')},ROUND_MS);
        pop(size>=SIZE_MAX?'앗, 젖었다! 이제 꽉 찼어요':'앗, 젖었다! 몸집 ↑');
        continue;
      }
      if(d.y>=groundY){
        out(d);drops.splice(i,1);
        score++;if(score>best){best=score;try{localStorage.setItem(KEY,best)}catch(e){}hud()}else if(scoreEl)scoreEl.textContent=score;
      }
    }
    raf=requestAnimationFrame(step);
  }
  const run=()=>{if(raf||lp.hidden||document.hidden)return;last=0;raf=requestAnimationFrame(step)};
  const stop=()=>{if(raf){cancelAnimationFrame(raf);raf=0}};
  document.addEventListener('keydown',e=>{if(e.code!=='Space'&&e.key!==' ')return;if(lp.hidden)return;const t=e.target;if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))return;e.preventDefault();if(!e.repeat)jump()});
  player.addEventListener('pointerdown',e=>{e.preventDefault();jump()});
  new MutationObserver(()=>{lp.hidden?stop():run()}).observe(lp,{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('visibilitychange',()=>{document.hidden?stop():run()});
  if(!lp.hidden)run();
})();
