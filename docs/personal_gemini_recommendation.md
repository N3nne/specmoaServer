# 개인 스펙 Gemini 추천

갱신: 2026-12-04, Asia/Seoul

최신 클라우드 배포: [0.2.3 배포 기록](prototype_release_v0.2.3.md). 기존 로컬 전용 정책을 확장하여 Render에서도 명시적인 두 활성 플래그(PRESENTATION_AI_ENABLED, PERSONAL_AI_CLOUD_ENABLED)가 true일 때 개인 추천을 허용한다. 로그인과 외부 전송 동의는 동일하게 요구한다. APK는 Render HTTPS 주소를 사용한다.

현재 Render 명시 모델은 gemini-3.1-flash-lite다. 3.5의 반복적인 공급자 503을 확인하고 3.1 실제 생성 검증 후 설정을 바꿨다. 모델을 자동 교체하거나 요청을 자동 재시도하지 않는다. 공급자 오류·사용 제한은 여전히 발생할 수 있다.

개인 추천은 Gemini에 원문 조각과 근거 ID를 전달한다. 모델이 선택한 ID로 서버가 인용을 연결하며 없는 ID·다른 공고 근거·허용되지 않는 설명은 제거한다. 유효한 추천이 하나도 남지 않은 잘못된 응답은 검증 실패이며 성공한 빈 결과로 캐시하지 않는다. 모델이 관련 공고가 없다고 정상적으로 빈 배열을 반환하는 경우와 구분한다.

## 동작

로그인한 사용자의 DB 스펙 → 직무 관련 필드 정리·식별자 제외 → 열린 가상 공고 최대 40개와 함께 Gemini 전송 → 인용 근거 검사 → 최대 3개 추천과 기존 규칙 기반 조건 비교 반환.

A/B/C는 테스트용 데이터일 뿐 사용자 유형 분기에 사용하지 않는다. 다른 사용자의 유효한 스펙 본문도 같은 경로로 분석한다. 공고가 무관하면 빈 결과를 허용한다. AI 설명은 오류가 있을 수 있고 합격 확률·공식 자격 인증이 아니다.

기존 `GET /jobs/recommendations`의 evidence-ranking-v2는 서버 내부 계산으로 유지하며 AI 호출·토큰 사용이 없다. 기존 `/ai/demo/*`는 별도의 고정 가상 프로필 시연 API로 보존한다. 현재 탐색 화면은 새 개인화 API의 상태를 확인한다.

## API와 앱

- `GET /jobs/ai-status`: 인증 후 활성 여부만 조회. 외부 호출 없음.
- `POST /jobs/ai-recommendations`: Bearer 인증, 본문은 `{"allowExternalProcessing":true}`만 허용. 사용자 ID·원문·임의 프롬프트·query는 받지 않는다.
- 결과 method는 `gemini-grounded-v1`. 실제 DB 공고/스펙 ID, 인용 근거, 주의사항, 현재 rules-v2 비교와 usage를 반환한다.
- 앱에서 탐색의 AI 칩을 선택한 다음 기존 새로고침 아이콘(툴팁: AI 추천 생성)을 누른다. 동의하기 전에는 호출하지 않는다. 추천 카드는 DB ID로 기존 상세 화면에 연결한다.
- 스펙 변경·계정 전환 시 이전 결과를 폐기하고 자동으로 재생성하지 않는다. 생성 중 스펙/공고 변경은 서버가 409로 거절한다.
- 캐시는 사용자·모델·입력 내용별 15분, 최대 30건이다. 캐시 usage의 `original_generation`은 최초 호출량이지 재호출 소비량이 아니다.

기존 AI 영역의 배치와 컴포넌트를 재사용했고 별도 화면을 디자인하지 않았다. 동의 안내에 개인정보 전송 범위를 명시한다. 스펙 분석용 정리 단계에서 자격증 번호·기관 식별 필드·URL·이메일 등을 제외/치환하지만 자유 본문의 모든 개인정보를 완전 익명화하는 것은 아니다.

## 로컬 설정

아래는 로컬 실행 시 설정이다. 로컬에서는 발표 DB marker와 localhost 접속을 확인한다. Render는 별도 클라우드 활성 플래그를 사용한다. Git 제외 파일 `server/.env.presentation-ai.local`:

```dotenv
PRESENTATION_AI_ENABLED=true
GEMINI_MODEL=gemini-3.1-flash-lite
```

키는 기존 `server/.env`의 GEMINI_API_KEY를 내부적으로 읽으며 앱·Git·로그에 포함하지 않는다. 키를 이 문서에 적지 않는다. 설정 후 서버 재시작이 필요하다.

```powershell
cd C:\app_project\server
npm run presentation:start
```

Flutter는 `C:\app_project\ui`에서 `flutter run --dart-define=API_BASE_URL=http://127.0.0.1:3102`로 연결한다. USB 실기기는 adb reverse가 필요하다. 설치된 0.2.1 APK와 기존 Render/Supabase에는 이번 변경을 배포하지 않았다.

호출은 프로세스당 한국 날짜 기준 전체 12회/사용자 4회로 제한한다. 실패도 포함하고 서로 다른 동시 요청은 막는다. 동일 대기 요청은 합치며 429 후 60초 대기한다. 자동 재시도·모델 교체는 하지 않는다. 재시작하면 메모리 카운터는 초기화되므로 과금 한도나 Google 무료 할당량을 보장하지 않는다.

## 검증

- 서버 79개 테스트: 실제 격리 로컬 PostgreSQL 포함, 실패/건너뜀 0.
- Flutter 138개 테스트: 개인 API 응답·동의 전 미호출·취소·인증·스펙 변경 시 결과 폐기·기존 목록/상세/반응형 회귀 포함.
- 실제 가상 A/B/C Gemini 생성 및 동일 입력 재호출의 캐시 사용 확인. 성공 결과의 직군은 A 백엔드/프론트엔드, B 기계/안전/전기, C 마케팅이었다. 모델 응답 순서는 재생성 시 달라질 수 있다.
- 성공 호출 totalTokens: A 11,469 / B 11,630 / C 11,510. 총 34,609는 성공분만이다. B의 실패 2회도 외부 호출됐으며 그중 확인된 사용량은 11,577, 나머지는 기록 미확인이다. 총 소비량을 성공분 합계로 단정하지 않는다.
- 최초 B 응답의 일부 인용이 원문과 달라 거절됐다. 현재는 잘못된 인용을 고치거나 꾸미지 않고 해당 근거만 버린다. 유효한 근거가 남지 않은 공고도 제거한다. JSON 구조·알 수 없는 ID·금지 표현 검증은 유지한다.

`npm run presentation:ai-verify`는 가상 A/B/C fixture와 DB 내용 일치를 먼저 확인한 후 실제 요청하므로 토큰을 사용한다. `-- b c`처럼 일부만 선택할 수 있고 자동 재시도하지 않는다. 일반 테스트는 모의 Gemini를 사용한다. 휴대폰 또는 실제 Flutter 창에서의 종단 동작은 이번 단계에서 검증하지 않았다.

Gemini [구조화 출력](https://ai.google.dev/gemini-api/docs/structured-output) 및 [generateContent·usageMetadata](https://ai.google.dev/api/generate-content#UsageMetadata) 계약을 참고했다. 실제 계정 무료 여부·과금 상태는 AI Studio에서 별도 확인해야 한다.
