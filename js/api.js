/* 미리보기용: 서버 대신 이 브라우저(localStorage)에 자료를 저장한다. 같은 브라우저의 다른 창·탭과 바로 공유되고, 새로 고쳐도 남는다.
   처음으로 되돌리려면 ‘시연 자료 되돌리기’를 누른다 */
const API=(()=>{
  const X=window.PVDATA,bin=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0)),files={};let st,rev=1,me=null;
  const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const init=()=>{const mv=Math.round((new Date(iso(new Date())+'T12:00:00')-new Date(X.seed.base+'T12:00:00'))/864e5);st=JSON.parse(JSON.stringify(X.seed).replace(/\b\d{4}-\d\d-\d\d\b/g,d=>{const t=new Date(d+'T12:00:00');t.setDate(t.getDate()+mv);return iso(t)}));st.items.forEach(r=>r.v=1);st.photos={};for(const k in files)delete files[k];seedAdmin();rev++};
  /* 관리자 시연 자료: 사용자, 구입 요청, 구입 이력 (날짜는 오늘 기준으로 만든다) */
  const PW='kwater26';
  const ADMIN={id:'40054178',name:'박이완',site:'hq',role:'admin'};
  const ago=n=>{const t=new Date();t.setDate(t.getDate()-n);return iso(t)};
  const hm=n=>ago(n)+' '+['09:10','10:40','13:25','15:50','11:05'][n%5];
  /* 계정: 아이디는 사번. 관리자 1명(박이완), 담당자 5명 */
  const ACCOUNTS=[{id:'40054156',name:'김하은',site:'gg17',role:'staff'},{id:'40054149',name:'조아현',site:'hg15',role:'staff'},{id:'40054175',name:'정수민',site:'hq',role:'staff'},{id:'40054154',name:'송유림',site:'yangsan',role:'staff'},{id:'40054072',name:'김지희',site:'gg06',role:'staff'}];
  function seedAdmin(){
    /* 기본 자료의 가상 사업장·담당자를 이 계정들에 맞춘다 */
    const M={g:'gg17',n:'hg15',d:'yangsan',r:'gg06'},NM={'김가온':'김하은','이나래':'조아현','박다솜':'송유림','최라온':'김지희'};
    if(!st.sites.some(s=>s.id==='hq'))st.sites.push({id:'hq',name:'본사권',region:'본사'},{id:'yangsan',name:'양산정수장',region:'낙동강유역본부'});
    st.items.forEach(r=>{r.site=M[r.site]||r.site;r.maker=vendorFor(r.name)||r.maker});st.log.forEach(l=>{l.site=M[l.site]||l.site;l.who=NM[l.who]||l.who});
    st.users=ACCOUNTS.map(u=>({...u}));
    const P=(site,name,maker,qty,unit,d,by)=>({site,name,maker,qty,unit,d:ago(d),by,ap:ADMIN.name});
    st.purchases=[P('gg17','염산 35%','랩사이언스(주)',5,'L',150,'김하은'),P('gg17','수산화나트륨 50%','중앙알칼리(주)',100,'L',120,'김하은'),P('gg17','황산 98%','랩사이언스(주)',4,'L',75,'김하은'),P('gg17','폴리염화알루미늄 17%','(주)한국수처리화학',500,'L',48,'김하은'),
      P('hg15','차아염소산나트륨 12%','대한클로르(주)',200,'L',130,'조아현'),P('hg15','황산 98%','랩사이언스(주)',4,'L',90,'조아현'),P('hg15','폴리염화알루미늄 17%','(주)한국수처리화학',500,'L',33,'조아현'),
      P('yangsan','염산 35%','랩사이언스(주)',2,'L',110,'송유림'),P('yangsan','페놀 표준물질','글로벌스탠다드(주)',500,'mL',60,'송유림'),
      P('gg06','폴리염화알루미늄 17%','(주)한국수처리화학',300,'L',95,'김지희'),P('gg06','차아염소산나트륨 12%','대한클로르(주)',100,'L',20,'김지희'),
      P('hq','수산화나트륨 50%','중앙알칼리(주)',60,'L',70,'정수민'),P('hq','황산 98%','랩사이언스(주)',8,'L',27,'정수민')
    ].map((p,i)=>({...p,id:'p'+(i+1)}));
    const R=(id,site,by,name,maker,qty,unit,reason,need,d,stt,note)=>({id,site,by,name,maker,qty,unit,reason,need:need?ago(-need):'',when:hm(d),st:stt||'pending',at:stt?ago(Math.max(d-1,0)):'',ap:stt?ADMIN.name:'',note:note||'',item:''});
    st.requests=[R('q1','gg17','김하은','염산 35%','랩사이언스(주)',5,'L','남은 양이 기준량의 20% 이하로 내려가 수질 분석 시약이 부족합니다.',7,1),
      R('q2','hq','정수민','수산화나트륨 50%','중앙알칼리(주)',60,'L','본사 시험실 재고가 일주일 안에 소진될 예정입니다.',5,2),
      R('q3','gg06','김지희','차아염소산나트륨 12%','대한클로르(주)',100,'L','소독 설비 증설 시운전용입니다.',14,3),
      R('q4','yangsan','송유림','페놀 표준물질','글로벌스탠다드(주)',250,'mL','유효기간이 지나 표준물질을 새로 사야 합니다.',10,4),
      R('q5','hg15','조아현','폴리염화알루미늄 17%','(주)한국수처리화학',500,'L','정기 보충입니다.',0,33,'approved'),
      R('q6','gg06','김지희','차아염소산나트륨 12%','대한클로르(주)',100,'L','여름철 소독 사용량 증가에 대비합니다.',0,20,'approved'),
      R('q7','hq','정수민','황산 98%','랩사이언스(주)',20,'L','필요량보다 많이 요청되어 수량 조정이 필요합니다.',0,18,'rejected','수량을 5 L 이하로 줄여 다시 요청하세요.')];
    st.purchases.forEach(p=>p.maker=vendorFor(p.name)||p.maker);st.requests.forEach(q=>q.maker=vendorFor(q.name)||q.maker);
    const m={q1:'r1',q4:'r13'};st.requests.forEach(q=>{if(m[q.id])q.item=m[q.id]});
  }
  init();
  /* 저장: 자료와 로그인 모두 이 브라우저(localStorage)에 둔다. 로그인은 같은 브라우저의 모든 탭이 함께 쓰고(8시간 동안 쓰지 않으면 끝남),
     시크릿 창은 따로 로그인한다. 자료 모양을 바꾸면 DATA_KEY 숫자를 올린다 */
  const DATA_KEY='reagent-guard-demo-v4',AKEY='reagent-guard-auth',TTL=8*3600*1000;
  let lastTouch=0;
  const authRead=()=>{try{const o=JSON.parse(localStorage.getItem(AKEY)||'null');if(o&&Date.now()-o.t<TTL)return o.id}catch(e){}return null};
  const authWrite=id=>{lastTouch=Date.now();try{id?localStorage.setItem(AKEY,JSON.stringify({id,t:lastTouch})):localStorage.removeItem(AKEY)}catch(e){}};
  const save=()=>{try{localStorage.setItem(DATA_KEY,JSON.stringify({rev,st}))}catch(e){}};
  const fixMe=()=>{if(me&&me.role!=='admin')me=st.users.find(u=>u.id===me.id)||me};
  const pull=()=>{try{const o=JSON.parse(localStorage.getItem(DATA_KEY)||'null');if(o&&o.rev>rev){st=o.st;rev=o.rev}}catch(e){}fixMe()};
  const MUT=new Set(['reqAdd','reqCancel','reqDecide','userSave','changes','putFile','photo','reset']);
  const persist=A=>{const o={};for(const k in A){const f=A[k];o[k]=typeof f!=='function'?f:async(...x)=>{pull();const r=await f(...x);if(MUT.has(k)){fixMe();save()}if(me&&Date.now()-lastTouch>6e4)authWrite(me.id);return r}}return o};
  const docOf=n=>{const k=String(n).trim().split(/\s+/)[0].replace(/[([][^)\]]*[)\]]/g,'').replace(/[\d.]+%?$/,'');return X.docs.find(d=>d.alias.includes(k))};
  const c=x=>JSON.parse(JSON.stringify(x)),state=async()=>({...c({rev,mode:'demo',sites:st.sites,items:st.items,log:st.log,photos:st.photos,users:st.users,requests:st.requests,purchases:st.purchases}),files:Object.fromEntries(Object.entries(files).map(([k,f])=>[k,{name:f.name,type:f.type}])),ref:Object.fromEntries(st.items.filter(r=>!files[r.id]&&docOf(r.name)).map(r=>[r.id,docOf(r.name).id])),docs:Object.fromEntries(X.docs.map(d=>[d.id,d.name]))});
  const blob=id=>files[id]||new Blob([bin(docOf(st.items.find(r=>r.id===id).name).data)],{type:'application/pdf'});
  const parse=async f=>{const P=window.MSDSREAD;try{const{lib,KoMaps}=await pdfLib(),L=await P.pdfLines(o=>lib.getDocument(o),{CMapReaderFactory:KoMaps,cMapPacked:true,cMapUrl:'x/',useWorkerFetch:false,isEvalSupported:false,disableFontFace:true,verbosity:0},new Uint8Array(await f.arrayBuffer()));
    if(P.sq(L.map(l=>l.t).join('')).length<80)return{error:'scan'};const o=P.parseMsds(L);if(L.table)o.warn.push('표 모양의 자료라 옆 칸 내용이 섞였을 수 있습니다. 응급조치부터 하나씩 비교하세요.');return{result:o}}catch(e){return{error:e&&e.name==='PasswordException'?'password':'broken'}}};
  const A={session:async()=>{if(!me){const id=authRead();me=id===ADMIN.id?ADMIN:st.users.find(u=>u.id===id)||null;if(me)authWrite(me.id)}return{user:me,mode:'demo'}},login:async(id,pw)=>{const u=String(id||"").trim()===ADMIN.id?ADMIN:st.users.find(x=>x.id===String(id||"").trim());if(!u||pw!==PW)throw new Error("아이디(사번) 또는 비밀번호가 맞지 않습니다.");authWrite(u.id);return{user:me=u}},
    reqAdd:async o=>{const it=st.items.find(r=>r.id===o.item);if(st.requests.some(q=>q.st==="pending"&&o.item&&q.item===o.item))throw new Error("이미 승인을 기다리는 요청이 있습니다.");const q={...o,id:"q"+Date.now().toString(36),site:me.site,by:me.name,maker:o.maker||(it?it.maker:""),when:iso(new Date())+" "+new Date().toTimeString().slice(0,5),st:"pending",at:"",ap:"",note:""};st.requests.unshift(q);st.log.unshift({site:q.site,when:q.when,who:me.name,what:"구입 요청함: "+q.name+" "+q.qty+" "+q.unit});rev++;return{rev}},
    reqCancel:async id=>{const i=st.requests.findIndex(q=>q.id===id&&q.st==="pending");if(i<0)throw new Error("이미 처리된 요청입니다.");const q=st.requests.splice(i,1)[0];st.log.unshift({site:q.site,when:iso(new Date())+" "+new Date().toTimeString().slice(0,5),who:me.name,what:"구입 요청을 취소함: "+q.name});rev++;return{rev}},
    reqDecide:async(id,ok,note)=>{const q=st.requests.find(x=>x.id===id);if(!q||q.st!=="pending")throw new Error("이미 처리된 요청입니다.");const now=iso(new Date());q.st=ok?"approved":"rejected";q.at=now;q.ap=me.name;q.note=note||"";
      if(ok){st.purchases.unshift({id:"p"+Date.now().toString(36),site:q.site,name:q.name,maker:q.maker,qty:q.qty,unit:q.unit,d:now,by:q.by,ap:me.name});const it=st.items.find(r=>r.id===q.item);if(it){it.ordered=now;it.orderQty=it.unit==='mL'&&q.unit==='L'?+q.qty*1000:+q.qty;it.v=(it.v||0)+1}}
      st.log.unshift({site:q.site,when:now+" "+new Date().toTimeString().slice(0,5),who:me.name,what:"구입 "+(ok?"승인":"반려")+": "+q.name+" "+q.qty+" "+q.unit+(ok||!note?"":" ("+note+")")});rev++;return{rev}},
    userSave:async(id,o)=>{const u=st.users.find(x=>x.id===id);if(!u)throw new Error("사용자를 찾을 수 없습니다.");const was=u.site;Object.assign(u,o);if(was!==u.site){const nm=s=>(st.sites.find(x=>x.id===s)||{}).name||s;st.log.unshift({site:u.site,when:iso(new Date())+" "+new Date().toTimeString().slice(0,5),who:me.name,what:u.name+" 님 발령: "+nm(was)+" → "+nm(u.site)})}rev++;return{rev}},logout:async()=>{me=null;authWrite(null);sessionStorage.removeItem('rg-view');return{}},rev:async()=>({rev}),state,
    changes:async b=>{b.put.forEach(p=>{const i=st.items.findIndex(r=>r.id===p.id),n={...c(p),site:b.site,v:(p.v||0)+1};i<0?st.items.unshift(n):st.items[i]=n});st.items=st.items.filter(r=>!b.del.includes(r.id));b.del.forEach(k=>delete files[k]);const d=new Date();st.log.unshift({site:b.site,when:iso(d)+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'),who:me.name,what:b.what});return{items:c(st.items.filter(r=>b.put.some(p=>p.id===r.id))),del:b.del,rev:++rev}},
    file:async id=>blob(id),putFile:async(id,f)=>{files[id]=f;return{name:f.name,type:f.type,rev:++rev}},parse,parseText:async t=>({result:window.MSDSREAD.parseMsds(t.split(/\r?\n/))}),parseOf:async id=>parse(blob(id)),
    photo:async p=>{if(p)st.photos[me.id]=p;else delete st.photos[me.id];rev++;return{}},reset:async()=>{init();return state()},cmaps:async()=>window.PVMAPS};
  return persist(A);
})();
