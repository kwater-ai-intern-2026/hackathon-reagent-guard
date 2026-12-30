"""시약마다 판매 업체 후보 2~3곳을 정해 dataset/chemical_vendors.csv 를 처음 만든다.
- vendor_1 은 지금까지 쓰던 대표 업체(msds_dataset.csv 의 vendor 열)이고, 나머지는 시약 종류에 맞는 후보다.
- 이 스크립트는 처음 한 번만 쓴다. 만든 뒤에는 CSV를 엑셀 등으로 직접 고치고 tools/build_chemicals.py 를 실행한다.
  (이 스크립트를 다시 실행하면 직접 고친 내용이 덮어써진다.)
- 업체 연결은 시연용 가상 설정이며 실제 거래 관계가 아니다.
실행: 프로젝트 폴더에서  uv run --no-project python tools/make_vendor_csv.py
"""
import csv, html, re, zlib

SRC, OUT = 'dataset/msds_dataset.csv', 'dataset/chemical_vendors.csv'
DK, DJ, SJ, PKC = '덕산약품공업(주)', '대정화금(주)', '삼전순약공업(주)', '피케이씨(주)'
KZ, LS, MERCK, MJ, KS = '고려아연(주)', 'LS MM(주)', '머크(시그마알드리치)', '미주엔비켐(주)', '금성이엔씨(주)'
OCI, HS, WAKO, TCI = '오씨아이(주)', '한솔케미칼(주)', '후지필름 와코(Wako)', 'TCI(도쿄화성공업)'

# 대표 업체별로 고르는 후보 (앞에서부터 돌려 가며 쓴다)
POOL = {
    PKC: [OCI, SJ, DK], KZ: [SJ, DK, MERCK], LS: [SJ, DK, DJ], MERCK: [DK, WAKO, TCI],
    DJ: [DK, MERCK, WAKO], SJ: [DK, DJ, WAKO], DK: [MERCK, TCI, WAKO, DJ],
}
SPECIAL = {'과산화수소': [HS, DK, DJ], '수산화나트륨': [OCI, DK, SJ]}  # 이 시약은 이 후보를 먼저 쓴다
# CSV에 없는 시약: 이름 -> 업체 후보 전체 (앞이 대표)
EXTRA = {
    '폴리염화알루미늄': [MJ, KS],
    '폴리염화알루미늄 17%': [KS, MJ],
    '염산': [SJ, DK, DJ],
}

def clean(raw):
    n = re.sub(r'\s+', ' ', html.unescape(raw)).strip()
    m = re.match(r"^(.*[가-힣].*?)\s*\(([A-Za-z0-9 ,.'-]+)\)\s*$", n)
    return m.group(1).strip() if m else n

def pick(name, primary):
    pool = [v for v in SPECIAL.get(name, []) + POOL[primary] if v != primary]
    pool = list(dict.fromkeys(pool))
    k = 1 + zlib.crc32(name.encode()) % 2          # 후보를 1~2곳 더 붙여 모두 2~3곳으로 만든다
    s = 0 if name in SPECIAL else zlib.crc32(name.encode()[::-1]) % len(pool)
    pick_ = [pool[(s + i) % len(pool)] for i in range(len(pool))] if name not in SPECIAL else pool
    return [primary] + pick_[:k]

rows, seen = [], set()
for r in csv.DictReader(open(SRC, encoding='utf-8-sig', newline='')):
    n = clean(r['name'])
    if n in seen:
        continue
    seen.add(n)
    rows.append((r['cas'], n, pick(n, r['vendor'])))
for n, vs in EXTRA.items():
    rows.append(('', n, vs))

with open(OUT, 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.writer(f)
    w.writerow(['cas', 'name', 'vendor_1', 'vendor_2', 'vendor_3'])
    for cas, n, vs in rows:
        w.writerow([cas, n] + vs + [''] * (3 - len(vs)))
print(len(rows), '시약 →', OUT)
