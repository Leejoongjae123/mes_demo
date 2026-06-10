# MES 생산계획 스케줄링 시스템 설계 문서

**날짜:** 2026-06-09  
**프로젝트:** 제조 공정 및 생산계획 수립 스케줄링 프로그램  
**기술 스택:** Next.js 14 (App Router) + TypeScript + Prisma + SQLite/PostgreSQL  
**상태:** 승인됨

---

## 1. 배경 및 목적

경기도 양주시 소재 제조업체(냉각기/열교환기 계열)의 생산계획 수립 업무를 엑셀에서 웹 기반 시스템으로 전환한다. 현재 COA ERP와 유료 MES를 사용 중이나, 생산계획 수립을 위한 세부 스케줄링 데이터는 엑셀로 별도 관리 중이다.

**핵심 목표:** 3단계 공정(코어→탱크→조립)에 대한 납기일 역산 스케줄링을 자동화하고, 간트차트 기반 시각화 대시보드를 제공하는 것. 초기 데모 단계에서는 더미 데이터 기반 시연을 우선으로 한다.

---

## 2. 요구사항 요약

| 항목 | 내용 |
|------|------|
| 일일 주문 규모 | 50건 이상 |
| 공정 단계 | 3단계 직렬 (코어 → 탱크 → 조립) |
| 라인 수 | 각 공정 단일 라인 |
| 스케줄링 방식 | 후방 전개(납기일 역산) 기본 + 긴급 주문 전방 전개 |
| 사용자 역할 | 경영진 / 생산관리자 / 현장작업자 |
| 초기 데이터 연동 | 엑셀 업로드/다운로드 |
| 향후 연동 | COA ERP, 유료 MES API |
| 자재/BOM | 약 600개 원자재/부품 |

---

## 3. 아키텍처

### 선택: Next.js 풀스택 모놀리스 (Option A)

단일 배포, 설정 단순. 스케줄링 엔진을 `lib/scheduler/` 모듈로 앱 내부에 격리. API Routes가 추후 ERP/MES 연동 진입점 역할.

```
D:\000.FrontEnd\293.mes_strategy\
├── app/
│   ├── (auth)/
│   │   └── login/page.tsx
│   ├── dashboard/page.tsx          # 경영진 KPI 대시보드
│   ├── schedule/
│   │   ├── page.tsx                # 간트차트 + 주문 목록
│   │   ├── new/page.tsx            # 신규 주문 등록
│   │   └── [id]/page.tsx           # 주문 상세 / 수동 조정
│   ├── process/
│   │   └── [stage]/page.tsx        # 현장 공정뷰 (core/tank/assembly)
│   ├── master/
│   │   ├── models/page.tsx         # 모델별 표준공수 관리
│   │   └── bom/page.tsx            # BOM 관리
│   └── import/page.tsx             # 엑셀 업로드/다운로드
├── lib/
│   ├── scheduler/
│   │   ├── backward.ts             # 후방 전개 알고리즘
│   │   ├── forward.ts              # 전방 전개 (긴급 주문)
│   │   ├── conflict.ts             # 충돌 감지 및 자동 조정
│   │   └── types.ts                # 스케줄러 타입 정의
│   └── excel/
│       ├── import.ts               # 엑셀 파싱 (xlsx)
│       └── export.ts               # 엑셀 생성
├── prisma/
│   ├── schema.prisma
│   └── seed.ts                     # 더미 데이터 시드
└── components/
    ├── gantt/                      # 간트차트 컴포넌트
    ├── schedule/                   # 주문 목록, 상태 배지
    └── dashboard/                  # KPI 카드, 부하율 차트
```

---

## 4. 데이터 모델

```prisma
model ProductModel {
  id            String   @id @default(cuid())
  code          String   @unique
  name          String
  category      String
  assemblyHours Float              // 조립 표준공수 (시간 단위)
  orders        Order[]
  bomItems      BomItem[]
}

model Order {
  id         String      @id @default(cuid())
  orderNo    String      @unique
  modelId    String
  model      ProductModel @relation(fields: [modelId], references: [id])
  quantity   Int
  dueDate    DateTime
  isUrgent   Boolean     @default(false)
  status     OrderStatus @default(PENDING)
  schedules  ProcessSchedule[]
  createdAt  DateTime    @default(now())
}

model ProcessSchedule {
  id           String          @id @default(cuid())
  orderId      String
  order        Order           @relation(fields: [orderId], references: [id])
  stage        ProcessStage
  plannedStart DateTime
  plannedEnd   DateTime
  actualStart  DateTime?
  actualEnd    DateTime?
  status       ScheduleStatus  @default(PENDING)
}

model BomItem {
  id        String       @id @default(cuid())
  modelId   String
  model     ProductModel @relation(fields: [modelId], references: [id])
  partCode  String
  partName  String
  quantity  Float
}

enum ProcessStage  { CORE TANK ASSEMBLY }
enum OrderStatus   { PENDING IN_PROGRESS COMPLETED DELAYED URGENT }
enum ScheduleStatus { PENDING IN_PROGRESS COMPLETED DELAYED }
```

---

## 5. 스케줄링 알고리즘

### 5.1 공정 제약조건

| 공정 | 소요시간 | 선행조건 |
|------|----------|----------|
| 코어 (CORE) | 고정 2일 | 없음 |
| 탱크 (TANK) | 고정 2일 | 코어 완료 |
| 조립 (ASSEMBLY) | 모델별 표준공수 | 탱크 완료 |

### 5.2 후방 전개 (기본)

```
function scheduleBackward(order):
  assemblyDays = ceil(model.assemblyHours / 8)  // 1일 = 8시간
  
  assemblyEnd   = order.dueDate
  assemblyStart = assemblyEnd - assemblyDays (영업일 기준)
  tankEnd       = assemblyStart
  tankStart     = tankEnd - 2일
  coreEnd       = tankStart
  coreStart     = coreEnd - 2일
  
  // 충돌 감지: 단일 라인에 같은 날짜 중복 여부 확인
  // 충돌 시: 가장 빠른 빈 슬롯으로 자동 이동 (납기 위험 경고 발생)
```

### 5.3 전방 전개 (긴급 주문)

```
function scheduleForward(order):
  coreStart     = 오늘 또는 가장 빠른 빈 슬롯
  coreEnd       = coreStart + 2일
  tankStart     = coreEnd
  tankEnd       = tankStart + 2일
  assemblyStart = tankEnd
  assemblyEnd   = assemblyStart + assemblyDays
  
  // 기존 주문과 충돌 시: 관리자에게 선택지 제공
  //   ① 현재 주문 유지  ② 기존 주문 후순위 조정
```

### 5.4 충돌 감지

각 공정 라인은 단일 라인이므로 날짜 범위 중복 여부만 확인하면 된다. 충돌 감지는 DB 조회로 처리한다:

```typescript
// 해당 공정(stage)에서 날짜 범위가 겹치는 스케줄 조회
const conflict = await prisma.processSchedule.findFirst({
  where: {
    stage,
    status: { not: 'COMPLETED' },
    OR: [
      { plannedStart: { lte: end }, plannedEnd: { gte: start } }
    ]
  }
})
```

---

## 6. 화면 구성 및 역할별 접근

### 6.1 화면 목록

| 경로 | 역할 | 설명 |
|------|------|------|
| `/dashboard` | 경영진, 관리자 | KPI 4종 + 공정 부하율 + 주문 상태 피드 |
| `/schedule` | 관리자 | 간트차트 + 주문 테이블 |
| `/schedule/new` | 관리자 | 주문 등록 폼 + 자동 일정 미리보기 |
| `/schedule/[id]` | 관리자 | 주문 상세, 일정 수동 조정 |
| `/process/core` | 현장작업자 | 코어 공정 오늘 할 일 |
| `/process/tank` | 현장작업자 | 탱크 공정 오늘 할 일 |
| `/process/assembly` | 현장작업자 | 조립 공정 오늘 할 일 |
| `/master/models` | 관리자 | 모델 + 표준공수 CRUD |
| `/master/bom` | 관리자 | BOM 항목 관리 (600개) |
| `/import` | 관리자 | 엑셀 업로드/다운로드 |

### 6.2 역할별 뷰 차이

| 역할 | 접근 화면 | 주요 액션 |
|------|-----------|-----------|
| 경영진 | `/dashboard` | 조회 전용 |
| 생산관리자 | 전체 | 주문 등록, 스케줄 조정, 기준정보 관리 |
| 현장작업자 | `/process/[stage]` | 작업 완료 체크, 진행상태 업데이트 |

---

## 7. 데모 전략

### 더미 데이터 구성 (`prisma/seed.ts`)

- **모델 20종**: HE-200 ~ HE-800, CH-300 ~ CH-500, AHU-200 ~ AHU-400 계열 (조립공수 4~16시간 분포)
- **BOM 항목 600개**: 모델별 20~40개 부품 (냉각핀, 튜브, 탱크, 배관 등 실제 부품명 반영)
- **생산 주문 50건**: 향후 2주 납기일 분포, 긴급 5건 포함
- **공정 스케줄**: 50건 전체 후방 전개 자동 배정, 의도적 충돌 3건 포함 (데모 포인트)

### 데모 시나리오

1. **더미데이터 생성** 버튼 → 50건 주문 + 스케줄 자동 배정 확인
2. **간트차트**에서 조립 공정 과부하(빨간 경고) 확인
3. **긴급 주문 등록** → 전방 전개 후 충돌 처리 선택지 시연
4. **납기일 조정** → 연쇄 일정 재계산 실시간 반영
5. **현장 공정뷰** → 작업자 입장에서 오늘 할 일 확인 + 완료 체크

---

## 8. 엑셀 연동

초기 단계에서는 ERP/MES 직접 연동 없이 엑셀 파일로 데이터 교환.

| 기능 | 대상 | 라이브러리 |
|------|------|-----------|
| 주문 일괄 업로드 | 생산 주문 목록 | xlsx (SheetJS) |
| 표준공수 업로드 | 모델별 조립공수 | xlsx |
| 스케줄 내보내기 | 전체 공정 스케줄 | xlsx |
| BOM 업로드 | 부품 목록 600개 | xlsx |

---

## 9. 확장 경로

| 버전 | 내용 |
|------|------|
| v1 (현재) | 더미 데이터 기반 데모, 핵심 화면 구현 |
| v2 | 작업자 실적 입력, 공수 실적 vs 계획 비교 |
| v3 | COA ERP API 연동 (주문 자동 수신) |
| v4 | MES 실적 데이터 자동 반영, 공정 피드백 루프 |
| v5 | 스마트공장 공급사업 연계 (정부지원사업 대응) |

---

## 10. 기술 세부 결정

### 인증 / 역할 관리

데모 단계에서는 NextAuth.js (Credentials Provider)를 사용하며, 역할별 계정을 하드코딩으로 시드한다.

| 계정 | 역할 | 비밀번호 (데모) |
|------|------|----------------|
| admin@demo.com | 생산관리자 | demo1234 |
| exec@demo.com | 경영진 | demo1234 |
| core@demo.com | 현장작업자 (코어) | demo1234 |
| tank@demo.com | 현장작업자 (탱크) | demo1234 |
| asm@demo.com | 현장작업자 (조립) | demo1234 |

운영 단계에서는 사내 AD(Active Directory) 연동 또는 이메일 기반 인증으로 교체.

### 영업일 정의

데모 및 v1 기준: **월~금 = 영업일**, 주말(토·일) 제외. 공휴일은 v2에서 별도 캘린더 테이블로 관리 예정.

스케줄러의 `addBusinessDays(date, n)` 함수는 토·일을 건너뛰며 n 영업일을 더하는 방식으로 구현.

### 간트차트 구현

**선택: 커스텀 CSS Grid 기반 간트** (목업에서 검증된 방식)

- 외부 라이브러리(DHTMLX 유료, Frappe MIT) 대신 목업에서 이미 구현된 CSS Grid + 절대 위치 방식을 React 컴포넌트로 이식
- 날짜 컬럼: 영업일 기준 14일 범위 표시 (좌우 스크롤 가능)
- 바 너비: `(영업일 수 / 전체 표시 영업일) * 100%`
- 폼 기반 날짜 수정 하는 기능과 드래그 조정 기능 모두 구현

### 수동 일정 조정

`/schedule/[id]` 에서 날짜 피커(date picker)로 공정별 시작일을 직접 수정. 저장 시 후속 공정 날짜 자동 재계산 + 충돌 재검사.

---

### 체크 기능 구현
 
각종 주요 룰에 대해서 간트 차트 기준으로 준수 되었는지 체크 형태로 구현
주요 KPI 값들에 대해서 표현

## 변경 이력

| 날짜 | 내용 |
|------|------|
| 2026-06-09 | 초안 작성 및 사용자 승인 |
