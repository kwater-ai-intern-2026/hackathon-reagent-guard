/* ===== 판매 업체: 시약 이름으로 업체를 찾는다 (자료: data/chemicals.js ← dataset/msds_dataset.csv의 vendor 열) ===== */
const vKey=s=>String(s||'').replace(/\s+/g,'');
let vMap=null;
/* '황산 98%', '페놀 표준물질', '차아염소산나트륨 12%'처럼 농도·종류가 붙은 이름도 같은 시약으로 본다 */
function vendorFor(name){
  if(!vMap){vMap=new Map();(window.CHEM_DB||[]).forEach(c=>vMap.set(vKey(c.n),c.v))}
  const n=String(name||'').trim();if(!n)return'';
  const base=n.replace(/\([^)]*\)/g,' ').replace(/\s*[\d.]+\s*(%|ppm)?\s*$/,'').replace(/\s*(표준물질|표준액|용액|수용액)\s*$/,'').trim();
  return vMap.get(vKey(n))||vMap.get(vKey(base))||'';
}
/* 목록에 없는 시약은 이름에 따라 정해진 업체 하나를 쓴다 (같은 이름이면 늘 같은 업체) */
function makerFor(name){
  const v=vendorFor(name);if(v)return v;
  const L=window.VENDORS||[];let h=0;for(const ch of String(name))h=(h*31+ch.charCodeAt(0))>>>0;return L.length?L[h%L.length]:'';
}
