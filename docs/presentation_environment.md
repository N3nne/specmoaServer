# 발표용 로컬 실행 환경

작성일: 2026-12-01, Asia/Seoul

## 완료한 작업

- 기존 개발 데이터베이스와 Supabase 대신 무작위 이름 `specmoa_presentation_<32자리>` 로컬 DB를 생성했다.
- 발표용 고정 공고 source=presentation 40개를 저장하고 기존 Nest 인증/스펙/추천 API를 사용한다. 발표 계정은 미리 정한 프로필 없이 새로 가입하여 어떤 유효한 스펙 필드든 입력할 수 있다.
- `.env.presentation.local`은 Git 제외다. 기존 `.env`를 덮어쓰지 않으며 인증키는 무작위 생성한다. 기본적으로 외부 키를 비운다. 후속 Gemini 작업에서는 별도 Git 제외 opt-in 설정으로만 Gemini 키를 읽고 명시적 생성 요청에 사용한다. [최신 Gemini 연결](personal_gemini_recommendation.md).
- 최초 DB 생성 작업에서만 DB_SYNC=true로 현재 엔티티를 생성했다. 새로 생성한 DB임을 확인한 상태에서만 허용하고, 완료한 환경은 항상 DB_SYNC=false로 실행한다.
- 재실행 시 DB marker/접속 대상/파일 형식을 검사하며 기존 데이터를 지우거나 재시드하지 않는다. 준비 실패 시 해당 실행이 생성한 무작위 이름 DB만 정리한다.
- 원격 주소, 기존 specmoa_DB/postgres DB, URL의 라우팅 쿼리/해시를 거절한다.

## 실행 명령

```powershell
cd C:\app_project\server
npm run presentation:prepare
npm run presentation:verify
npm run presentation:start
```

prepare는 로컬 `.env`의 PostgreSQL 권한을 사용한다. 데이터베이스 생성 권한이 필요하다. start는 이미 저장된 발표 환경만 사용하며 환경이 없으면 중단한다.
기본 포트는 3102, 바인딩 주소는 127.0.0.1이다. 외부 네트워크에 서비스를 열지 않으며 같은 포트가 이미 사용 중이면 해당 프로세스를 종료하지 않고 실패한다.

검증 명령은 별도의 임시 포트에서 서버를 열어 QA 계정을 생성한 뒤 아래를 확인하고 계정과 연결 데이터를 정리한다. 마지막에 서버도 닫는다.

1. 서버 health.
2. 가상 공고 40개, 실제 지원 비활성.
3. 기술칩 없는 경력 본문으로 회계 공고 상위 추천.
4. 다른 사용자의 UX 프로젝트 본문으로 디자인 공고 상위 추천.
5. 사용자 간 근거 스펙 격리.
6. 경력 본문을 기계설계로 수정하면 추천 전환.
7. 스펙 삭제 시 추천 근거 소멸.
8. 무관한 입력 시 점수 0의 탐색 모드 안내.
9. 임시 QA 계정 정리 및 원래 사용자 수 복원.

2026-12-01 실제 실행에서 9개 통과. 전체 서버 71개 테스트(격리 PostgreSQL 포함)와 Nest build도 통과했다. Flutter 코드는 이번 단계에서 수정하지 않았으며 이전 단계의 136개 테스트 결과를 새 실기기 검증으로 간주하지 않는다.

## 현재 실행 상태

검증 완료 후 로컬 발표 API를 숨김 백그라운드 프로세스로 시작했다. http://127.0.0.1:3102/health 응답 ok 확인.
이는 서버 API이지 앱 웹페이지가 아니다. 기존 APK/Render 서버 주소는 바뀌지 않았다. 새 환경에는 기존 클라우드 사용자·스펙을 복사하지 않았다.
필요하면 서버를 중지해달라고 요청한다. 직접 start 명령으로 띄운 경우 Ctrl+C로 종료한다. 실행 로그는 Git 제외 `.buildlog/presentation-server.*.log`에 있다.

## Flutter 연결과 남은 작업

PC 브라우저 또는 Windows Flutter:

```powershell
cd C:\app_project\ui
flutter run --dart-define=API_BASE_URL=http://127.0.0.1:3102
```

에뮬레이터는 호스트 접근 주소 10.0.2.2를 사용한다. USB Android 실기기는 `adb reverse tcp:3102 tcp:3102` 후 localhost 주소를 포함하는 새 개발 빌드가 필요하다. 기존 0.2.1 APK는 Render 주소를 포함하므로 자동으로 전환되지 않는다.
이번 단계에서는 실제 Flutter 창/휴대폰 화면을 실행하지 않았고 API 흐름까지만 검증했다. 다음 작업은 이 환경에 새 앱 빌드를 연결하여 입력→추천 목록→상세까지 실제 화면으로 확인하는 것이다.
공개 배포/원격 DB 변경은 포함하지 않았다. Gemini는 후속 작업으로 연결했고 실제 가상 계정 호출을 확인했다. 위 9개 일반 검증은 여전히 외부 호출 없이 동작한다.
