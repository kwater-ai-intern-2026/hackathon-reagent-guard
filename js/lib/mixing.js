/* ===== 8. 함께 두면 안 되는 약품 ===== */
const KINDS={acid:'산성',oxacid:'진한 황산·질산',base:'염기성',hypo:'차아염소산(염소계)',oxid:'그 밖의 산화제',org:'유기물·불에 타는 것',metal:'금속',nh3:'암모니아·아민',cyan:'시안화물·황화물',other:'해당 없음'};
function guessKind(name){const s=String(name||'').replace(/\s/g,'').toLowerCase();if(!s)return'';
  const T=[['hypo',/차아염소산|클로로칼키|하이포아염소|hypochlor/],['cyan',/시안화|황화(나트륨|수소|칼륨|암모늄)|cyanide/],['nh3',/암모니아|암모늄|아민|ammoni/],
    ['oxacid',/^(진한|농|발연|특급)*(황산|질산|과염소산)(?=[\d\[(,.%]|$)|sulfuricacid|nitricacid|perchloricacid/],
    ['oxid',/과산화|과망간산|염소산|중크롬산|다이크롬산|과황산|질산(은|나트륨|칼륨)|permanganate|peroxide/],
    ['acid',/염산|염화수소|인산(?=[\d\[(,.%]|$)|초산(?=[\d\[(,.%]|$)|아세트산|불산|플루오린화수소|염화알루미늄|황산알루미늄|황산반토|염화(제이)?철|hydrochloric|aceticacid|^pac/],
    ['base',/수산화|가성소다|소석회|생석회|탄산나트륨|소다회|hydroxide/],
    ['org',/페놀|메탄올|에탄올|아세톤|헥산|톨루엔|벤젠|알코올|이소프로판올|아이소프로판올|아세토나이트릴|아세토니트릴|클로로포름|에테르|활성탄|phenol|ethanol|methanol|acetone/],
    ['metal',/(아연|알루미늄|마그네슘|철)(분말|가루|분|$)|금속/]];
  const h=T.find(t=>t[1].test(s));return h?h[0]:''}
/* [성질, 성질, 이유, 단계] 2 = 반드시 떨어뜨림, 1 = 확인 필요. 널리 알려진 혼합 위험만 담았다 */
const MIX=[['acid','hypo','섞이면 독성 염소 가스가 나옵니다.',2],['oxacid','hypo','섞이면 독성 염소 가스가 나옵니다.',2],['acid','base','섞이면 심하게 열이 나고 튈 수 있습니다.',2],['oxacid','base','섞이면 심하게 열이 나고 튈 수 있습니다.',2],
  ['acid','cyan','섞이면 치명적인 독성 가스가 나올 수 있습니다.',2],['oxacid','cyan','섞이면 치명적인 독성 가스가 나올 수 있습니다.',2],['hypo','nh3','섞이면 독성 클로라민 가스가 나옵니다.',2],
  ['hypo','org','격렬하게 반응하거나 독성 물질이 생길 수 있습니다.',2],['oxid','org','불이 나거나 폭발할 수 있습니다.',2],['oxacid','org','심하게 열이 나거나 불이 날 수 있습니다.',2],['oxid','cyan','격렬하게 반응할 수 있습니다.',2],['hypo','cyan','격렬하게 반응하거나 독성 가스가 나올 수 있습니다.',2],
  ['acid','metal','금속이 녹으며 불붙는 수소 가스가 나올 수 있습니다.',2],['oxacid','metal','금속이 녹으며 불붙거나 해로운 가스가 나올 수 있습니다.',2],['base','metal','알루미늄·아연 등과 닿으면 수소 가스가 나올 수 있습니다.',1],['hypo','metal','분해되어 산소가 나오고 용기 압력이 오를 수 있습니다.',1],['oxid','metal','금속 가루와 섞이면 불이 날 수 있습니다.',2],
  ['acid','oxid','종류에 따라 독성 가스가 나오거나 폭발할 수 있습니다.',1],['oxacid','oxid','종류에 따라 폭발할 수 있습니다.',2],['hypo','oxid','종류에 따라 산소가 급격히 나올 수 있습니다.',1],['base','oxid','종류에 따라 빠르게 분해될 수 있습니다.',1],['acid','nh3','섞이면 열과 자극성 연기가 납니다.',1],['oxacid','nh3','섞이면 심하게 열이 납니다.',2],['acid','oxacid','섞이면 열과 자극성 가스가 날 수 있습니다.',1],['base','org','종류에 따라 열이 나거나 반응할 수 있습니다.',1]];
/* MSDS 10번 '피해야 할 물질'에 상대 성질이 적혀 있는지 본다 */
const SAY={acid:/(^|[\s,·(/])(강|무기)?산(류|성\s?물질|성)?(?=$|[\s,·.)/])/m,base:/염기|알칼리/,hypo:/차아염소산|산화제|산화성/,oxid:/산화제|산화성/,org:/유기물|가연성|인화성|환원성/,metal:/금속/,nh3:/암모니아|아민/,cyan:/시안|황화/};SAY.oxacid=SAY.acid;
const spot=r=>String(r.place||'').replace(/\s+/g,'').toLowerCase();
function clash(a,b){
  if(!a.kind||!b.kind||a.kind==='other'&&b.kind==='other')return null;
  const m=MIX.find(x=>x[0]===a.kind&&x[1]===b.kind||x[1]===a.kind&&x[0]===b.kind);
  const doc=[[a,b],[b,a]].filter(([x,y])=>y.kind!==x.kind&&SAY[y.kind]&&SAY[y.kind].test((x.safe&&x.safe.avoid)||'')).map(([x])=>x.name);
  if(!m&&!doc.length)return null;
  return{a,b,lv:m?m[3]:1,why:m?m[2]:'MSDS에 피해야 할 물질로 적혀 있습니다.',doc};
}
const clashOf=(r,list)=>(list||itemsOf(r.site)).filter(x=>x!==r&&x.id!==r.id).map(x=>clash(r,x)).filter(Boolean).sort((p,q)=>q.lv-p.lv);
const nearClash=r=>spot(r)?clashOf(r).filter(c=>spot(c.a)===spot(c.b)):[];
const lvChip=l=>l===2?'<span class="chip stop">떨어뜨려 보관</span>':'<span class="chip view">확인 필요</span>';
function mixHint(){
  const e=$('#mixhint'),f=D.querySelector('form');if(!e||!f.elements.place)return;
  const t={id:f.dataset.id||'',site:S.site,name:f.elements.name?f.elements.name.value||'이 시약':f.dataset.name,place:f.elements.place.value,kind:f.elements.kind?f.elements.kind.value:f.dataset.kind,safe:{avoid:f.elements.s_avoid?f.elements.s_avoid.value:''}};
  const c=nearClash(t);e.hidden=!c.length;e.innerHTML=c.length?`<b>이 위치에 함께 두면 안 되거나 확인이 필요한 약품이 있습니다.</b><br>${c.map(x=>`${esc(x.b.name)}: ${esc(x.why)}`).join('<br>')}`:'';
}
