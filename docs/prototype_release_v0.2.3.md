# 0.2.3 클라우드 발표 배포

작업일: 2026-12-04, Asia/Seoul

## 승인 범위

사용자가 최신 서버의 Render 배포, 기존 Supabase 백업 후 필요한 데이터 반영, Render 주소 APK 제작을 승인했다. 기존 specmoa-api 무료 서비스와 URL, 기존 데이터·JWT 설정을 유지한다. main fast-forward 반영은 기존 서비스의 자동 배포를 위한 작업이다.

## 데이터베이스

- 기존 public 23개 테이블 백업. PostgreSQL 17.6, custom dump 657,129 bytes.
- 파일: `db/supabase_public_before_cloud_ai_20261204_747e9acdde724d849d6d8066a2fc6eb8.dump` (Git 제외).
- SHA-256: `85cd84a33bc6c16d1667bbfcb16d45bece324d63f19e56ae31a7cc614fb5f315`.
- 같은 snapshot에서 각 행 해시를 얻고 무작위 이름의 새 로컬 DB에 복원해 일치 확인. 검증 DB는 삭제하고 백업은 보존했다. Supabase Auth/Storage 전체 프로젝트 백업은 아니다.
- 새 마이그레이션 0개. presentation 공고 40개와 기존 로컬 가상 A/B/C 계정·각 스펙 8건을 추가했다. 기존 demo 공고와 사용자·스펙·학습 기록은 삭제/덮어쓰기하지 않았다.
- cloud 작업은 트랜잭션 내 기존 모든 행의 ID·내용 해시 보존을 확인한 뒤 완료했다. 소유권 manifest는 `.buildlog/cloud-presentation-state.json`이며 재실행 시 기존 계정을 덮어쓰지 않는다.

## 추천 오류 수정

이전 방식은 Gemini가 원문을 복사하는 과정에서 일부 문구가 달라져 탈락했고, 모든 근거가 탈락해도 성공한 빈 결과로 캐시할 수 있었다. 개인화 경로는 이제 서버가 원문에서 만든 근거 조각의 ID를 모델에 제공한다. 모델은 순서·근거 ID·설명을 반환하고 서버가 해당 원문을 연결한다. 없는 ID·다른 공고의 근거·금지 표현은 계속 거절한다. 관련 공고가 없는 정당한 빈 추천과 검증 실패는 구분한다.

실제 로컬 A 검증은 백엔드 2건·각 근거 2개, totalTokens 19,319 및 반복 요청 캐시 확인. 그 전 첫 시도는 공급자 503으로 실패했으며 자동 재시도하지 않았다. 별도 검증 재실행에서 성공했다. 계정 무료 과금 상태를 보장하지 않는다.

## 서버·앱

- Render 기존 서비스 `srv-d8hdve6gvqtc73d6493g`, main 자동 배포.
- 기존 DB/JWT 값을 유지하며 JOBS_SOURCE=presentation, PRESENTATION_AI_ENABLED=true, PERSONAL_AI_CLOUD_ENABLED=true, Gemini 모델·비공개 키를 병합 반영했다. DB_SYNC=false, SSL=true 유지.
- 운영에서는 두 개의 명시적 AI 활성 플래그가 필요하다. 로컬은 기존 isolated marker를 요구한다. 인증·동의·사용자 격리를 우회하지 않는다.
- 앱 0.2.3+7, API `https://specmoa-api.onrender.com`. 기존 앱 데이터 삭제 없이 S24 업데이트 설치 완료.
- 시스템 구조 이미지도 클라우드 흐름으로 갱신했다. 로컬 환경만 설명하는 0.2.2 기록은 과거 이력으로 보존한다.

## 최종 검증

- 서버 81개(격리 로컬 PostgreSQL 포함), Flutter 139개 테스트·정적 분석·release APK 빌드 통과.
- 최종 Render 실행 코드 `0532e0bd4daf58b8a536a82a6d5d86e68287d7dc`, 배포 `dep-dc9ctqec6qcc738ipd00` live 확인. 기존 무료 요금제·서버 URL·JWT·DB 설정 유지.
- 3.5 모델에서 공급자 HTTP 503이 반복되어 명시 설정을 3.1-flash-lite로 변경했다. C의 로컬 실호출에서 마케팅 3건·각 근거 2개와 캐시 확인(19,533 tokens). 모델 교체는 요청 실패 때마다 자동으로 하는 fallback이 아니다.
- Render 3.1 실제 호출: A 개발 공고 3건(19,534 tokens), B 안전관리 공고 3건(19,604 tokens), 캐시·계정별 근거 검사 통과. 이전 3.5에서도 A/B 실제 성공을 확인했으나 공급자 실패도 있었으며 성공분 합계를 전체 소비량으로 단정하지 않는다.
- 일부 클라우드 C 호출은 Google HTTP 503 또는 검증 실패로 중단됐다. 자동 재시도·가짜 결과 생성은 하지 않는다. 이후 별도 수동 검증에서 최종 3.1 모델의 클라우드 C 추천 마케팅 3건(각 근거 2/2/1개, 19,501 tokens)과 캐시·소유권 검사가 성공했다. 최종 A/B/C 모두 클라우드 성공 확인, `.buildlog/cloud-ai-qa-state.json` complete=true. 공급자 일시 오류가 다시 발생하지 않는다는 보장은 아니다.
- 휴대폰에서 USB reverse 없이 클라우드 계정 로그인·전체 공고 40건·동의 후 AI 추천 3건 표시를 확인했다. 실제 설치 버전 0.2.3/code7. 새 APK를 다시 설치해 일시적 503을 비활성 설정으로 잘못 안내하던 문구도 수정했다.
- 최종 모델 변경 후에도 휴대폰 추천 3건 표시를 재확인했다. 확인한 앱 프로세스 최근 300개 로그의 FATAL/Unhandled/Flutter 오류 패턴은 0건. 실기기 화면은 Git 제외 `.buildlog/v023-final.png`에 보관한다.
- APK: `C:\app_project\release\v0.2.3\specmoa-prototype-v0.2.3.apk`.
- SHA-256: `b99f1569574cf76b0c2b689d419c1a5a9d71c3e6db99c1d388f23959c95b552b`.
- 생성·검증용 전체 원문이나 비밀번호·토큰·키를 Git에 저장하지 않는다. 백업·캐시·검증 상태 파일은 Git 제외이며 APK에는 API 주소만 포함한다.
- 현재 새 APK의 GitHub 공개 릴리스는 생성하지 않았다. 소스·이미지·배포 기록은 main과 기존 버전 브랜치에 저장한다.
