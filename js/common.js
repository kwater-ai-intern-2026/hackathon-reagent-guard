/* ===== 3. 공통 ===== */
const $=s=>document.querySelector(s);
const D=$('#dlg');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const siteName=id=>(SITES.find(s=>s.id===id)||{}).name||'';
const S={user:null,site:null,view:'home',start:true,home:'all',filter:'all',use:'전체 용도',q:'',sheet:null};
/* 프로필 사진: 올린 사진이 없으면 기본 그림 */
const avatar=u=>db.photos&&db.photos[u.id]?`<img class="av" src="${db.photos[u.id]}" alt="">`:'<svg class="av" viewBox="0 0 512 512" aria-hidden="true"><circle cx="256" cy="256" r="256" fill="#e6f4fc"/><circle cx="256" cy="176" r="96" fill="#438dcd"/><path d="M78 417C108 350 175 304 250 304h12c75 0 142 46 172 113a240 240 0 0 1-356 0z" fill="#438dcd"/></svg>';
const canEdit=id=>!!S.user&&S.user.role!=='admin'&&S.user.site===id;
const itemsOf=id=>db.items.filter(r=>r.site===id);
const get=id=>db.items.find(r=>r.id===id);
const expired=r=>!!r.exp&&r.exp<today();
const TEST={all:()=>true,no:r=>!r.no,ask:r=>r.st==='ask',made:r=>!r.made,exp:r=>!r.exp||expired(r),mix:r=>nearClash(r).some(c=>c.lv===2),order:r=>plan(r).s==='now'};
const VN={adm_dash:'전체 현황 대시보드',adm_req:'구입 승인',adm_buy:'사업장별 구입 이력',adm_stock:'사업장별 약품 현황',adm_users:'사용자·발령 관리',req:'구입 요청',home:'오늘 할 일',list:'시약 목록',sheet:'1장 요약본',diff:'개정 비교',check:'비치 점검표',log:'변경 기록',account:'계정 확인'};
const FN={all:'전체',no:'제출번호 없음',ask:'새 MSDS 기다림',made:'제조일자 확인 필요',exp:'유효기간 확인 필요',mix:'함께 보관 주의',order:'발주현황'};
const ST={new:'최신 MSDS 있음',old:'옛 MSDS만 있음',ask:'새 MSDS 기다림'};
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,3500)}
/* 모든 수정은 여기를 지난다: 내 사업장이 아니면 막는다 */
function change(site,what,fn){
  if(!canEdit(site)){toast('다른 사업장 자료는 볼 수만 있습니다.');return false}
  const before={items:copy(db.items),log:db.log.slice()};fn();const d=new Date();
  db.log.unshift({site,when:today()+' '+pad(d.getHours())+':'+pad(d.getMinutes()),who:S.user.name,what});
  send(site,what,before);render();toast(what);return true;
}
function todo(r){
  if(nearClash(r).some(c=>c.lv===2))return['move','떨어뜨려 보관하기'];
  if(r.st==='ask')return['place','새 MSDS 적기'];
  if(r.st==='old')return['ask','업체에 요청하기'];
  if(expired(r))return['expire',r.stop?'폐기 기록하기':'기한 지난 시약 처리하기'];
  if(!r.made||!r.exp)return['edit',!r.made?'날짜 확인해 적기':'유효기간 확인해 적기'];
  if(r.recheck)return['edit','안전 정보 다시 확인하기'];
  if(r.diff)return['godiff','개정 내용 확인하기'];
  if(plan(r).s==='now')return['order1','구입 요청하기'];
  return['next',r.next?'다음 확인일 '+r.next:'다음 확인일 정하기'];
}
/* MSDS 상태: 서류 그림과 세 칸 막대로, 어디까지 왔는지 보여 준다 */
const STN={old:1,ask:2,new:3},SHAPE={old:'<path d="M12 10.500v4M12 17.200v.1"/>',ask:'<path d="M12 10.500v3.300l2.200 1.300"/>',new:'<path d="m8.800 13.800 2.300 2.300 4.200-4.700"/>'};
const docIcon=st=>`<svg class="di" viewBox="0 0 24 24" aria-hidden="true"><path class="p" d="M5 2.500h9.500L19 7v14.500H5z"/>${SHAPE[st]}</svg>`;
const stSmall=r=>`<span class="ms ${r.st}">${docIcon(r.st)}<b>${ST[r.st]}</b></span>`;
const waited=r=>r.st==='ask'&&r.asked?Math.max(0,days(r.asked,today())):null;
const stChip=r=>`<span class="ms ${r.st}">${docIcon(r.st)}<span><b>${ST[r.st]}</b><span class="trk" role="img" aria-label="3단계 중 ${STN[r.st]}단계">${[1,2,3].map(i=>`<i class="${i<=STN[r.st]?'f':''}"></i>`).join('')}</span>${waited(r)===null?'':`<small>${waited(r)?'요청한 지 '+waited(r)+'일':'오늘 요청함'}</small>`}</span></span>`+(r.stop?' <span class="chip stop">사용 중지</span>':'');
const mode=id=>canEdit(id)?'<span class="chip new">내 사업장 · 수정 가능</span>':'<span class="chip view">보기 전용</span>';
