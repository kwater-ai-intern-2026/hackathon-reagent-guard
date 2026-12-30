# Reagent Guard (시연용)

시약·MSDS 통합 안전관리 시연 앱. HTML, CSS, JS만 쓰며 빌드가 필요 없다. `index.html`을 열면 된다.

## 구조

```
index.html              뼈대 (시작/로그인/앱 영역, CSS·JS 연결)
assets/
  css/                  fonts → base → layout → dialog → start → components
                        → msds-reader → login → home → interaction → admin → combo → theme (이 순서로 불러온다. theme은 어두운 배경 테마)
  fonts/                Pretendard 등 글꼴 파일
  img/                  MSDS Partner 로고·아이콘(SVG)
  vendor/pdfjs.js       PDF 읽기 라이브러리
  THIRD-PARTY-LICENSES.txt
data/
  seed.js               시연 시작 자료 (사업장, 시약, 변경 기록)
  msds-docs.js          시연용 MSDS 원본 PDF (base64)
  pdf-cmaps.js          PDF 한글 글꼴 맵
js/                     위에서 아래 순서로 불러온다 (index.html 참고)
  lib/msds-reader.js    MSDS PDF 해석
  api.js                서버 대신 쓰는 시연용 API (계정, 구입 요청, 발령)
  common.js             공통 함수, 상태 S
  store.js              자료 저장·동기화
  views.js              사업장 화면
  lib/mixing.js         함께 두면 안 되는 약품
  lib/stock.js          남은 양·발주 시기 계산
  dialogs.js            창, 버튼 동작(ACT), 발주 요청
  msds-viewer.js        MSDS 원본 보기·대조
  admin.js              관리자 화면, 구입 요청 화면
  lib/combo.js          공통 콤보박스 (사업장 검색, 선택 상자 → 검색·키보드 목록으로 바꿈)
  lib/chem-picker.js    구입 요청의 시약명 고르기·판매 업체 후보
  main.js               클릭·입력 처리, 시작
```

- 스크립트는 모듈이 아닌 일반 `<script>`라서 파일을 더블클릭해도 열린다. 전역 변수를 함께 쓰므로 **불러오는 순서를 바꾸지 마세요.**
- 시연 계정: 아이디는 사번, 비밀번호는 `js/api.js`의 `PW`. 시연용이며 실제 인증이 아니다.
- 시연 자료는 창 안에만 저장되고 새로 고치면 처음으로 돌아간다.

## 그 밖의 폴더

```
docs/plan.html          MVP 기획안
docs/archive/           이전 버전 HTML·zip (참고용, 앱에서 쓰지 않음)
tools/msds/             MSDS 공공 API에서 CSV를 만드는 파이썬 (msds_pipeline.py)와 샘플 PDF
dataset/                분석용 자료 (msds_dataset.csv, 전국 사업장 목록 PDF)
dataset/chemical_vendors.csv  시약별 판매 업체 후보 2~3곳 (vendor_1이 대표). 엑셀로 고친 뒤 build_chemicals.py 실행
tools/build_chemicals.py      두 CSV로 data/chemicals.js 를 만든다 (구입 요청 화면의 시약·업체 목록)
tools/sync_seed_chem.py       시연 자료(data/seed.js, js/api.js)의 신호어·업체·위험성·독성·소화·폐기 값을 CSV에 맞춘다
```

## Vercel 배포 (여러 사람이 같은 자료를 보려면)

자료를 브라우저에만 저장하면 사람마다 따로 보입니다. Vercel에서 서버 저장소를 연결해야 합니다.

1. Vercel 프로젝트 > **Storage** > **Create / Connect Database** > Marketplace의 **Upstash Redis**(무료 요금제 가능)를 만들어 이 프로젝트에 연결한다.
   연결하면 `KV_REST_API_URL`, `KV_REST_API_TOKEN` 환경 변수가 자동으로 들어간다.
2. **Redeploy** 한다 (환경 변수는 다시 배포해야 적용된다).
3. 확인: `https://<배포 주소>/api/db?since=-1` 을 열어 `{"ok":true,...}` 가 나오면 연결된 것이다.
   `{"error":"nostore"}` 이면 아직 연결되지 않은 것이다 (이때 앱은 그 브라우저에만 저장하고 로그인 후 안내를 띄운다).

- `api/db.js`가 서버 함수다. 자료 전체를 Redis에 한 덩어리로 저장하고, 두 사람이 동시에 저장하면 나중 사람이 최신 자료로 다시 시도한다.
- 서버가 없을 때(파일로 열기, `python -m http.server`)는 자동으로 브라우저 저장(`localStorage`)으로 동작한다.
- 시연용이라 `/api/db`에는 인증이 없다. 실제 업무 자료를 넣지 마세요.
- 자료 모양을 바꿀 때는 `js/api.js`의 `DATA_KEY`와 `api/db.js`의 키 숫자를 함께 올린다 (옛 저장 자료를 버린다).
