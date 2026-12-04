# 스펙모아.zip

자격증 중심 관리에서 학력·어학·프로젝트·경력 등 전체 스펙 관리로 확장 중인 Android 프로토타입입니다.

## 프로젝트 구성

```text
ui/       Flutter 앱: 내 스펙 / 타이머 / 탐색 / 마이
server/   NestJS API, TypeORM, PostgreSQL
docs/     요구사항, 디자인, API 계약, 배포 및 검증 기록
```

서버는 Render, 데이터베이스는 Supabase PostgreSQL을 사용합니다. 앱은 HTTPS API로 서버에 연결하며 DB 비밀번호와 외부 API 키를 포함하지 않습니다.

## 업데이트 기록

### v0.2.3 (Android 빌드 7, 클라우드 발표용 · 2026-12-04)

- 앱 기본 API를 기존 Render 주소로 전환하고 PC·USB가 필요 없는 APK를 빌드·설치했습니다.
- 개인 Gemini 추천에 별도 클라우드 활성 설정을 추가했습니다. 외부 전송 동의·로그인·사용자별 근거 검사·호출 제한은 유지합니다.
- Gemini가 인용 원문을 복사하는 대신 서버가 제공한 근거 ID를 선택하도록 변경했습니다. 서버가 원문 인용을 연결해 검사하며, 잘못된 응답을 성공한 0건으로 캐시하지 않습니다.
- Supabase public 백업과 로컬 복원 검증 완료. 기존 행을 보존하고 발표 계정 3개·presentation 공고 40개를 추가했습니다. 새 스키마 변경은 없습니다.
- 기존 무료 Render 서비스에 최신 서버가 배포됐으며 Gemini 모델은 `gemini-3.1-flash-lite`로 명시 설정했습니다. Google 공급자의 일시 오류는 빈 성공으로 바꾸지 않고 안내합니다.
- 서버 81개·Flutter 139개 테스트, 정적 분석 및 APK 빌드 통과. [0.2.3 배포 기록](docs/prototype_release_v0.2.3.md).
- 최종 모델에서 A/B/C 실제 클라우드 추천과 캐시·사용자별 근거 검사 모두 확인했습니다. S24에서도 USB 포트 연결 없이 추천 3건 표시를 확인했습니다.

### v0.2.2 (Android 빌드 6, 로컬 발표용)

- 탐색 기본 목록을 전체 공고·최신순으로 변경했습니다. 발표 공고 40개를 한 번에 조회하며 추천순·Gemini 추천은 별도로 유지합니다.
- 내 스펙 상단, 8종 스펙 등록/수정 제목, 스펙 선택 화면의 단계 표시를 한글로 변경했습니다.
- 저장한 스펙을 사용하는 Gemini 기능까지 포함한 APK입니다. API 주소는 `http://127.0.0.1:3102`이며 PC 서버 실행과 USB `adb reverse tcp:3102 tcp:3102`가 필요합니다. 기존 Render 서버에 연결하는 공개 배포본이 아닙니다.
- [시스템 구조 이미지](docs/system_architecture.png)와 [추천 처리 이미지](docs/recommendation_flow.png)를 실제 코드 기준으로 갱신했습니다. 서버 점수 계산과 Gemini의 별도 추천 순서를 구분합니다.
- [빌드·설치 기록](docs/prototype_release_v0.2.2.md).
- Flutter 139개 테스트·정적 분석·release 빌드 통과. Galaxy S24에 0.2.2 업데이트 설치 후 가상 A 계정 로그인, 전체 공고 40건과 한글 제목 확인 완료.

## 시스템 구조

![시스템 구조](docs/system_architecture.png)

![추천 처리](docs/recommendation_flow.png)

## 이전 개발 기록

### 개인 스펙 Gemini 추천 연결 (2026-12-01, 로컬 발표용)

- 실제 저장한 사용자 스펙과 고정 가상 공고 40개를 Gemini가 비교해 최대 3개와 인용 근거를 반환합니다. 사전 지정 A/B/C 유형으로 분기하지 않습니다.
- 기존 탐색 AI 영역을 재사용했습니다. 생성 버튼 → 외부 전송 동의 후 호출하며, 일반 목록 조회는 토큰을 사용하지 않습니다.
- 인용 원문·스펙/공고 ID를 검사해 근거 없는 결과를 버리고, 스펙 수정·삭제 시 앱의 이전 결과를 비웁니다. 합격 확률은 계산하지 않습니다.
- 가상 A/B/C 실제 Gemini 호출과 캐시 재사용을 확인했습니다. 성공 호출 각각 11,469 / 11,630 / 11,510 토큰이며, 실패한 호출도 별도로 토큰이 사용됐습니다.
- 서버 79개(격리 PostgreSQL 포함), Flutter 138개 테스트 통과. 실행법·호출 제한·검증 범위는 [Gemini 연결 기록](docs/personal_gemini_recommendation.md)을 참고하세요.
- 기존 APK·Render·Supabase는 변경하지 않았습니다. 로컬 발표 API에 연결한 새 앱 실행이 필요하며 main은 유지합니다.

### 추천 엔진 개발 (2026-12-01, APK 미반영)

- **최신 v2:** 사전 지정 사용자 유형 없이 실제 등록 본문·역할·전공·기술을 비교. 고정 가상 공고 40개(`presentation`) 확정.
- 본문 표현 유사도 50 + 필수 조건 20 + 우대 조건 10 + 키워드 20. 서버 내부 텍스트 유사도이며 AI 토큰 사용 없음.
- 근거 부족 시 점수 0의 탐색용 공고를 명시적으로 안내. 무입력은 등록 안내.
- 임의 입력 실행: `cd server` 후 `npm run recommend:demo -- examples/recommendation-input.json`.
- 최신 검증: 서버 70개·Flutter 136개 테스트 및 빌드/정적 분석 통과. 상세 최신 정책은 [추천 문서](docs/job_recommendation.md) 상단 참조. 아래는 이전 단계 기록.

- 발표용 앱으로 방향 조정: UI 추가 개발은 중단하고 가상 공고를 이용한 사용자별 추천에 집중.
- `GET /jobs/recommendations` 추가. 필수 조건·우대 조건·키워드 근거로 순위, 산식, 관련 스펙, 미확인 조건 반환.
- 스펙 수정·삭제를 즉시 반영하고 근거 없는 추천과 합격 확률 표시는 하지 않음.
- 가상 백엔드/모바일/데이터 프로필 재현: `cd server` 후 `npm run recommend:demo`.
- 서버 67개 테스트 통과(격리 PostgreSQL 포함). UI·Render·Supabase·기존 APK 변경 없음.
- 기존 탐색 목록에 추천순 기본 조회 연결 완료. 검색·직무 선택·최신순·마감임박순은 유지하며 스펙 저장/삭제 시 추천을 다시 조회.
- Flutter 135개 테스트 통과. 아직 클라우드 배포나 새 APK 제작은 하지 않았으므로 설치된 0.2.1에는 반영되지 않음.
- [추천 정책과 다음 단계](docs/job_recommendation.md).

### v0.2.1 (Android 빌드 5)

- 하단 내비게이션 영역을 본문과 분리해 내 스펙의 마지막 카드가 메뉴 뒤로 가려지던 문제 수정.
- 스크롤할 때 본문이 상단 바 아래로 비치던 현상을 없애고 상단 바 위치 고정.
- 내 스펙 / 타이머 / 탐색 / 마이의 상단 바를 공통 컴포넌트로 통일.
- Stitch B안 기준 높이 56, 좌우 여백 20, 아이콘 20, 등록된 SpecJakarta / SpecInter 글꼴 적용.
- 각 탭의 알림·설정 아이콘 위치와 동작 통일. 실제 상태 확인 없이 고정 표시되던 실시간 연동 문구 제거.
- 작은 화면·확대 글자·시스템 하단 여백·마지막 카드 스크롤 회귀 테스트 추가.
- 앱 화면만 수정했으며 서버 API와 Supabase 스키마는 변경하지 않음. 서버 패키지 버전은 0.2.0 유지.

[v0.2.1 프로토타입 릴리스](https://github.com/N3nne/specmoaServer/releases/tag/v0.2.1-prototype)

### v0.2.0 (Android 빌드 4)

- 사용자별 8종 스펙 등록·수정·삭제, 로그인 세션과 계정별 데이터 분리.
- 자유 학습 및 등록 스펙 연결 타이머, 학습 기록 저장.
- 가상 채용공고 조회와 규칙 기반 조건 비교. 개인화 AI는 아직 활성화하지 않음.
- Supabase 백업·복원 검증 후 테이블 추가, Render 배포 및 실제 API 41개 검증.

[v0.2.0 프로토타입 릴리스](https://github.com/N3nne/specmoaServer/releases/tag/v0.2.0-prototype)

### 기존 버전

0.1.x 자격증 중심 프로토타입과 기존 릴리스는 보존합니다. 현재 배포 파일은 Android APK이며 iOS 배포 파일은 제공하지 않습니다.

## 실행

### 로컬 발표 환경 (2026-12-01)

발표용 대학생 A/B/C 계정을 생성했습니다. 각자 스펙 8건, 자격증 3/4/3개 및 서로 다른 포트폴리오/경력을 갖습니다. [가상 인물 구성과 로그인 범위](docs/presentation_personas.md). 계정은 로컬 발표 서버 전용이며 기존 공개 APK에서는 아직 사용할 수 없습니다. 재검증 명령은 `npm run presentation:accounts`입니다. 비밀번호는 Git에 저장하지 않습니다.

기존 개발 DB와 별개인 무작위 이름 로컬 DB를 생성하고 고정 가상 공고 40개만 넣습니다. 서버 `.env`의 로컬 PostgreSQL 접속 권한을 사용하며 원격 DB는 거절합니다.

```powershell
cd server
npm run presentation:prepare
npm run presentation:verify
npm run presentation:start
```

준비 명령을 재실행해도 데이터를 초기화하지 않습니다. 비밀번호/JWT는 Git 제외 파일 `server/.env.presentation.local`에만 저장합니다. API는 `http://127.0.0.1:3102`이며 기존 클라우드 계정과 별개이므로 발표 환경에서 새로 가입합니다. Flutter 연결 시 `--dart-define=API_BASE_URL=http://127.0.0.1:3102`를 사용합니다. Android 에뮬레이터는 `10.0.2.2:3102`, USB 실기기는 별도 ADB reverse 연결이 필요합니다. 기존 공개 APK는 Render 주소를 사용하므로 이 서버에 자동 연결되지 않습니다.

검증 결과: 실제 로컬 API 시나리오 9개, 서버 테스트 71개, Nest build 통과. 외부 AI 호출 없음. [자세한 실행/안전 범위](docs/presentation_environment.md).

Flutter 앱을 배포 서버에 연결:

```powershell
cd ui
flutter pub get
flutter run --dart-define=API_BASE_URL=https://specmoa-api.onrender.com
```

NestJS 서버를 로컬에서 실행:

```powershell
cd server
npm ci --include=dev
Copy-Item .env.example .env
# .env에 로컬 DB와 인증 설정을 입력한 뒤 실행
npm run start:dev
```

API는 Bearer 토큰과 서버 세션으로 사용자를 확인합니다. 이전 버전의 `x-user-id` 데모 인증 방식은 사용하지 않습니다.

## 변경 기록 원칙

앞으로 코드 수정은 관련 테스트 결과와 변경 설명을 함께 GitHub 커밋으로 기록합니다. APK를 배포하는 변경은 앱 버전·빌드 번호를 올리고 README와 릴리스 설명을 갱신합니다. 현재 작업 브랜치는 `specmoa_ver2(0.2.0)`이며 `main` 반영은 Render 자동 배포를 유발하므로 별도 승인 없이 변경하지 않습니다.

`.env`, 비밀번호·토큰, DB 백업, 서명 키, `node_modules`, 빌드 폴더는 커밋하지 않습니다. APK와 체크섬은 소스가 아닌 GitHub Releases에 저장합니다.

## 테스트 버전 주의

공고는 가상 데이터이며 실제 지원 공고가 아닙니다. 실제 사용자 정보를 외부 AI로 전송하지 않습니다. 런타임 의존성 보안 경고와 로그인 요청 제한 등 정식 운영 전 보완 항목이 남아 있으므로 중요한 개인정보 입력은 피해주세요.
