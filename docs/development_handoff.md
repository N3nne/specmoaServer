# 개발 이어하기 기록

최종 갱신: 2026-12-01, Asia/Seoul

## 현재 요청

0.2.3 최종 검증 완료: 최종 Render 모델 gemini-3.1-flash-lite에서 A 개발 3건/B 안전관리 3건/C 마케팅 3건 모두 실제 클라우드 추천·캐시·본인 근거 검사 성공. S24 최종 APK에서도 USB reverse 없이 추천 3건 표시 확인. 현재 클라우드 추천 사용 가능하며 공급자 503 등 일시 오류 가능성은 안내한다. cloud-ai-qa-state.json complete=true. 새 공개 APK 릴리스는 만들지 않았고 release/v0.2.3에 APK/해시가 있다. 실행 코드0532e0b와 모델설정배포는 그대로이며 이후 검증/문서 커밋은 skip render로 저장한다.

최신 2026-12-04: 사용자가 Render/Supabase 반영과 클라우드 APK 제작을 승인해 main을 fast-forward 배포했다. 서버 실행 0532e0b, 최종 모델 설정 배포 dep-dc9ctqec6qcc738ipd00 live. 기존 Supabase public 백업·로컬 복원 검증 후 기존 행을 보존하고 presentation 공고 40건/가상 A·B·C 각 8스펙을 추가했다. 스키마 추가 0. 원문 복사 대신 근거 ID 선택 방식, 잘못된 응답의 0건 캐시 방지, 명시 cloud enable 추가. 0.2.3+7 Render 주소 APK를 연결 S24에 설치했고 USB reverse 없이 클라우드 로그인·공고 40건·AI 추천 3건 표시를 확인했다. 서버 81개/Flutter139개 테스트·분석·빌드 통과. 3.5 공급자 503으로 모델을 3.1-flash-lite로 명시 변경했고 A/B 클라우드 성공 및 C 로컬 성공을 확인했다. 공급자 오류는 여전히 발생할 수 있다. 세부 최종 결과/백업/해시는 prototype_release_v0.2.3.md, 비밀 없는 QA 상태는 .buildlog/cloud-ai-qa-state.json 참조. 기존 0.2.2 로컬 전용 안내는 과거 이력이다.

2026-12-01 최신: 시스템 구조·추천 흐름 PNG를 새로 작성하고 기존 recommendation_flow.png를 교체했다. 탐색 기본 정렬 latest/전체 공고 최대 100건 조회, 등록·수정/내 스펙/단계 제목 한글화, 앱 0.2.2+6. Flutter 139개 테스트·정적 분석·APK release 빌드 통과. 연결된 S24에 업데이트 설치 후 가상 A 로그인, 전체 40건, 한글 자격증 등록 제목 확인. 현재 APK는 localhost:3102 + USB reverse 전용이며 Render/Supabase/main은 그대로다. 공개 APK 릴리스를 하지 않았다. 정확한 해시·설치 범위는 prototype_release_v0.2.2.md 참조.

최신 완료: 실제 저장 스펙을 사용하는 Gemini 추천 서버와 기존 Flutter 탐색 AI 영역을 연결했다. 고정 가상 공고 40개, 최대 3개 추천, 인용 검사, 외부 전송 동의, 사용자/내용별 캐시, 토큰 사용량을 구현했다. 서버 79개(격리 PostgreSQL 포함)·Flutter 138개 테스트 통과. 실제 A/B/C 호출 및 캐시 검증 완료. 새 계약·실제 토큰·실패 내역·실행 설정은 personal_gemini_recommendation.md를 우선 읽는다. 기존 APK/Render/Supabase/main은 변경하지 않았다. 다음은 로컬 API에 연결한 Flutter 실제 실행 검증이다.

최신 완료: 사용자 요청으로 로컬 발표 DB에 대학생 A(IT)/B(생산·설비)/C(마케팅·영업) 계정을 생성했다. ID는 a/b/c@specmoa.test, 자격증은 3/4/3개, 학력·프로젝트·인턴·교육/활동을 포함해 각 스펙 8건. fixture와 재실행 명령 presentation:accounts를 GitHub에 기록한다. 실제 3102 서버 로그인/스펙/추천 검증, 중복 실행 보존 검증 완료. 비밀번호는 채팅 안내 및 Git 제외 .env.presentation-accounts.local에만 저장하고 문서/커밋에 적지 않는다. 상세는 presentation_personas.md 참조.
서버 72개 테스트 및 build 통과. 기존 Render/Supabase에 계정을 만들지 않았으며 0.2.1 APK에서는 아직 로그인 불가. 휴대폰 연결도 현재 없다. 다음은 로컬 발표 API로 연결한 앱 실행 검증 또는 별도 승인된 배포 작업이다.

최신 후속 완료: 로컬 발표 실행 환경을 별도 구축했다. `presentation:prepare/verify/start` 명령, marker로 구분되는 무작위 이름 로컬 DB, 고정 공고 40개, Git 제외 `.env.presentation.local`. 실제 API 흐름 9개(가입/서로 다른 자유 입력/수정/삭제/탐색 모드/계정 격리/임시 데이터 정리) 통과, 서버 전체 71개 테스트 및 build 통과.
발표 API를 127.0.0.1:3102에서 숨김 백그라운드로 실행했고 /health ok 확인. 기존 DB/클라우드는 미변경. 다음 실제 단계는 이 환경에 Flutter 새 개발 빌드를 연결해 화면 동작 확인이다. 기존 0.2.1 APK는 계속 Render 사용. 이번에 Flutter 실기기 실행은 하지 않았다. 자세한 재개/실행법은 presentation_environment.md 참조.

최신 추가 확정: 사전 지정 사용자 유형 없이 실제 입력으로 추천한다. evidence-ranking-v2로 자유 본문 표현 유사도 50 + 필수 20 + 우대 10 + 키워드 20을 구현했다. 의미 AI가 아니며 Gemini/토큰 사용 없음. 무관한 입력은 점수 0의 exploratory와 한계 안내, 무입력은 no_specs다.
고정 발표 공고 40개를 source=presentation/datasetVersion=specmoa-presentation-v1로 별도 확정했다. `npm run recommend:demo -- examples/recommendation-input.json`로 임의 입력 평가 가능. 실제 앱은 DB 스펙을 읽으며 세 가지 가상 프로필은 테스트 예시일 뿐이다.
최신 검증: 서버 70개·Flutter 136개 테스트, Nest build/Flutter analyze 통과. 상세 정책과 데이터 입력법은 job_recommendation.md 상단 참조. 아직 실제 실행 DB에 presentation 공고를 넣거나 JOBS_SOURCE를 바꾸거나 Render/새 APK를 배포하지 않았다. 발표 환경 연결이 다음 단계다.

2026-12-01: 기존 APK는 피드백 테스트 역할을 마쳤다. 발표용 앱으로 UI 개발을 중단하고, 실제 채용 API 대신 기존 가상 데이터셋으로 사용자별 추천에 집중한다. 실서비스 운영 보완은 후순위다.
추천 서버 1단계를 완료했다: `GET /jobs/recommendations`, evidence-ranking-v1, 추천 근거/산식/미확인 조건, 가상 프로필 3종 재현 CLI. 서버 67개 테스트(격리 PostgreSQL 포함) 통과. 현재 상세는 `docs/job_recommendation.md`를 먼저 읽는다.
후속 Flutter 연결도 완료했다. 기존 탐색 정렬 메뉴를 재사용해 추천순을 기본으로 사용하고 검색/직무/페이지 조회, 최신순/마감임박순을 유지한다. 스펙 변경 시 다시 조회하며 추천 미배포/오류를 일반 공고로 대체하지 않는다. 서버 67개 및 Flutter 135개 테스트 통과, Nest 빌드 통과, Flutter 정적 분석 문제 없음.
새 추천은 Render/DB/APK에 배포하지 않았다. Gemini 호출이나 실제 사용자 외부 전송도 추가하지 않았다. 가상 데이터 40개를 기존 공급자에서 재사용하며, 클라우드의 오래된 가상 날짜를 자동 갱신하지 않는다. 다음 단계는 발표용 실행 환경/가상 프로필을 준비해 실제 앱·서버 시나리오를 검증하는 작업이다. 서버 미배포 상태에서 새 클라이언트의 추천순은 오류 안내가 나오는 것이 정상이며 기존 APK는 변경되지 않았다.

2026-10-27 추가 요청: 모바일 내 스펙 카드 잘림과 메인 앱 바 불일치를 수정하고 v0.2.1 APK 설치·GitHub 릴리스·README 업데이트를 진행한다. 이후 수정도 GitHub에 기록한다. 현재 진행/검증은 `docs/prototype_release_v0.2.1.md`를 먼저 확인한다. 이번 변경은 앱만이며 main/Render/DB는 그대로 유지한다.

v0.2.1+5의 카드 하단 가림 수정과 MainTabHeader 공통화를 완료했다. Flutter 130개 테스트·정적 분석·릴리스 빌드 통과, S24 업데이트 설치 및 기존 로그인 복구/스크롤 화면 확인 완료. README를 최신 기능과 버전별 변경 기록으로 갱신했다. 소스 bb8ddf5와 APK·체크섬을 GitHub v0.2.1-prototype 릴리스(ID 424844880)로 공개했고, 공개 다운로드 200 및 휴대폰 설치본/업로드 APK 해시 일치를 확인했다. 자세한 결과는 v0.2.1 배포 기록을 따른다. 이후 수정도 관련 테스트와 함께 GitHub에 기록한다.

추가 요청: 현재 앱을 테스트용 APK로 만들고 GitHub에 다음 버전으로 저장한다.
버전 브랜치는 사용자 요청으로 `codex/prototype-v0.2.0`에서 `specmoa_ver2(0.2.0)`으로 변경했다. 로컬도 같은 브랜치를 사용한다. 앱 `0.2.0+4`, 서버 `0.2.0`이며 Render의 main 브랜치는 유지한다.
사용자는 기존 Supabase 백업 후 테이블 추가 방식을 승인했다. 백업 검증 전에는 클라우드를 변경하지 않는다.
현재 배포 작업의 진행 상황은 `docs/prototype_release_v0.2.0.md`를 먼저 읽는다.
APK 빌드·GitHub 버전 브랜치 푸시·APK 초안 릴리즈 저장까지 완료했다. 사용자가 비밀번호를 수정해 Supabase 접속과 public 스키마 백업·로컬 복원 검증·마이그레이션 3개·가상 공고 40건 저장을 완료했다.
기존 19개 테이블의 모든 기존 필드 내용 보존을 확인했다. 이후 사용자 승인으로 main을 fast-forward 반영했고 Render 배포와 실제 API 검증 41개를 완료했다.
백업 경로와 체크섬, 검증 메타데이터는 배포 기록과 로컬 `.buildlog/supabase-backup-state.json`에 있다. 클라우드 연결을 닫고 로컬 임시 복원 DB를 정리했으며 백업은 보존했다.
브라우저 제어는 중단했지만 2026-10-27 사용자가 Render 연동을 연결해 정상 API 접근이 가능해졌다. 워크스페이스 nne's workspace와 기존 무료 specmoa-api를 확인했다.
사용자가 v0.2.0의 main 반영 및 자동 배포를 명시적으로 승인했다. 유효한 DB 접속과 필수 환경변수를 병합 반영했고 Render 배포 dep-dbfnvnmdjanc73aetnng가 live다. 실행 커밋은 f49958c, 기존 무료 요금제/서버 주소를 유지했다.
실제 API 검증에 쓴 임시 계정 2개와 연결 데이터를 모두 정리했으며 기존 19개 테이블의 기존 필드 내용 보존을 재확인했다. 원격 연결은 닫았다.
사용자의 USB 디버깅 허용 후 S24에 기존 0.1.2 데이터를 지우지 않고 0.2.0(빌드 4)을 업데이트 설치했다. 로그인 화면 표시, 앱 프로세스 유지, 시작 구간 Android/Flutter 오류 로그 0건을 확인했다. 로그인 이후 전체 기능의 실기기 검증은 아직 별도 진행이 필요하다.
사용자가 프로토타입 공개를 승인해 APK와 체크섬 릴리스를 공개했다: https://github.com/N3nne/specmoaServer/releases/tag/v0.2.0-prototype . GitHub 인증 없이 릴리스와 APK 다운로드 모두 HTTP 200을 확인했다. QR 생성은 이번 요청에 포함되지 않았다. 런타임 의존성 보안 경고(높음 4, 보통 7)는 정식 운영 전 별도 보완이 필요하다.

사용자 요청: 다음 작업을 진행하고, 사용량이 부족해 중단되더라도 이어갈 수 있도록 준비한다.
예약 실행이나 자동 재개 요청은 아니다. 이 문서를 다음 대화의 시작점으로 사용한다.

## 지켜야 할 결정

- 앱은 내 스펙 / 타이머 / 탐색 / 마이 4개 탭이다. 상세 필터·스크랩을 다시 추가하지 않는다.
- 스펙 8종 입력은 전부 선택 항목이다. 준비 중 자격증/어학은 제외, 진행 중 활동·재직·재학은 유지한다.
- 새로운 UI는 임의 생성하지 않는다. Stitch `specmoa.zip_ui_2` 원본을 확인하고 정확히 구현한다.
- 희망 직무 입력 UI는 사용자가 나중에 제공하기로 했다. 지금은 화면을 만들거나 다른 화면에 끼워 넣지 않는다.
- 실제 사용자 정보를 동의 없이 Gemini로 보내지 않는다. 개인화 경로는 로컬 발표용으로만 활성화하고 앱에서 전송 동의를 받는다. 실제 호출 검증은 원본 일치를 확인한 가상 A/B/C로만 수행했다. 기존 고정 프로필 시연과 새 개인 스펙 경로를 혼동하지 않는다.
- 기존 작업이 많이 남아 있는 dirty worktree다. 다른 변경을 되돌리지 않는다. 2026-10-27 사용자가 앱/서버 소스의 새 버전 GitHub 저장을 승인했으며, 다른 프로젝트·비밀정보·산출물은 커밋하지 않는다. main 푸시/공개 릴리즈는 호환성 검증과 별도 판단이 필요하다.
- `.env`·토큰·비밀번호·실제 사용자 분석 원문을 출력/문서화하지 않는다.

## 직전 완료

- 서버 `src/career`에 희망 직무 저장/조회, 직무 목록, 사용자별 8종 스펙 분석용 정리 API 구현.
- 기존 `user_profiles.preferences.career` 사용, 새 마이그레이션 없음.
- 사용자 소유권 검증, 다른 설정 보존, 동시 저장, 원본 추적, 수정/삭제 반영, 외부 AI 호출 없음 검증.
- 서버 빌드 및 격리 PostgreSQL을 포함한 테스트 62개 통과.
- 자세한 계약: `docs/career_analysis_preparation.md`.

## 이번 작업 체크리스트

- [x] 기존 서버 계약·Flutter 인증 클라이언트·모델 패턴 확인.
- [x] Flutter용 희망 직무/분석 데이터 모델 작성 및 응답 일관성 검증.
- [x] 기존 `AuthenticatedClient`를 재사용하는 Career API 클라이언트 작성.
- [x] 모델·통신·계정 변경·인증 갱신·오류 처리 테스트. 새 테스트 13개 통과.
- [x] 실제 서버가 생성한 가상 데이터로 서버/Flutter 계약 교차 검증.
- [x] 전체 회귀 테스트·정적 분석 후 이 문서에 결과와 남은 작업 기록.

## 다음 재개 시

1. 이 문서와 `docs/career_analysis_preparation.md`를 읽고 `git status --short`로 현재 변경을 확인한다.
2. 이번 체크리스트는 완료했다. 아래 '다음 실제 작업'을 확인한다. 파일이 이미 있다면 읽고 이어서 수정한다.
3. 서버 테스트는 `C:\app_project\server`에서 `npm run build`, `RUN_DB_TESTS=true npm test`.
4. Flutter는 `C:\dev\flutter\bin\flutter.bat`를 사용한다. 기존 의존성으로 `flutter test --no-pub`, `flutter analyze --no-pub`.
5. DB 테스트는 반드시 localhost의 무작위 이름 격리 DB만 사용하고 종료 후 해당 DB만 정리한다. Supabase를 테스트 대상으로 쓰지 않는다.

## 아직 하지 않는 작업

- 희망 직무 입력 화면 및 앱 화면 연결: Stitch 원본 대기.
- 실제 개인화 AI 활성화: 데이터 전송 범위·고지/동의·보관/삭제 정책 확정 후 별도 진행.
- Render / Supabase / GitHub 배포, 새 APK, 예약 자동 재개.

이번 작업은 완료했다. 미완료 코드/필수 실행 중인 테스트 세션은 없다.

작업 중 추가한 파일:

- `ui/lib/models/career_data.dart`: 직무/설정/분석 데이터의 불변 모델, 버전·출처·집계·개인정보 처리 경계 검증.
- `ui/lib/services/career_api_client.dart`: 기존 인증·갱신·계정 변경 차단 재사용, 오류 메시지 고정, 응답 캐시/영구 저장 없음.
- `ui/test/career_api_test.dart`, `ui/test/fixtures/career_fixture.dart`: 가상 응답 테스트.
- `ui/tool/check_career_contract.dart`: 실제 서버 가상 응답을 Dart 모델로 교차 검사.
- 서버 PostgreSQL 테스트에 선택적 `EXPORT_CAREER_CONTRACT=true` 가상 응답 출력 추가. 고정 출력 위치는 `.buildlog/career-contract.json`이며 토큰/비밀번호는 포함하지 않는다.
- 서버의 저장된 설정 시각을 정규 UTC ISO 형식으로 확인하도록 보강. 이상한 이전 설정은 추측하지 않고 `needs_review`로 반환한다.

## 검증 결과

- 서버 `npm run build`: 통과.
- 격리 PostgreSQL 테스트를 포함한 서버 62개 테스트 통과, 건너뜀 없음.
- Flutter `flutter test --no-pub`: 전체 120개 통과. 이번에 추가한 Career 테스트는 13개다.
- Flutter `flutter analyze --no-pub`: 문제 없음.
- 실제 Nest HTTP 응답의 10개 직무와 8종 스펙을 Dart 모델로 파싱하는 교차 검사 통과.
- 교차 검사에서 원본 경로, 수정 본문, 삭제 반영, 빈 초기 상태, 외부 AI 전송 불가 상태도 확인.
- 실제 사용자 원문·계정·토큰은 교차 검사 파일에 넣지 않았다. 검사는 격리 테스트 계정만 사용하고 테스트 DB를 정리했다.
- 기존 화면, AI 시연, Supabase/Render/GitHub/APK는 변경하지 않았다. 새 API 클라이언트는 아직 화면에 연결되지 않는다.

교차 검사 재실행(두 번째 명령은 서버 테스트 성공을 확인한 후 실행):

```powershell
# C:\app_project\server
$env:RUN_DB_TESTS='true'
$env:EXPORT_CAREER_CONTRACT='true'
node --test -r ts-node/register test/postgres-career.test.ts
```

```powershell
# C:\app_project\ui
C:\dev\flutter\bin\dart.bat run tool/check_career_contract.dart C:\app_project\.buildlog\career-contract.json
```

## 다음 실제 작업

1. 사용자가 희망 직무 입력/수정 Stitch 원본을 제공하면 screenshot·HTML·assets·수치를 확인한다. 그 전에는 화면을 임의로 추가하지 않는다.
2. 원본 UI에 `CareerApiClient.fetchOccupations/fetchPreferences/updatePreferences`를 연결한다. 초기 선택을 강제하지 않고 빈 배열 해제를 지원한다.
3. `fetchAnalysisContext`로 부족 정보를 보여줄 별도 화면/영역도 원본 또는 승인 후 연결한다. `available`을 합격률/지원 자격 충족으로 표시하지 않는다.
4. 실제 개인화 AI는 외부 전송 범위·정책 결정 이후 별도 구현한다. 현재 가상 AI 시연 입력을 실제 사용자 스펙으로 바꾸면 안 된다.
5. 원본 대기 중 진행 가능한 별도 후보는 로그인 요청 제한·비밀번호 재설정 메일 등이다. 이 작업의 일부로 자동 착수하지 않았다.
