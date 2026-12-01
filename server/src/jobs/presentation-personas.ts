import { SpecType } from '../specs/spec-types';
import { normalizeSpecData } from '../specs/spec-field-policy';

const certificate = (name: string, issuer: string) => ({
  type: SpecType.CERTIFICATION,
  data: { name, issuer, acquiredOn: '2025-08-20', lifetime: true },
});
const education = (school: string, major: string, gpa: number) => ({
  type: SpecType.EDUCATION_RECORD,
  data: { school, major, degree: '학사', academicStatus: '졸업예정', gpaScale: 4.5, gpa },
});

// Entirely fictional presentation fixtures, not claims about real students or credential holders.
export const PRESENTATION_PERSONAS = [
  {
    key: 'a', email: 'a@specmoa.test', displayName: '대학생 A · IT 개발',
    desiredOccupations: ['backend', 'frontend'],
    summary: '가상 모아대학교 컴퓨터공학과 4학년. 웹·서버 개발 신입을 희망하며 팀 프로젝트에서 API와 DB 구현을 담당한 인물.',
    specs: [
      education('가상 모아대학교', '컴퓨터공학과', 3.8),
      certificate('정보처리기사', '가상 등록 · 한국산업인력공단'),
      certificate('SQLD', '가상 등록 · 한국데이터산업진흥원'),
      certificate('리눅스마스터 2급', '가상 등록 · 한국정보통신진흥협회'),
      { type: SpecType.LANGUAGE_SCORE, data: { exam: 'TOEIC', score: 780, testedOn: '2025-09-10' } },
      { type: SpecType.PROJECT, data: {
        name: '[가상 포트폴리오] 교내 공동구매 웹 서비스', projectType: '캡스톤/졸업작품',
        startedMonth: '2025-03', endedMonth: '2025-08', ongoing: false, role: '백엔드 개발 및 DB 설계', teamSize: '2~4인 팀',
        situation: '교내 공동구매 주문을 수작업으로 집계해 누락이 발생했습니다.',
        task: '주문과 결제 상태를 관리하는 사용자 서비스 API와 데이터베이스를 개발했습니다.',
        action: 'TypeScript와 NestJS로 인증·주문 REST API를 구현하고 PostgreSQL 테이블과 인덱스를 설계했습니다. React 화면과 API를 연동하고 테스트했습니다.',
        result: '가상 부하 테스트에서 주문 조회 시간을 35% 줄이고 중복 주문을 방지했습니다.',
        skills: ['TypeScript', 'NestJS', 'PostgreSQL', 'React', 'Git'],
      } },
      { type: SpecType.WORK_EXPERIENCE, data: {
        company: '[가상기업] 모아소프트', employmentType: '인턴', departmentRole: '플랫폼 개발팀 · 백엔드 인턴',
        startedMonth: '2025-07', endedMonth: '2025-08', ongoing: false,
        summary: 'NestJS 사용자 서비스 API와 PostgreSQL 데이터베이스 개발을 보조하고 API 테스트와 오류 재현을 담당했습니다.',
        achievements: '가상 서비스의 API 자동 테스트 25개와 운영 문서를 작성했습니다.',
        troubleshooting: '중복 요청으로 발생한 데이터 불일치를 트랜잭션과 요청 식별자로 해결했습니다.',
      } },
      { type: SpecType.TRAINING, data: {
        name: '[가상] 클라우드 웹 개발 실습', institution: '가상 모아교육원', trainingType: '온라인 코스/직무교육',
        hours: 120, startedOn: '2025-01-06', completedOn: '2025-02-28',
        skills: ['JavaScript', 'React', 'HTML', 'Linux'], summary: '웹 화면과 서버 통신, Linux 배포 및 Git 협업을 실습했습니다.',
      } },
    ],
  },
  {
    key: 'b', email: 'b@specmoa.test', displayName: '대학생 B · 생산·설비',
    desiredOccupations: ['mechanical', 'electrical', 'safety'],
    summary: '가상 모아공과대학교 기계공학과 4학년. 생산 현장과 설비·공정·안전 직군을 희망하며 도면 및 현장 실습 경험을 가진 인물.',
    specs: [
      education('가상 모아공과대학교', '기계공학과', 3.6),
      certificate('산업안전기사', '가상 등록 · 한국산업인력공단'),
      certificate('전기기사', '가상 등록 · 한국산업인력공단'),
      certificate('지게차운전기능사', '가상 등록 · 한국산업인력공단'),
      certificate('일반기계기사', '가상 등록 · 한국산업인력공단'),
      { type: SpecType.PROJECT, data: {
        name: '[가상 포트폴리오] 소형 조립라인 설비 개선', projectType: '캡스톤/졸업작품',
        startedMonth: '2025-03', endedMonth: '2025-09', ongoing: false, role: '설비 도면 설계 및 공정 검토', teamSize: '2~4인 팀',
        situation: '교내 실습용 조립라인에서 부품 이동 동선과 설비 점검 절차가 비효율적이었습니다.',
        task: '기계 부품 도면과 시제품 검토를 통해 생산성과 안전성을 개선했습니다.',
        action: 'AutoCAD와 SolidWorks로 부품 도면을 작성하고 시제품을 검토했습니다. 설비점검 체크리스트와 위험성 평가, 안전교육 자료를 작성했습니다.',
        result: '가상 공정 시뮬레이션에서 작업 동선을 18% 줄이고 안전 점검 누락을 개선했습니다.',
        skills: ['AutoCAD', 'SolidWorks', '기계도면', '설비점검', '위험성 평가'],
      } },
      { type: SpecType.WORK_EXPERIENCE, data: {
        company: '[가상기업] 모아정밀', employmentType: '인턴', departmentRole: '생산기술팀 · 현장실습생',
        startedMonth: '2025-07', endedMonth: '2025-08', ongoing: false,
        summary: '생산 설비점검과 예방 정비를 보조하고 기계도면·전기도면 확인, 불량 원인 기록과 안전관리 업무를 수행했습니다.',
        achievements: '가상 실습 과정에서 설비 점검 항목 30개를 표준화하고 위험성 평가 보고서를 작성했습니다.',
        troubleshooting: '도면과 실제 부품 규격을 비교해 조립 불량 원인을 찾아 개선안을 제안했습니다.',
      } },
      { type: SpecType.TRAINING, data: {
        name: '[가상] 스마트팩토리 설비 실습', institution: '가상 모아기술교육원', trainingType: '기업 주관 아카데미',
        hours: 160, startedOn: '2025-01-06', completedOn: '2025-02-28',
        skills: ['전기도면', '설비점검', '안전관리', '문서작성'],
        summary: '전기설비 점검, 위험성 평가, 생산 공정 품질 기록과 안전교육을 실습했습니다.',
      } },
    ],
  },
  {
    key: 'c', email: 'c@specmoa.test', displayName: '대학생 C · 마케팅·영업',
    desiredOccupations: ['marketing'],
    summary: '가상 모아경영대학교 경영학과 4학년. 마케팅·영업을 희망하며 콘텐츠 캠페인과 고객 분석 경험을 가진 인물.',
    specs: [
      education('가상 모아경영대학교', '경영학과 마케팅 전공', 3.9),
      certificate('검색광고마케터 1급', '가상 등록 · 한국정보통신진흥협회'),
      certificate('컴퓨터활용능력 2급', '가상 등록 · 대한상공회의소'),
      certificate('유통관리사 2급', '가상 등록 · 대한상공회의소'),
      { type: SpecType.LANGUAGE_SCORE, data: { exam: 'TOEIC', score: 850, testedOn: '2025-10-15' } },
      { type: SpecType.PROJECT, data: {
        name: '[가상 포트폴리오] 지역 브랜드 디지털 캠페인', projectType: '교내 수업/동아리',
        startedMonth: '2025-04', endedMonth: '2025-09', ongoing: false, role: '콘텐츠 기획 및 캠페인 성과 분석', teamSize: '2~4인 팀',
        situation: '교내 모의 브랜드의 온라인 유입과 고객 문의가 적었습니다.',
        task: '고객군을 분석하고 콘텐츠와 광고 캠페인의 성과를 측정해 개선했습니다.',
        action: 'GA4로 유입 경로를 분석하고 Excel로 고객 설문과 전환 지표를 정리했습니다. 콘텐츠 기획, 광고 소재 A/B 테스트, 고객 제안서를 작성했습니다.',
        result: '가상 캠페인 실습에서 클릭률을 22% 개선하고 잠재 고객 문의 지표를 높였습니다.',
        skills: ['GA4', '콘텐츠 기획', 'Excel', '고객 분석', '제안서 작성'],
      } },
      { type: SpecType.WORK_EXPERIENCE, data: {
        company: '[가상기업] 모아브랜드', employmentType: '인턴', departmentRole: '마케팅·영업지원팀 · 인턴',
        startedMonth: '2025-07', endedMonth: '2025-08', ongoing: false,
        summary: '디지털 마케팅 콘텐츠 기획과 캠페인 성과 분석, 영업 제안서 작성 및 고객 문의 분류를 보조했습니다.',
        achievements: '가상 실습에서 콘텐츠 달력과 Excel 고객 관리표를 만들고 주간 마케팅 보고서를 작성했습니다.',
        troubleshooting: '광고 유입과 고객 문의를 비교해 캠페인별 메시지와 영업 제안 내용을 개선했습니다.',
      } },
      { type: SpecType.EXTERNAL_ACTIVITY, data: {
        name: '[가상] 지역 브랜드 대학생 서포터즈', organizer: '가상 모아상생센터', activityType: '기업 서포터즈/기자단',
        startedMonth: '2025-03', endedMonth: '2025-06', ongoing: false, role: '콘텐츠 기획 및 고객 인터뷰',
        description: '지역 브랜드의 고객 인터뷰와 SNS 콘텐츠 기획, 행사 판매 보조 및 고객 반응 분석을 진행했습니다.',
      } },
    ],
  },
];

export function validatedPresentationPersonas() {
  return PRESENTATION_PERSONAS.map(person => ({ ...person,
    specs: person.specs.map(spec => ({ type: spec.type, data: normalizeSpecData(spec.type, spec.data) })),
  }));
}
