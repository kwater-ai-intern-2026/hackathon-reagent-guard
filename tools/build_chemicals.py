"""data/chemicals.js 를 만든다 (구입 요청 화면의 시약 목록과 판매 업체 후보).
- 시약 이름·CAS·신호어: dataset/msds_dataset.csv
- 판매 업체 후보(시약마다 2~3곳, 앞이 대표): dataset/chemical_vendors.csv  ← 업체를 바꾸려면 이 CSV를 고친다
실행: 프로젝트 폴더에서  uv run --no-project python tools/build_chemicals.py
"""
import csv, html, json, re

# 업체 CSV에만 있고 MSDS 자료에는 없는 시약은 CAS·신호어 없이 목록에 넣는다
vend = {}
for r in csv.DictReader(open('dataset/chemical_vendors.csv', encoding='utf-8-sig', newline='')):
    vs = [r[k].strip() for k in ('vendor_1', 'vendor_2', 'vendor_3') if r[k].strip()]
    assert 2 <= len(vs) <= 3 and len(set(vs)) == len(vs), (r['name'], vs)
    vend[r['name'].strip()] = vs

out, seen = [], set()
for r in csv.DictReader(open('dataset/msds_dataset.csv', encoding='utf-8-sig')):
    n = re.sub(r'\s+', ' ', html.unescape(r['name'])).strip()
    m = re.match(r"^(.*[가-힣].*?)\s*\(([A-Za-z0-9 ,.'-]+)\)\s*$", n)  # '염화 칼슘(CALCIUM CHLORIDE)' -> '염화 칼슘'
    if m:
        n = m.group(1).strip()
    if n in seen:
        continue
    seen.add(n)
    assert n in vend, '업체 CSV에 없는 시약: ' + n
    out.append({'n': n, 'c': r['cas'], 's': r['signal_word'], 'v': vend[n]})
for n, vs in vend.items():
    if n not in seen:
        out.append({'n': n, 'c': '', 's': '', 'v': vs})
vendors = sorted({v for o in out for v in o['v']})
js = ('/* 시약 목록 (n 이름, c CAS 번호, s 신호어, v 판매 업체 후보 2~3곳, 앞이 대표). dataset/msds_dataset.csv + dataset/chemical_vendors.csv 에서 만듦. 다시 만들려면 tools/build_chemicals.py */\n'
      'window.CHEM_DB=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('},{', '},\n{') + ';\n'
      '/* 판매 업체 목록 */\nwindow.VENDORS=' + json.dumps(vendors, ensure_ascii=False) + ';\n')
open('data/chemicals.js', 'w', encoding='utf-8', newline='\n').write(js)
print(len(out), '시약,', len(vendors), '업체')
