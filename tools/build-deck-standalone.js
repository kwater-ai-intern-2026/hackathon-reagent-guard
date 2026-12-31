/* 발표 덱 단일 파일 만들기: docs/presentation.html의 사진·글꼴을 HTML 안에 넣는다
   사용: node tools/build-deck-standalone.js  →  docs/presentation-standalone.html (파일 하나로 열림) */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const srcFile = path.join(root, 'docs', 'presentation.html');
const outFile = path.join(root, 'docs', 'presentation-standalone.html');
const mime = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff' };

let h = fs.readFileSync(srcFile, 'utf8');
const seen = new Set();
const count = { img: 0, font: 0 };

function dataUri(rel) {
  const f = path.join(root, 'docs', rel);
  if (!fs.existsSync(f)) throw new Error('없는 파일: ' + rel);
  const ext = path.extname(f).toLowerCase();
  return 'data:' + (mime[ext] || 'application/octet-stream') + ';base64,' + fs.readFileSync(f).toString('base64');
}

// 사진·아이콘: src="img/present/..." , href="img/present/..." (파비콘)
h = h.replace(/(src|href)="(img\/present\/[^"]+)"/g, (m, attr, rel) => {
  if (!seen.has(rel)) { seen.add(rel); count.img++; }
  return attr + '="' + dataUri(rel) + '"';
});

// 글꼴: url(fonts/Pretendard-400.woff2)
h = h.replace(/url\("?(fonts\/[^")]+)"?\)/g, (m, rel) => {
  if (!seen.has(rel)) { seen.add(rel); count.font++; }
  return 'url("' + dataUri(rel) + '")';
});

fs.writeFileSync(outFile, h);
console.log('wrote', path.relative(root, outFile), (fs.statSync(outFile).size / 1024).toFixed(0) + ' KB', '· 사진', count.img, '· 글꼴', count.font);
const left = [...h.matchAll(/(?:src|href)="(?!data:|#|https?:|\.\.\/|index\.html)([^"]+)"|url\(["']?(?!data:)([^"')]+)/g)].map(m => m[1] || m[2]);
if (left.length) console.log('남은 외부 참조:', left.join(', '));
else console.log('외부 참조 없음 (파일 하나로 열림)');
