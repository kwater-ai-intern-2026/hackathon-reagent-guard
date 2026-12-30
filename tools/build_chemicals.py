"""dataset/msds_dataset.csv 로 data/chemicals.js 를 만든다 (구입 요청 화면의 시약 목록과 판매 업체).
CSV의 vendor 열은 tools/assign_vendors.py 가 채운다.
실행: 프로젝트 폴더에서  uv run --no-project python tools/build_chemicals.py
"""
import csv, html, json, re

# CSV에 없는 시약의 판매 업체 (시약 이름이 같거나 같은 이름으로 시작하면 이 업체를 쓴다)
EXTRA = {
    '폴리염화알루미늄': '미주엔비켐(주)',
    '폴리염화알루미늄 17%': '금성이엔씨(주)',
    '염산': '삼전순약공업(주)',  # CSV의 '염화수소'와 같은 물질
}

rows = list(csv.DictReader(open('dataset/msds_dataset.csv', encoding='utf-8-sig')))
out, seen = [], set()
for r in rows:
    n = re.sub(r'\s+', ' ', html.unescape(r['name'])).strip()
    m = re.match(r"^(.*[가-힣].*?)\s*\(([A-Za-z0-9 ,.'-]+)\)\s*$", n)  # '염화 칼슘(CALCIUM CHLORIDE)' -> '염화 칼슘'
    if m:
        n = m.group(1).strip()
    if n in seen:
        continue
    seen.add(n)
    out.append({'n': n, 'c': r['cas'], 's': r['signal_word'], 'v': r['vendor']})
for n, v in EXTRA.items():
    out.append({'n': n, 'c': '', 's': '', 'v': v})
vendors = sorted({o['v'] for o in out})
js = ('/* dataset/msds_dataset.csv 에서 만든 시약 목록 (n 이름, c CAS 번호, s 신호어, v 판매 업체). 다시 만들려면 tools/build_chemicals.py */\n'
      'window.CHEM_DB=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('},{', '},\n{') + ';\n'
      '/* 판매 업체 목록 */\nwindow.VENDORS=' + json.dumps(vendors, ensure_ascii=False) + ';\n')
open('data/chemicals.js', 'w', encoding='utf-8', newline='\n').write(js)
print(len(out), '시약,', len(vendors), '업체')
