# Reagent Guard (시연용)

시약·MSDS 통합 안전관리 시연 앱. HTML, CSS, JS만 쓰며 빌드가 필요 없다. `index.html`을 열면 된다.

## 구조

```
index.html              뼈대 (시작/로그인/앱 영역, CSS·JS 연결)
assets/
  css/                  fonts → base → layout → dialog → start → components
                        → msds-reader → login → home → interaction → admin (이 순서로 불러온다)
  fonts/                Pretendard 등 글꼴 파일
  img/                  로고, 시작 화면 그림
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
```
