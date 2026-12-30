/* ===== 판매 업체: 시약 이름으로 업체 후보를 찾는다 (자료: data/chemicals.js ← dataset/chemical_vendors.csv) ===== */
const vKey=s=>String(s||'').replace(/\s+/g,'');
let vMap=null;
/* '황산 98%', '페놀 표준물질', '차아염소산나트륨 12%'처럼 농도·종류가 붙은 이름도 같은 시약으로 본다 */
function chemFor(name){
  if(!vMap){vMap=new Map();(window.CHEM_DB||[]).forEach(c=>vMap.set(vKey(c.n),c))}
  const n=String(name||'').trim();if(!n)return null;
  const base=n.replace(/\([^)]*\)/g,' ').replace(/\s*[\d.]+\s*(%|ppm)?\s*$/,'').replace(/\s*(표준물질|표준액|용액|수용액)\s*$/,'').trim();
  return vMap.get(vKey(n))||vMap.get(vKey(base))||null;
}
/* 대표 업체 (처음 자료와 이미 등록된 시약에 쓴다) */
function vendorFor(name){const c=chemFor(name);return c?c.v[0]:''}
/* 업체 후보 2~3곳. 목록에 없는 시약은 이름에 따라 정해진 3곳 (같은 이름이면 늘 같은 후보) */
function vendorsFor(name){
  const c=chemFor(name);if(c)return c.v.slice();
  const L=window.VENDORS||[];if(!L.length||!String(name||'').trim())return[];
  let h=0;for(const ch of String(name))h=(h*31+ch.charCodeAt(0))>>>0;
  return[0,1,2].map(i=>L[(h+i*3)%L.length]).filter((v,i,a)=>a.indexOf(v)===i);
}
function makerFor(name){return vendorsFor(name)[0]||''}
