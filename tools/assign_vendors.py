"""dataset/msds_dataset.csv 에 판매 업체(vendor) 열을 채운다. 시약 하나에 업체 하나만 지정한다.
업체를 바꾸려면 아래 표를 고친 뒤 실행하거나, CSV의 vendor 열을 직접 고친 뒤 tools/build_chemicals.py 를 실행한다.
실행: 프로젝트 폴더에서  uv run --no-project python tools/assign_vendors.py
"""
import csv, html, re

CSV = 'dataset/msds_dataset.csv'
DEFAULT = '덕산약품공업(주)'  # 그 밖의 시약 (유기 화합물, 기체 등)
BY_VENDOR = {
    '피케이씨(주)': ['수산화나트륨', '차아염소산 나트륨'],
    '고려아연(주)': ['황산', '납', '수은'],
    'LS MM(주)': ['황산 제II구리'],
    '머크(시그마알드리치)': ['페놀'],
    # HPLC·분석용 용매
    '대정화금(주)': ['에탄올', '메틸 알코올', '이소프로필 알코올', '아세톤', '아세토니트릴', '헥산', '헵탄', '톨루엔', '크실렌',
                 '테트라하이드로푸란', '디클로로메탄', '초산 에틸', '디에틸 에테르', '시클로헥산', '메틸 에틸 케톤',
                 '메틸 이소부틸 케톤', '노말-프로필 알콜', 'n-부틸알코올', '펜탄', '트리클로로메탄', '다이메틸 설폭사이드',
                 '디메틸포름아미드', '1-메틸-2-피롤리디논', '1,4-디옥산'],
    # 무기 산·염류, 질소·인 측정용 시약
    '삼전순약공업(주)': ['질산', '인산', '질산나트륨', '질산칼륨', '질산 은', '탄산 나트륨', '이탄산 나트륨', '염화 나트륨', '염화칼륨',
                    '염화 칼슘', '염화 마그네슘', '황산 마그네슘', '황산 나트륨', '과망간산칼륨', '과산화수소', '옥살산', '초산',
                    '개미산', '시트르산', '암모니아', '염화수소', '불화수소', '트리플루오로아세트 산', 'Potassium dichromate',
                    '수산화 칼슘', '수산화 칼륨'],
}
VENDOR_OF = {n: v for v, ns in BY_VENDOR.items() for n in ns}


def clean(raw):
    n = re.sub(r'\s+', ' ', html.unescape(raw)).strip()
    m = re.match(r"^(.*[가-힣].*?)\s*\(([A-Za-z0-9 ,.'-]+)\)\s*$", n)
    return m.group(1).strip() if m else n


rows = list(csv.reader(open(CSV, encoding='utf-8-sig', newline='')))
head = rows[0]
if 'vendor' not in head:
    head.append('vendor')
vi, ni = head.index('vendor'), head.index('name')
unused = set(VENDOR_OF)
for r in rows[1:]:
    while len(r) < len(head):
        r.append('')
    n = clean(r[ni])
    unused.discard(n)
    r[vi] = VENDOR_OF.get(n, DEFAULT)
assert not unused, f'CSV에 없는 이름: {unused}'
with open(CSV, 'w', encoding='utf-8-sig', newline='') as f:
    csv.writer(f, lineterminator='\n').writerows(rows)
from collections import Counter
print(Counter(r[vi] for r in rows[1:]))
