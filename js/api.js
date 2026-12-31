/* 시연용 API. 자료는 서버(/api/db, Vercel + Redis)가 있으면 서버에 저장해 모든 브라우저·기기가 공유하고,
   서버가 없으면(파일로 열거나 로컬 서버) 이 브라우저(localStorage)에만 저장한다. 처음으로 되돌리려면 ‘시연 자료 되돌리기’를 누른다 */
const API=(()=>{
  const X=window.PVDATA,bin=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0)),files={};let st,rev=1,me=null;
  const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const init=()=>{const mv=Math.round((new Date(iso(new Date())+'T12:00:00')-new Date(X.seed.base+'T12:00:00'))/864e5);st=JSON.parse(JSON.stringify(X.seed).replace(/\b\d{4}-\d\d-\d\d\b/g,(d,i,all)=>{if(/"(rev|최종 개정일)":"$/.test(all.slice(Math.max(0,i-12),i)))return d;const t=new Date(d+'T12:00:00');t.setDate(t.getDate()+mv);return iso(t)}));st.items.forEach(r=>r.v=1);st.photos={};for(const k in files)delete files[k];seedAdmin();rev++};
  /* 관리자 시연 자료: 사용자, 구입 요청, 구입 이력 (날짜는 오늘 기준으로 만든다) */
  const PW='kwater26';
  const ADMIN={id:'40054178',name:'박이완',site:'hq',role:'admin'};
  /* 시험용 계정: 아이디·비밀번호가 짧다. 사번 계정은 모두 PW 를 쓴다 */
  const TEST_ADMIN={id:'admin',name:'관리자 테스트',site:'hq',role:'admin'},TEST_USER={id:'user',name:'사용자 테스트',site:'hq',role:'staff'};
  const ADMINS=[ADMIN,TEST_ADMIN],PWS={admin:'admin',user:'user'};
  const findAcct=id=>ADMINS.find(a=>a.id===id)||st.users.find(u=>u.id===id)||(id===TEST_USER.id?TEST_USER:null);
  const ago=n=>{const t=new Date();t.setDate(t.getDate()-n);return iso(t)};
  const hm=n=>ago(n)+' '+['09:10','10:40','13:25','15:50','11:05'][n%5];
  /* 계정: 아이디는 사번. 관리자 1명(박이완), 담당자 5명 */
  const ACCOUNTS=[{id:'40054156',name:'김하은',site:'gg17',role:'staff'},{id:'40054149',name:'조아현',site:'hg15',role:'staff'},{id:'40054175',name:'정수민',site:'hq',role:'staff'},{id:'40054154',name:'송유림',site:'yangsan',role:'staff'},{id:'40054072',name:'김지희',site:'gg06',role:'staff'}];
  function seedAdmin(){
    /* 기본 자료의 가상 사업장·담당자를 이 계정들에 맞춘다 */
    const M={g:'gg17',n:'hg15',d:'yangsan',r:'gg06'},NM={'김가온':'김하은','이나래':'조아현','박다솜':'송유림','최라온':'김지희'};
    if(!st.sites.some(s=>s.id==='hq'))st.sites.push({id:'hq',name:'본사권',region:'본사'},{id:'yangsan',name:'양산정수장',region:'낙동강유역본부'});
    st.items.forEach(r=>{r.site=M[r.site]||r.site;r.maker=vendorFor(r.name)||r.maker});st.log.forEach(l=>{l.site=M[l.site]||l.site;l.who=NM[l.who]||l.who});
    st.users=[...ACCOUNTS,TEST_USER].map(u=>({...u}));
    const P=(site,name,maker,qty,unit,d,by)=>({site,name,maker,qty,unit,d:ago(d),by,ap:ADMIN.name});
    /* 담당자 5명이 꾸준히 일한 것처럼 보이는 추가 이력 (업체는 아래에서 CSV 대표 업체로 맞춘다) */
    const XP=[P('gg17','차아염소산나트륨 12%','',200,'L',38,'김하은'),P('gg17','페놀 표준물질','',100,'mL',55,'김하은'),P('gg17','황산 98%','',4,'L',14,'김하은'),
      P('hg15','수산화나트륨 50%','',300,'L',62,'조아현'),P('hg15','염산 35%','',2,'L',21,'조아현'),P('hg15','차아염소산나트륨 12%','',200,'L',9,'조아현'),
      P('hq','염산 35%','',5,'L',45,'정수민'),P('hq','수산화나트륨 50%','',60,'L',8,'정수민'),
      P('yangsan','황산 98%','',1,'L',84,'송유림'),P('yangsan','염산 35%','',2,'L',25,'송유림'),P('yangsan','페놀 표준물질','',250,'mL',6,'송유림'),
      P('gg06','수산화나트륨 50%','',100,'L',66,'김지희'),P('gg06','폴리염화알루미늄 17%','',300,'L',40,'김지희'),P('gg06','차아염소산나트륨 12%','',100,'L',7,'김지희'),
      P('gg06','황산 98%','',4,'L',3,'김지희'),P('gg06','염산 35%','',1,'L',52,'김지희'),P('gg06','페놀 표준물질','',100,'mL',88,'김지희'),P('gg06','수산화나트륨 50%','',300,'L',30,'김지희'),
      P('hg15','페놀 표준물질','',100,'mL',44,'조아현'),P('hq','차아염소산나트륨 12%','',20,'L',32,'정수민'),P('yangsan','수산화나트륨 50%','',20,'L',37,'송유림'),P('yangsan','폴리염화알루미늄 17%','',500,'L',16,'송유림')];
    st.purchases=[P('gg17','염산 35%','삼전순약공업(주)',5,'L',150,'김하은'),P('gg17','수산화나트륨 50%','피케이씨(주)',100,'L',120,'김하은'),P('gg17','황산 98%','고려아연(주)',4,'L',75,'김하은'),P('gg17','폴리염화알루미늄 17%','금성이엔씨(주)',500,'L',48,'김하은'),
      P('hg15','차아염소산나트륨 12%','피케이씨(주)',200,'L',130,'조아현'),P('hg15','황산 98%','고려아연(주)',4,'L',90,'조아현'),P('hg15','폴리염화알루미늄 17%','금성이엔씨(주)',500,'L',33,'조아현'),
      P('yangsan','염산 35%','삼전순약공업(주)',2,'L',110,'송유림'),P('yangsan','페놀 표준물질','머크(시그마알드리치)',500,'mL',60,'송유림'),
      P('gg06','폴리염화알루미늄 17%','금성이엔씨(주)',300,'L',95,'김지희'),P('gg06','차아염소산나트륨 12%','피케이씨(주)',100,'L',20,'김지희'),
      P('hq','수산화나트륨 50%','피케이씨(주)',60,'L',70,'정수민'),P('hq','황산 98%','고려아연(주)',8,'L',27,'정수민')
    ].concat(XP).sort((x,y)=>x.d<y.d?-1:1).map((p,i)=>({...p,id:'p'+(i+1)}));
    const R=(id,site,by,name,maker,qty,unit,reason,need,d,stt,note)=>({id,site,by,name,maker,qty,unit,reason,need:need?ago(-need):'',when:hm(d),st:stt||'pending',at:stt?ago(Math.max(d-1,0)):'',ap:stt?ADMIN.name:'',note:note||'',item:''});
    st.requests=[R('q1','gg17','김하은','염산 35%','삼전순약공업(주)',5,'L','남은 양이 기준량의 20% 이하로 내려가 수질 분석 시약이 부족합니다.',7,1),
      R('q2','hq','정수민','수산화나트륨 50%','피케이씨(주)',60,'L','본사 시험실 재고가 일주일 안에 소진될 예정입니다.',5,2),
      R('q3','gg06','김지희','차아염소산나트륨 12%','피케이씨(주)',100,'L','소독 설비 증설 시운전용입니다.',14,3),
      R('q4','yangsan','송유림','페놀 표준물질','머크(시그마알드리치)',250,'mL','유효기간이 지나 표준물질을 새로 사야 합니다.',10,4),
      R('q5','hg15','조아현','폴리염화알루미늄 17%','금성이엔씨(주)',500,'L','정기 보충입니다.',0,33,'approved'),
      R('q6','gg06','김지희','차아염소산나트륨 12%','피케이씨(주)',100,'L','여름철 소독 사용량 증가에 대비합니다.',0,20,'approved'),
      R('q7','hq','정수민','황산 98%','고려아연(주)',20,'L','필요량보다 많이 요청되어 수량 조정이 필요합니다.',0,18,'rejected','수량을 5 L 이하로 줄여 다시 요청하세요.'),
      R('q8','gg17','김하은','차아염소산나트륨 12%','',200,'L','소독 설비 정기 보충입니다.',0,39,'approved'),R('q9','gg17','김하은','페놀 표준물질','',100,'mL','분석용 표준물질 재고 보충입니다.',0,56,'approved'),
      R('q10','hg15','조아현','수산화나트륨 50%','',300,'L','pH 조절제 재고 보충입니다.',0,63,'approved'),R('q11','hg15','조아현','차아염소산나트륨 12%','',200,'L','여름철 소독 사용량 증가에 대비합니다.',0,10,'approved'),
      R('q12','hg15','조아현','폴리염화알루미늄 17%','',1500,'L','탱크 용량을 채우려는 요청입니다.',0,5,'rejected','필요량 기준으로 500 L 이하로 다시 요청하세요.'),
      R('q13','hq','정수민','염산 35%','',5,'L','시험실 정기 보충입니다.',0,46,'approved'),
      R('q14','yangsan','송유림','황산 98%','',1,'L','수질 전처리 시약 보충입니다.',0,85,'approved'),R('q15','yangsan','송유림','염산 35%','',2,'L','산 세척용 시약 보충입니다.',0,26,'approved'),
      R('q16','gg06','김지희','수산화나트륨 50%','',100,'L','약품 재고 보충입니다.',0,67,'approved'),R('q17','gg06','김지희','폴리염화알루미늄 17%','',300,'L','응집제 정기 보충입니다.',0,41,'approved'),
      R('q18','gg06','김지희','황산 98%','',4,'L','유효기간이 곧 끝나 새 제품으로 바꿉니다.',0,4,'approved'),R('q19','gg06','김지희','수산화나트륨 50%','',300,'L','재고가 3주치 남아 미리 보충합니다.',0,31,'approved'),
      R('q20','gg06','김지희','수산화나트륨 50%','',400,'L','사용량이 늘어 이번 달 재고가 부족합니다.',7,1),
      R('q21','hg15','조아현','페놀 표준물질','',100,'mL','유효기간이 지난 표준물질을 교체합니다.',5,0),
      R('q22','hq','정수민','차아염소산나트륨 12%','',20,'L','시험실 소독 시험용입니다.',0,33,'approved'),R('q23','yangsan','송유림','수산화나트륨 50%','',20,'L','시험용 pH 조절제입니다.',0,38,'approved'),
      R('q24','hq','정수민','황산 98%','',4,'L','시험실 산 재고를 채우려는 요청입니다.',10,1)];
    st.purchases.forEach(p=>p.maker=vendorFor(p.name)||p.maker);st.requests.forEach(q=>q.maker=vendorFor(q.name)||q.maker);
    /* 금액: 시약별 단가로 구입 이력·요청의 금액을 채우고, 사업소마다 올해 예산 배정액을 정한다 */
    st.purchases.forEach(p=>{p.price=unitPrice(p.name,p.unit);p.amt=Math.round(p.qty*p.price)});
    st.requests.forEach(q=>{q.price=unitPrice(q.name,q.unit);q.est=Math.round(q.qty*q.price)});
    const bgYr=String(new Date().getFullYear()),BGR={gg17:.46,hg15:.58,hq:.52,yangsan:.38,gg06:.64};
    st.budgets=Object.keys(BGR).map(id=>{const sp=st.purchases.filter(p=>p.site===id&&p.d.startsWith(bgYr)).reduce((a,p)=>a+p.amt,0);return{site:id,year:+bgYr,amount:Math.max(500000,Math.round(sp/BGR[id]/50000)*50000)}});
    const m={q1:'r1',q4:'r13'};st.requests.forEach(q=>{if(m[q.id])q.item=m[q.id]});
    /* 본사권(정수민)은 시약이 하나도 없었다: 다른 사업장 시약을 본떠 3종을 넣는다. 점검은 모두 끝낸 상태 */
    const back=(d,n)=>{const t=new Date(d+'T12:00:00');t.setDate(t.getDate()-n);return iso(t)};
    const clone=(from,id,over)=>{const o=JSON.parse(JSON.stringify(st.items.find(r=>r.id===from)));Object.assign(o,{id,site:'hq',st:'new',ordered:'',orderQty:'',asked:'',placed:'',next:'',diff:null,recheck:false,stop:false,check:{original:true,label:true,sheet:true,train:true,review:true}},over);o.hist=[{d:o.hist[0].d,q:o.left}];o.qty=over.qty;o.maker=vendorFor(o.name)||o.maker;return o};
    st.items.push(clone('r10','r16',{place:'본사 시험실 시약장 1',left:45,unit:'L',qty:'45 L',daily:1.5,full:100,rev:ago(40),made:ago(70),exp:ago(-300)}),
      clone('r6','r17',{place:'본사 시험실 산 보관함',left:6,unit:'L',qty:'6 L',daily:0.1,full:8,rev:ago(35),made:ago(60),exp:ago(-500),recheck:true}),
      clone('r11','r18',{place:'본사 시험실 산 보관함',left:3,unit:'L',qty:'3 L',daily:0.2,full:5,rev:ago(30),made:ago(45),exp:ago(-400)}));
    /* 담당자마다 시약을 5~6종으로 늘리고, 관리하는 중인 모습이 보이게 상태를 섞는다 (금산권지사는 시약 2종·할 일 0건이었다) */
    const X=(from,id,site,over)=>st.items.push(clone(from,id,{site,...over}));
    X('r10','r19','gg06',{place:'약품동 1층',left:380,unit:'L',qty:'380 L',daily:18,full:1200,rev:ago(60),made:ago(80),exp:ago(-280)});                                  // 발주할 때가 됨
    X('r6','r20','gg06',{place:'수질분석실 시약장 1',left:3,unit:'L',qty:'3 L',daily:0.05,full:5,rev:ago(90),made:ago(700),exp:ago(-18),ordered:ago(3),orderQty:4});     // 유효기간 임박, 발주함
    X('r4','r21','gg06',{place:'독성시약 냉장고 1',left:70,unit:'mL',qty:'70 mL',daily:0.6,full:100,st:'old',no:'',rev:ago(900),made:ago(300),exp:ago(-200)});            // 옛 MSDS: 새 MSDS 요청 필요
    X('r11','r22','gg06',{place:'수질실험실 시약장 1',left:450,unit:'mL',qty:'450 mL',daily:4,full:1000,st:'ask',no:'',asked:ago(9),rev:ago(500),made:ago(200),exp:ago(-400)}); // MSDS 답변 기다리는 중
    X('r10','r25','yangsan',{place:'수질실험실 시약장 2',left:12,unit:'L',qty:'12 L',daily:0.2,full:20,rev:ago(50),made:ago(90),exp:ago(-12),ordered:ago(2),orderQty:10});                              // 유효기간 임박
    X('r9','r26','yangsan',{place:'수질실험실 폐수 처리조',left:600,unit:'L',qty:'600 L',daily:25,full:1000,rev:ago(25),made:ago(40),exp:ago(-320)});                      // 발주할 때가 됨
    X('r15','r27','hq',{place:'본사 시험실 소독제 보관함',left:12,unit:'L',qty:'12 L',daily:0.3,full:20,st:'ask',no:'',asked:ago(4),rev:ago(400),made:ago(100),exp:ago(-150)});  // MSDS 답변 기다리는 중
    X('r13','r28','hq',{place:'본사 시험실 냉장고',left:80,unit:'mL',qty:'80 mL',daily:0.3,full:100,rev:ago(20),made:ago(50),exp:ago(-12)});   // 유효기간 임박
    X('r11','r29','hg15',{place:'시약실 산 보관함',left:800,unit:'mL',qty:'800 mL',daily:3,full:1000,rev:ago(30),made:ago(60),exp:ago(-340),
      diff:{old:{'최종 개정일':ago(900),'보호구':'면장갑, 일반 보안경'},now:{'최종 개정일':ago(30),'보호구':'안면보호구, 내산 장갑'}}});                                   // MSDS 개정 확인
    X('r13','r30','hg15',{place:'시약실 냉장고',left:40,unit:'mL',qty:'40 mL',daily:0.5,full:100,rev:ago(200),made:ago(400),exp:ago(3)});                                     // 기간 지남
    Object.assign(st.items.find(r=>r.id==='r7'),{ordered:ago(4),orderQty:400});   // 조아현: 차아염소산나트륨 발주 진행 중
    /* 하루 사용량이 적혀 있는 시약에는 앞선 사용 기록을 채운다 (기록이 같은 속도로 줄어든 모양) */
    st.items.forEach(r=>{const dl=+r.daily,l=r.hist.length===1&&r.hist[0];if(!dl||!l)return;const pts=[24,16,8].map(n=>({d:back(l.d,n),q:+(l.q+dl*n).toFixed(2)}));if(pts[0].q<=(+r.full||Infinity))r.hist=[...pts,l]});
    /* 변경 기록: 5명 모두 최근 한 달 동안 꾸준히 기록한 것으로 */
    const LG=(site,who,n,what)=>({site,who,when:hm(n),what});
    st.log=st.log.concat([
      LG('gg17','김하은',3,'차아염소산나트륨 12%: 18 L 사용함'),LG('gg17','김하은',5,'수산화나트륨 50%: 남은 양을 적음 (600 L)'),LG('gg17','김하은',8,'폴리염화알루미늄 17%: 40 L 사용함'),LG('gg17','김하은',11,'점검표 ‘경고표지 붙이기’: 시약 6개 모두 확인함'),LG('gg17','김하은',14,'황산 98%: 업체에서 새로 들어온 시약을 채움 (4 L)'),LG('gg17','김하은',19,'페놀 표준물질: 보관 위치를 일반 시약장에서 독성시약 냉장고 1(으)로 옮김'),LG('gg17','김하은',25,'차아염소산나트륨 12%: 최신 MSDS를 갖춤 (가상-0002)'),
      LG('hg15','조아현',2,'폴리염화알루미늄 17%: 110 L 사용함'),LG('hg15','조아현',4,'수산화나트륨 50%: 남은 양을 적음 (900 L)'),LG('hg15','조아현',9,'차아염소산나트륨 12%: 발주함 (200 L)'),LG('hg15','조아현',13,'점검표 ‘MSDS 원본 두기’: 시약 4개 모두 확인함'),LG('hg15','조아현',17,'염산 35%: 2 L 새로 들어옴'),LG('hg15','조아현',22,'황산 98%: 보관 위치를 실험실 산 보관함(으)로 옮김'),
      LG('hq','정수민',1,'수산화나트륨 50%: 1.5 L 사용함'),LG('hq','정수민',3,'황산 98%: 0.3 L 사용함'),LG('hq','정수민',6,'염산 35%: 남은 양을 적음 (3 L)'),LG('hq','정수민',8,'수산화나트륨 50%: 새로 들어온 시약을 채움 (60 L)'),LG('hq','정수민',21,'황산 98%: 새로 등록함'),LG('hq','정수민',24,'염산 35%: 새로 등록함'),LG('hq','정수민',30,'수산화나트륨 50%: 새로 등록함'),
      LG('yangsan','송유림',2,'염산 35%: 4 mL 사용함'),LG('yangsan','송유림',6,'페놀 표준물질: 새로 들어온 시약을 채움 (250 mL)'),LG('yangsan','송유림',10,'황산 98%: 남은 양을 적음 (500 mL)'),LG('yangsan','송유림',15,'점검표 ‘1장 요약본 붙이기’: 시약 3개 모두 확인함'),LG('yangsan','송유림',20,'염산 35%: 최신 MSDS를 갖춤 (가상-0006)'),LG('yangsan','송유림',27,'페놀 표준물질: 보관 위치를 수질실험실 시약장 1에서 수질실험실 냉장고(으)로 옮김'),
      LG('gg06','김지희',2,'폴리염화알루미늄 17%: 20 L 사용함'),LG('gg06','김지희',5,'차아염소산나트륨 12%: 4 L 사용함'),LG('gg06','김지희',7,'차아염소산나트륨 12%: 새로 들어온 시약을 채움 (100 L)'),LG('gg06','김지희',13,'점검표 ‘작업자 교육하기’: 시약 2개 모두 확인함'),LG('gg06','김지희',18,'폴리염화알루미늄 17%: 남은 양을 적음 (1,200 L)'),LG('gg06','김지희',26,'차아염소산나트륨 12%: 최신 MSDS를 갖춤 (가상-0002)'),
      LG('gg06','김지희',1,'수산화나트륨 50%: 18 L 사용함'),LG('gg06','김지희',3,'황산 98%: 발주함 (4 L)'),LG('gg06','김지희',4,'염산 35%: 업체에 새 MSDS를 요청함'),LG('gg06','김지희',9,'페놀 표준물질: 보관 위치를 독성시약 냉장고 1(으)로 옮김'),LG('gg06','김지희',11,'수산화나트륨 50%: 남은 양을 적음 (380 L)'),LG('gg06','김지희',16,'점검표 ‘MSDS 원본 두기’: 시약 6개 모두 확인함'),
      LG('yangsan','송유림',4,'수산화나트륨 50%: 0.4 L 사용함'),LG('yangsan','송유림',12,'폴리염화알루미늄 17%: 남은 양을 적음 (600 L)'),LG('yangsan','송유림',19,'수산화나트륨 50%: 새로 등록함'),LG('yangsan','송유림',8,'황산 98%: 보관 위치를 수질실험실 선반에서 수질실험실 시약장 1(으)로 옮김'),
      LG('hq','정수민',5,'차아염소산나트륨 12%: 업체에 새 MSDS를 요청함'),LG('hq','정수민',10,'페놀 표준물질: 0.5 mL 사용함'),LG('hq','정수민',17,'차아염소산나트륨 12%: 새로 등록함'),
      LG('hg15','조아현',1,'염산 35%: 6 mL 사용함'),LG('hg15','조아현',7,'페놀 표준물질: 남은 양을 적음 (40 mL)'),LG('hg15','조아현',15,'염산 35%: 새로 등록함'),LG('hg15','조아현',19,'염산 35%: 보관 위치를 시약실 선반에서 시약실 산 보관함(으)로 옮김')
    ]);
    /* 사람마다 한 일(변경 기록)이 15~20건이 되도록, 사업장의 시약으로 사용·확인·점검 기록을 더 채운다 (건수는 사람마다 다르게) */
    const CK=['MSDS 원본 두기','경고표지 붙이기','1장 요약본 붙이기','작업자 교육하기'];
    Object.entries({김하은:['gg17',19],김지희:['gg06',16],조아현:['hg15',20],정수민:['hq',15],송유림:['yangsan',17]}).forEach(([who,[site,goal]])=>{
      const its=st.items.filter(r=>r.site===site),have=st.log.filter(l=>l.who===who).length;
      for(let i=0;i<goal-have;i++){
        const r=its[(i*2+1)%its.length],u=+r.daily?+Math.max(+r.daily*(1+i%3),0.01).toFixed(+r.daily<1?2:0):1,lf=Math.min(+r.full||1e9,+(+(r.left||0)+(+r.daily||0.5)*(3+i)).toFixed(1));
        const what=[`${r.name}: ${u} ${r.unit} 사용함`,`${r.name}: 남은 양을 적음 (${lf.toLocaleString('ko-KR')} ${r.unit})`,`점검표 ‘${CK[(i>>2)%4]}’: 시약 ${its.length}개 모두 확인함`,`${r.name}: 다음 확인일을 ${ago(-(10+i))}로 정함`][i%4];
        st.log.push({site,who,when:hm(2+i*2+i%3),what});
      }
    });
    st.log.sort((x,y)=>x.when<y.when?1:-1);
  }
  init();
  /* 저장: 자료는 서버(있으면) 또는 이 브라우저(localStorage)에, 로그인은 이 브라우저(localStorage)에 둔다.
     로그인은 같은 브라우저의 모든 탭이 함께 쓰고(8시간 동안 쓰지 않으면 끝남), 시크릿 창은 따로 로그인한다.
     자료 모양을 바꾸면 DATA_KEY 숫자와 api/db.js의 키 숫자를 함께 올린다 */
  const DATA_KEY='reagent-guard-demo-v4',AKEY='reagent-guard-auth',TTL=8*3600*1000;
  let lastTouch=0;
  const authRead=()=>{try{const o=JSON.parse(localStorage.getItem(AKEY)||'null');if(o&&Date.now()-o.t<TTL)return o.id}catch(e){}return null};
  const authWrite=id=>{lastTouch=Date.now();try{id?localStorage.setItem(AKEY,JSON.stringify({id,t:lastTouch})):localStorage.removeItem(AKEY)}catch(e){}};
  const fixMe=()=>{if(!st.users.some(u=>u.id===TEST_USER.id))st.users.push({...TEST_USER});if(me&&me.role!=='admin')me=st.users.find(u=>u.id===me.id)||me};
  /* 저장소 종류: 'remote' 서버 공유, 'local' 이 브라우저만, 'nostore' 서버 함수는 있으나 Redis가 연결되지 않음(이때도 브라우저에만 저장) */
  let mode='',baseRev=0;
  const jget=async u=>{const r=await fetch(u,{cache:'no-store'});let b=null;try{b=await r.json()}catch(e){}return{status:r.status,body:b}};
  const detect=async()=>{if(mode)return;try{const r=await jget('/api/db?since=-1');mode=r.status===200&&r.body&&r.body.ok?'remote':r.status===503&&r.body&&r.body.error==='nostore'?'nostore':'local'}catch(e){mode='local'}};
  const save=async()=>{
    if(mode==='remote'){const r=await fetch('/api/db',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({base:baseRev,st})});
      if(r.status===409)return false;
      if(!r.ok)throw new Error(r.status===413?'저장할 자료가 너무 큽니다. 프로필 사진을 줄여 보세요.':'서버에 저장하지 못했습니다. 잠시 뒤 다시 시도하세요.');
      rev=baseRev=(await r.json()).rev;return true}
    try{localStorage.setItem(DATA_KEY,JSON.stringify({rev,st}))}catch(e){}return true};
  /* force: 서버 자료로 무조건 바꾼다 (저장이 겹쳐서 다시 시도할 때) */
  const pull=async force=>{await detect();
    if(mode==='remote'){const r=await jget('/api/db?since='+(force?-1:baseRev)),o=r.body;
      if(r.status!==200||!o||!o.ok)throw new Error('서버에 연결하지 못했습니다.');
      if(o.empty){baseRev=0;if(!(await save()))return pull(true)}   /* 서버가 비어 있으면 처음 자료를 올린다 */
      else if(!o.same){st=o.st;rev=baseRev=o.rev}
    }else{try{const o=JSON.parse(localStorage.getItem(DATA_KEY)||'null');if(o&&o.rev>rev){st=o.st;rev=o.rev}}catch(e){}}
    fixMe()};
  const MUT=new Set(['reqAdd','reqCancel','reqDecide','budgetSave','userSave','changes','putFile','photo','reset']);
  /* 모든 호출 앞에서 최신 자료를 받고, 바꾸는 호출은 뒤에서 저장한다. 다른 사람이 먼저 저장했으면 최신 자료로 처음부터 다시 한다 */
  const persist=A=>{const o={};for(const k in A){const f=A[k];o[k]=typeof f!=='function'?f:async(...x)=>{
    let r;for(let i=0;;i++){await pull(i>0);r=await f(...x);if(!MUT.has(k))break;fixMe();if(await save())break;if(i>=3)throw new Error('다른 사용자가 동시에 저장하고 있습니다. 잠시 뒤 다시 시도하세요.')}
    if(me&&Date.now()-lastTouch>6e4)authWrite(me.id);return r}}return o};
  const docOf=n=>{const k=String(n).trim().split(/\s+/)[0].replace(/[([][^)\]]*[)\]]/g,'').replace(/[\d.]+%?$/,'');return X.docs.find(d=>d.alias.includes(k))};
  const c=x=>JSON.parse(JSON.stringify(x)),state=async()=>({...c({rev,mode:'demo',sites:st.sites,items:st.items,log:st.log,photos:st.photos,users:st.users,requests:st.requests,purchases:st.purchases.map(p=>({...p,price:p.price!=null?p.price:unitPrice(p.name,p.unit),amt:amtOf(p)})),budgets:st.budgets||[]}),files:Object.fromEntries(Object.entries(files).map(([k,f])=>[k,{name:f.name,type:f.type}])),ref:Object.fromEntries(st.items.filter(r=>!files[r.id]&&docOf(r.name)).map(r=>[r.id,docOf(r.name).id])),docs:Object.fromEntries(X.docs.map(d=>[d.id,d.name]))});
  const blob=id=>files[id]||new Blob([bin(docOf(st.items.find(r=>r.id===id).name).data)],{type:'application/pdf'});
  const parse=async f=>{const P=window.MSDSREAD;try{const{lib,KoMaps}=await pdfLib(),L=await P.pdfLines(o=>lib.getDocument(o),{CMapReaderFactory:KoMaps,cMapPacked:true,cMapUrl:'x/',useWorkerFetch:false,isEvalSupported:false,disableFontFace:true,verbosity:0},new Uint8Array(await f.arrayBuffer()));
    if(P.sq(L.map(l=>l.t).join('')).length<80)return{error:'scan'};const o=P.parseMsds(L);if(L.table)o.warn.push('표 모양의 자료라 옆 칸 내용이 섞였을 수 있습니다. 응급조치부터 하나씩 비교하세요.');return{result:o}}catch(e){return{error:e&&e.name==='PasswordException'?'password':'broken'}}};
  const A={session:async()=>{if(!me){const id=authRead();me=findAcct(id);if(me)authWrite(me.id)}return{user:me,mode:'demo'}},store:async()=>mode,login:async(id,pw)=>{const u=findAcct(String(id||"").trim());if(!u||pw!==(PWS[u.id]||PW))throw new Error("아이디(사번) 또는 비밀번호가 맞지 않습니다.");authWrite(u.id);return{user:me=u}},
    reqAdd:async o=>{const it=st.items.find(r=>r.id===o.item);if(st.requests.some(q=>q.st==="pending"&&o.item&&q.item===o.item))throw new Error("이미 승인을 기다리는 요청이 있습니다.");const pr=unitPrice(o.name,o.unit||'L'),est=Math.round((+o.qty||0)*pr),q={...o,price:pr,est,id:"q"+Date.now().toString(36),site:me.site,by:me.name,maker:o.maker||(it?it.maker:""),when:iso(new Date())+" "+new Date().toTimeString().slice(0,5),st:"pending",at:"",ap:"",note:""};st.requests.unshift(q);st.log.unshift({site:q.site,when:q.when,who:me.name,what:"구입 요청함: "+q.name+" "+q.qty+" "+q.unit+" ("+won(est)+")"});rev++;return{rev}},
    reqCancel:async id=>{const i=st.requests.findIndex(q=>q.id===id&&q.st==="pending");if(i<0)throw new Error("이미 처리된 요청입니다.");const q=st.requests.splice(i,1)[0];st.log.unshift({site:q.site,when:iso(new Date())+" "+new Date().toTimeString().slice(0,5),who:me.name,what:"구입 요청을 취소함: "+q.name});rev++;return{rev}},
    reqDecide:async(id,ok,note)=>{const q=st.requests.find(x=>x.id===id);if(!q||q.st!=="pending")throw new Error("이미 처리된 요청입니다.");const now=iso(new Date());q.st=ok?"approved":"rejected";q.at=now;q.ap=me.name;q.note=note||"";const pr=q.price!=null?+q.price:unitPrice(q.name,q.unit),amt=Math.round((+q.qty||0)*pr);q.price=pr;q.est=amt;
      if(ok){st.purchases.unshift({id:"p"+Date.now().toString(36),site:q.site,name:q.name,maker:q.maker,qty:q.qty,unit:q.unit,d:now,by:q.by,ap:me.name,price:pr,amt});const it=st.items.find(r=>r.id===q.item);if(it){it.ordered=now;it.orderQty=it.unit==='mL'&&q.unit==='L'?+q.qty*1000:+q.qty;it.v=(it.v||0)+1}}
      st.log.unshift({site:q.site,when:now+" "+new Date().toTimeString().slice(0,5),who:me.name,what:"구입 "+(ok?"승인":"반려")+": "+q.name+" "+q.qty+" "+q.unit+(ok?" ("+won(amt)+")":"")+(ok||!note?"":" ("+note+")")});rev++;return{rev}},
    budgetSave:async(site,year,amount)=>{if(me.role!=='admin'&&me.site!==site)throw new Error("다른 사업장 예산은 바꿀 수 없습니다.");const y=+String(year).slice(0,4)||+String(new Date().getFullYear()),a=Math.max(0,Math.round(+amount||0));if(!st.budgets)st.budgets=[];const o=st.budgets.find(b=>b.site===site&&+b.year===y);o?o.amount=a:st.budgets.push({site,year:y,amount:a});st.log.unshift({site,when:iso(new Date())+" "+new Date().toTimeString().slice(0,5),who:me.name,what:y+"년 예산 배정액을 "+(a?won(a)+"로 정함":"지움")});rev++;return{rev}},
    userSave:async(id,o)=>{const u=st.users.find(x=>x.id===id);if(!u)throw new Error("사용자를 찾을 수 없습니다.");const was=u.site;Object.assign(u,o);if(was!==u.site){const nm=s=>(st.sites.find(x=>x.id===s)||{}).name||s;st.log.unshift({site:u.site,when:iso(new Date())+" "+new Date().toTimeString().slice(0,5),who:me.name,what:u.name+" 님 발령: "+nm(was)+" → "+nm(u.site)})}rev++;return{rev}},logout:async()=>{me=null;authWrite(null);sessionStorage.removeItem('rg-view');return{}},rev:async()=>({rev}),state,
    changes:async b=>{const bad=[];b.put.forEach(p=>{const o=st.items.find(r=>r.id===p.id);if(o)['signal',...SAFE.map(s=>s[0])].forEach(k=>{if(lockedMsds(o,k)&&msdsVal(p,k)!==msdsVal(o,k))bad.push(k==='signal'?'신호어':SAFE.find(s=>s[0]===k)[1])})});
      if(bad.length)throw new Error(MSDS_LOCK_MSG+' ('+bad.join(', ')+')');
      b.put.forEach(p=>{const i=st.items.findIndex(r=>r.id===p.id),n={...c(p),site:b.site,v:(p.v||0)+1};i<0?st.items.unshift(n):st.items[i]=n});st.items=st.items.filter(r=>!b.del.includes(r.id));b.del.forEach(k=>delete files[k]);const d=new Date();st.log.unshift({site:b.site,when:iso(d)+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'),who:me.name,what:b.what});return{items:c(st.items.filter(r=>b.put.some(p=>p.id===r.id))),del:b.del,rev:++rev}},
    file:async id=>blob(id),putFile:async(id,f)=>{files[id]=f;return{name:f.name,type:f.type,rev:++rev}},parse,parseText:async t=>({result:window.MSDSREAD.parseMsds(t.split(/\r?\n/))}),parseOf:async id=>parse(blob(id)),
    photo:async p=>{if(p)st.photos[me.id]=p;else delete st.photos[me.id];rev++;return{}},reset:async()=>{init();return state()},cmaps:async()=>window.PVMAPS};
  return persist(A);
})();
