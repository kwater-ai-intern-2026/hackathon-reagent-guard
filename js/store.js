/* ===== 1. 자료와 저장: 모든 자료는 서버에 있고, 화면은 그 사본을 보여 준다 ===== */
const KEY='reagent-guard';
const NOTE='[원본 확인 필요]';
const CHECKS=[['original','MSDS 원본 두기','시약을 쓰는 곳에서 바로 꺼내 볼 수 있다'],['label','경고표지 붙이기','용기마다 경고표지가 있고 글자가 잘 보인다'],['sheet','1장 요약본 붙이기','최신 요약본이 시약 가까이에 붙어 있다'],['train','작업자 교육하기','쓰는 사람이 위험성과 응급조치를 배웠다'],['review','개정 확인하기','MSDS가 새로 바뀌었는지 확인했다']];
const SAFE=[['hazard','위험성','MSDS 2번'],['tox','발암성·독성·부식성','MSDS 2·11번'],['ppe','보호구','MSDS 8번'],['store','취급·보관','MSDS 7번'],['avoid','함께 두면 안 되는 물질','MSDS 10번'],['flash','인화점·폭발 한계','MSDS 9번'],['eye','눈에 들어감','MSDS 4번'],['skin','피부에 묻음','MSDS 4번'],['inhale','들이마심','MSDS 4번'],['ingest','삼킴','MSDS 4번'],['fire','불이 났을 때','MSDS 5번'],['spill','새거나 쏟았을 때','MSDS 6번'],['waste','폐기·환경','MSDS 12·13번']];
/* MSDS 공식 자료(신호어, 안전 정보 13칸)는 이미 적힌 값을 고칠 수 없다. 고칠 수 있는 때는 둘뿐이다:
   ① 비어 있는 칸을 채울 때  ② 새 MSDS를 받았거나 파일에서 자동으로 옮겨 적어 '안전 정보 확인'이 끝나지 않은 동안 (확인을 마치면 다시 잠긴다) */
const msdsVal=(r,k)=>String(k==='signal'?r.signal:(r.safe||{})[k]||'').trim();
const lockedMsds=(r,k)=>!!r&&!r.recheck&&!r.auto&&msdsVal(r,k)!=='';
const MSDS_LOCK_MSG='이 항목은 새 MSDS를 받아 갱신합니다.';
const SOS=['eye','skin','inhale','ingest','fire','spill'];
let SITES=[];
const regions=()=>[...new Set(SITES.map(s=>s.region))];
const sitesOfRegion=r=>SITES.filter(s=>s.region===r);
const db={users:[],requests:[],purchases:[],budgets:[],items:[],log:[],photos:{},files:{},ref:{},docs:{},rev:0,mode:'demo'};
const copy=x=>JSON.parse(JSON.stringify(x));
/* 열려 있는 창이 같은 시약을 계속 가리키도록, 이미 있는 시약은 새로 만들지 않고 내용만 바꾼다 */
function setItems(list){const old=new Map(db.items.map(r=>[r.id,r]));db.items=list.map(n=>{const r=old.get(n.id);if(!r)return n;Object.keys(r).forEach(k=>delete r[k]);return Object.assign(r,n)})}
function setState(s){SITES=s.sites;setItems(s.items);if(S.user&&S.user.role!=='admin'){const m=(s.users||[]).find(x=>x.id===S.user.id);if(m&&m.site!==S.user.site){if(S.site===S.user.site)S.site=m.site;S.user.site=m.site}}['users','requests','purchases','budgets','log','photos','files','ref','docs','rev','mode'].forEach(k=>db[k]=k==='budgets'?(s[k]||[]):s[k])}
async function reload(){setState(await API.state());render()}

let queue=Promise.resolve(),waiting=0,pend=[];
const takeFile=(id,f)=>{if(f.file&&f.file.size)pend.push([id,f.file])};
/* 바꾼 시약만 골라 서버에 보낸다. 저장하지 못하면 화면을 되돌리고, 적던 창을 다시 연다 */
function send(site,what,before){
  const was=new Map(before.items.map(r=>[r.id,JSON.stringify(r)])),put=copy(db.items.filter(r=>was.get(r.id)!==JSON.stringify(r))),now=new Set(db.items.map(r=>r.id)),del=before.items.filter(r=>!now.has(r.id)).map(r=>r.id),up=pend,form=D.open?D.querySelector('form'):null;
  pend=[];waiting++;
  queue=queue.then(async()=>{
    try{
      put.forEach(p=>{const r=get(p.id);p.v=r&&r.v});
      const o=await API.changes({site,what,put,del});db.rev=o.rev;
      o.items.forEach(n=>{const r=get(n.id);if(r)waiting>1?r.v=n.v:Object.assign(r,n)});
      for(const[id,f]of up)try{const x=await API.putFile(id,f);db.files[id]={name:x.name,type:x.type};delete db.ref[id];db.rev=x.rev}catch(e){toast('시약은 저장했지만 MSDS 파일은 올리지 못했습니다. '+e.message)}
      if(up.length&&!D.open)render();
    }catch(e){
      if(e.status===401)return;
      try{setState(await API.state())}catch(x){setItems(before.items);db.log=before.log}
      if(!S.user)return;render();
      if(form&&D.contains(form)&&!D.open){D.showModal();const p=D.querySelector('.err');p.textContent='저장하지 못했습니다. '+e.message;p.hidden=false;p.scrollIntoView({block:'nearest'})}else toast('저장하지 못했습니다. '+e.message);
    }finally{waiting--}
  });
}
/* 다른 사람이 바꾼 내용을 가져온다. 창이 열려 있거나 글을 적는 동안에는 건드리지 않는다 */
async function sync(){if(!S.user||D.open||waiting||document.hidden||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;try{const{rev}=await API.rev();if(rev!==db.rev&&!waiting&&!D.open){const was=db.requests.filter(q=>q.st==='pending').length;await reload();const now=db.requests.filter(q=>q.st==='pending').length;if(S.user&&S.user.role==='admin'&&now>was)toast('새 구입 요청 '+(now-was)+'건이 도착했습니다. ‘구입 승인’에서 확인하세요.')}}catch(e){}}
setInterval(sync,3000);document.addEventListener('visibilitychange',sync);
/* 다른 창이 자료를 저장하면 바로 가져온다 */
addEventListener('storage',e=>{if(e.key==='reagent-guard-demo-v4')sync();
  /* 다른 탭에서 로그인·로그아웃하면 이 탭도 그 로그인에 맞춘다 */
  if(e.key==='reagent-guard-auth'){let id=null;try{id=(JSON.parse(e.newValue||'null')||{}).id||null}catch(x){}if((S.user?S.user.id:null)!==id)location.reload()}});
