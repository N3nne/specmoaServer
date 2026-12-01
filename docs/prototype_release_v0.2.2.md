# v0.2.2 발표용 APK

작업일: 2026-12-01, Asia/Seoul

## 변경

- 앱 버전 0.2.2, Android versionCode 6. 기존 applicationId와 서명을 유지해 업데이트 설치한다. 앱 데이터 삭제나 기존 버전 제거는 하지 않는다.
- 탐색 기본 정렬을 latest로 변경하고 전체 공고 API에서 최대 100건을 조회한다. 현재 고정 가상 공고 40개를 추천 관련성 유무와 무관하게 탐색한다. 추천순·검색·직무 선택·추가 페이지 처리는 유지한다.
- 내 스펙 상단 제목, 스펙 선택의 등록/단계 제목, 8종 스펙 등록·수정 화면 제목을 한글로 표시한다. 화면 구조나 입력 정책은 변경하지 않는다.
- 기존 개인 스펙 Gemini 연결 소스를 포함한다. AI 생성은 사용자 동의 후 호출한다.
- 기존 docs/recommendation_flow.png를 새 이미지로 교체하고 docs/system_architecture.png를 추가했다. 서버 내부 추천과 Gemini 추천의 순위를 합산하는 것처럼 그리지 않는다. 실제 소스의 가중치·검사 코드와 프롬프트를 포함했다.

## 실행 범위

이번 APK는 `API_BASE_URL=http://127.0.0.1:3102`로 빌드한다. PC의 로컬 발표 서버와 연결된 휴대폰에서 `adb reverse tcp:3102 tcp:3102`를 사용한다. PC 종료·USB 연결 해제 후에는 최신 로컬 API를 이용할 수 없다. 원격 Render/Supabase/main은 수정하지 않았다.

```powershell
cd C:\app_project\server
npm run presentation:start
# 별도 터미널
adb reverse tcp:3102 tcp:3102
cd C:\app_project\ui
flutter build apk --release --dart-define=API_BASE_URL=http://127.0.0.1:3102
```

APK에는 서버 비밀번호나 Gemini 키를 넣지 않는다. 로그인은 로컬 발표 계정을 사용한다. 기존 클라우드 로그인 세션은 로컬 서버에서 유효하지 않으므로 다시 로그인할 수 있다.

## 검증 기록

- Flutter 전체 테스트 139개 통과, 정적 분석 문제 0개, release APK 빌드 성공(53.6 MB).
- Galaxy S24(SM-S921N)에 `adb install -r` 성공. 실제 설치된 versionName=0.2.2, versionCode=6 확인.
- 로컬 서버 health 정상, USB reverse 설정 완료. 가상 A 계정 로그인 후 내 스펙 제목, 탐색 전체 40건·최신순, 스펙 선택의 한글 단계, 자격증 등록 상단 제목을 실기기에서 확인했다. 테스트 중 스펙을 새로 저장하거나 삭제하지 않았다.
- 시작·로그인·탐색 구간 앱 프로세스의 최근 로그에서 FATAL/Unhandled/Flutter 오류 패턴은 0건이었다. 모든 화면의 모든 동작을 검증했다는 뜻은 아니다. 이번 설치 검증에서는 Gemini를 추가 호출하지 않았다.
- PNG 2장을 직접 열어 한글·화살표·본문 배치와 코드 표시를 확인했다. PowerShell 생성기는 텍스트 영역 초과를 검사한다.
- APK: `C:\app_project\release\v0.2.2\specmoa-prototype-v0.2.2-local.apk`.
- SHA-256: `8717731e534d680e8835f987469c4b593ec24dfb8bd5da1f26b421f807a88805`.
- 이 APK는 로컬 발표용이다. GitHub 공개 APK 릴리스나 main/Render 배포는 하지 않는다. 소스·이미지·README는 기존 버전 브랜치에 기록한다.
