"""시연 자료(data/seed.js, js/api.js)의 시약 정보를 dataset CSV 값으로 맞춘다.
손으로 적어 둔 값이 CSV와 어긋나지 않게, CSV가 확정해 주는 사실값만 가져온다.
- 신호어            ← msds_dataset.csv signal_word
- 제조·판매 업체     ← chemical_vendors.csv vendor_1 (구입 요청 화면의 '대표' 업체와 같은 값)
- 위험성            ← h_codes (H문구를 한국어 문장으로)
- 독성·부식성 분류   ← ghs_class_kr
- 인화점            ← flash_c / flash_raw (CSV에 있을 때만)
- 불이 났을 때       ← extinguisher
- 폐기              ← waste_law (지정폐기물이면 앞에 적는다)
CSV에 없는 값(보호구, 응급처치 문구, 쏟았을 때 등)은 건드리지 않는다.
실행: 프로젝트 폴더에서  uv run --no-project python tools/sync_seed_chem.py   (여러 번 실행해도 결과가 같다)
"""
import csv, json, re, sys

# 시연 자료의 시약 이름 → (MSDS CSV의 CAS, 업체 CSV의 이름, 안전 정보를 CSV로 바꿀 것인가)
# 염산 35%는 CSV가 '무수 염화수소(가스)' 자료라서 용액 제품에는 H280·H301·H331이 맞지 않는다 → 안전 정보는 두고 업체만 맞춘다
MAP = {
    '염산 35%':             (None,        '염산',                 False),
    '황산 98%':             ('7664-93-9', '황산',                 True),
    '수산화나트륨 50%':     ('1310-73-2', '수산화나트륨',         True),
    '차아염소산나트륨 12%': ('7681-52-9', '차아염소산 나트륨',    True),
    '페놀 표준물질':        ('108-95-2',  '페놀',                 True),
    '폴리염화알루미늄 17%': (None,        '폴리염화알루미늄 17%', False),  # MSDS CSV에 없는 시약
}
# 용기·제품 특성상 CSV 소화 문구에 덧붙이는 주의 (손으로 적어 둔 값 중 CSV에 없지만 필요한 것)
FIRE_EXTRA = {'황산 98%': ' 용기 안에 물이 들어가지 않게 한다.', '차아염소산나트륨 12%': ' 용기는 물을 뿌려 식힌다.'}
# H문구에 없지만 안전에 중요해 남겨 두는 경고 (근거를 함께 적는다)
HAZARD_EXTRA = {
    '차아염소산나트륨 12%': ' 산과 섞이면 독성 염소 가스가 나옴.',   # CSV eu_class_raw 의 R31 (산과 접촉하면 유독한 가스 발생)
    '황산 98%': ' 물과 만나면 심하게 열이 남.',                        # 손으로 적어 둔 기존 값 (일반 취급 주의, CSV에는 없음)
}
# 공식 H문구(KOSHA·GHS 한국어판) 중 이 시연 자료에 쓰이는 것
H = {
    'H290': '금속을 부식시킬 수 있음', 'H301': '삼키면 독성', 'H311': '피부와 접촉하면 독성', 'H312': '피부와 접촉하면 유해함',
    'H314': '피부에 심한 화상과 눈 손상을 일으킴', 'H318': '눈에 심한 손상을 일으킴', 'H330': '흡입하면 치명적',
    'H335': '호흡기 자극을 일으킬 수 있음', 'H341': '유전적인 결함을 일으킬 것으로 의심됨', 'H350': '암을 일으킬 수 있음',
    'H360': '태아 또는 생식능력에 손상을 일으킬 수 있음', 'H373': '장기간 또는 반복 노출되면 장기에 손상을 일으킬 수 있음',
    'H400': '수생생물에 매우 유독함', 'H410': '장기적인 영향에 의해 수생생물에 매우 유독함', 'H411': '장기적인 영향에 의해 수생생물에 유독함',
}

def rd(p):
    return open(p, encoding='utf-8-sig', newline='').read()

# 번호·최신 개정일은 안전 정보를 바꾸지 않는 시약도 CSV의 같은 CAS 문서에서 가져온다
NUM_CAS = {'염산 35%': '7647-01-0', '폴리염화알루미늄 17%': '1327-41-9'}

msds = {r['cas']: r for r in csv.DictReader(rd('dataset/msds_dataset.csv').splitlines(True))}
vend = {r['name']: r for r in csv.DictReader(rd('dataset/chemical_vendors.csv').splitlines(True))}
OLD_MAKER = {}  # 이름 → 바뀌기 전 업체 (js/api.js 의 글자 바꾸기에 쓴다)

def new_safe(name, r, s):
    s = dict(s)
    codes = [c for c in r['h_codes'].split(';') if c]
    missing = [c for c in codes if c not in H]
    assert not missing, (name, '모르는 H문구', missing)
    if 'H314' in codes and 'H318' in codes:
        codes.remove('H318')   # H314(피부 화상과 눈 손상)에 눈 손상이 이미 들어 있다
    s['hazard'] = '. '.join(H[c] for c in codes) + '.' + HAZARD_EXTRA.get(name, '')
    s['tox'] = ' / '.join(c.replace(' : ', ' ') for c in r['ghs_class_kr'].split(' | '))
    if r['flash_c']:
        s['flash'] = f"인화점 {r['flash_raw']}. 폭발 한계: [원본 확인 필요]"
    ex = [t.strip() for t in r['extinguisher'].split(' | ') if t.strip()]
    m = re.search(r'소화시 (.+?)를? 사용할 것', ex[0]) if ex else None
    if m:
        s['fire'] = m.group(1).replace('알콜 포말', '알코올 포말') + '를 쓴다.'
        if len(ex) > 1 and '건조한 모래' in ex[1]:
            s['fire'] += ' 질식소화에는 건조한 모래나 흙을 쓴다.'
        s['fire'] += FIRE_EXTRA.get(name, '')
    if r['waste_law'] == '지정폐기물':
        s['waste'] = re.sub(r'^지정폐기물입니다\.\s*', '', s['waste'])
        s['waste'] = '지정폐기물입니다. ' + s['waste']
    return s

p = open('data/seed.js', encoding='utf-8', newline='').read()
a, b = p.index('{'), p.rindex('}') + 1
head, data, tail = p[:a], json.loads(p[a:b]), p[b:]
assert json.dumps(data, ensure_ascii=False, indent=1) == p[a:b].replace('\r\n', '\n'), '다시 쓰기 형식이 원본과 달라 중단'

log = []
for it in data['seed']['items']:
    cas, vname, safe_too = MAP[it['name']]
    v = vend[vname]['vendor_1']
    ch = []
    if it['maker'] != v:
        OLD_MAKER[it['name']] = it['maker']; ch.append(f"maker {it['maker']} → {v}"); it['maker'] = v
    if cas:
        r = msds[cas]
        if it['signal'] != r['signal_word']:
            ch.append(f"signal {it['signal']} → {r['signal_word']}"); it['signal'] = r['signal_word']
        if safe_too:
            ns = new_safe(it['name'], r, it['safe'])
            for k in ns:
                if ns[k] != it['safe'][k]:
                    ch.append(f'safe.{k}');
            it['safe'] = ns
    ref = msds[cas or NUM_CAS[it['name']]]
    if it['no'] != ref['chem_id']:
        ch.append(f"no {it['no'] or '없음'} → {ref['chem_id']}"); it['no'] = ref['chem_id']
    if it.get('latest') != ref['last_date']:
        ch.append(f"latest → {ref['last_date']}")
    if it['st'] == 'new' and it['rev'] != ref['last_date']:
        ch.append(f"rev {it['rev']} → {ref['last_date']}"); it['rev'] = ref['last_date']
    it2 = {}
    for k, v in it.items():
        if k != 'latest':
            it2[k] = v
        if k == 'rev':
            it2['latest'] = ref['last_date']   # KOSHA 최신 개정일. 옛 자료는 rev(보유 개정일)가 이보다 오래된 상태
    it.clear(); it.update(it2)
    log.append((it['id'], it['name'], ch))

open('data/seed.js', 'w', encoding='utf-8', newline='\n').write(head + json.dumps(data, ensure_ascii=False, indent=1) + tail)

# js/api.js 에 박혀 있는 구입 이력·요청의 업체 이름
api = open('js/api.js', encoding='utf-8', newline='').read()
n = 0
for name, old in OLD_MAKER.items():
    new = data['seed']['items'][[i['name'] for i in data['seed']['items']].index(name)]['maker']
    api, k = re.subn(r"('%s',')%s(')" % (re.escape(name), re.escape(old)), r'\g<1>%s\g<2>' % new, api)
    n += k
open('js/api.js', 'w', encoding='utf-8', newline='').write(api)

for i, nm, ch in log:
    print(i, nm, '|', '; '.join(ch) or '변경 없음')
print('js/api.js 업체명 바꾼 곳:', n)
