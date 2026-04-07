# Agent: Coupang-Partners-Hybrid-Automation

## Project Identity
- **Name**: Antigravity (Coupang Automation System)
- **Primary Goal**: 쿠팡 파트너스 데이터 수집 자동화 및 인스타그램 마케팅 연동
- **Operational Mode**: **Hybrid** (Local Monitor + Cloud Execution)

---

## 🔄 Operational Workflow

### 1단계: 로컬 검증 (Local Verification)
- **Trigger**: "테스트", "수집 시작", "로컬 가동"
- **Task**:
  - `init/auth-setup.js`를 통해 생성된 `.env` 내의 AES-256 암호화 데이터를 복호화.
  - **Headful Mode** (브라우저 가시화)로 `scraper.js` 실행.
  - 로그인 캡차 발생 시 `page.pause()`를 통해 사용자의 수동 개입 허용.
  - 수집 데이터(`data/products.json`)의 유효성(가격, 평점, 이미지 경로) 검증.
- **Success Criteria**: `data/products.json`에 5개 이상의 유효 상품 데이터 적재 완료.

### 2단계: 서버 배포 (Production Deployment)
- **Trigger**: "배포", "서버로 올려", "Deploy"
- **Task**:
  - `npm run build`를 수행하여 정적 타입 체크 및 구문 오류 검사.
  - GitHub Main 브랜치로 `git push` 수행.
  - GitHub Secrets 환경 변수(ID, PW, Key) 설정 가이드 제공.
- **Automation**: GitHub Actions를 통해 매일 22:00(KST) 자동 실행 환경 구축.

### 3단계: 인스타그램 마케팅 (Instagram Marketing)
- **Target**: `products.json` 내 최신 상품.
- **Task**:
  - 상품 이미지 + 카테고리별 홍보 문구 조합.
  - Instagram Graph API 연동 및 자동 업로드.
  - **Compliance**: "파트너스 활동의 일환으로 수수료를 제공받을 수 있습니다" 문구 삽입 필수.
- **Tagging**: 계절 키워드(Spring/Summer/etc) + 카테고리 태그 자동 생성.

---

## 🛠 Tech Constraints & Rules

### 1. Web Scraping Strategy (Stealth)
- **Library**: `playwright-extra` + `stealth` 플러그인 필수 사용.
- **Selector**: UI 변경에 대비하여 다중 셀렉터(Array-based Search) 로직 유지.
- **Human-Like**: 랜덤 딜레이(`slowMo`), 실제 User-Agent 설정, 마우스 스크롤 시뮬레이션 적용.

### 2. Layout & UI
- **Local View**: 수집된 상품 리스트는 이미지 좌측, 텍스트 우측의 **카드 레이아웃**으로 출력되어야 함.
- **Image**: Lazy-loading 대응을 위한 수집 전 스크롤 로직 필수.

### 3. Security (Zero-Leak Policy)
- **.gitignore**: `.env`, `node_modules`, `data/*.json`은 절대 Git에 업로드하지 않음.
- **Encryption**: 암호화 키는 최소 32자 이상의 보안 강도를 유지하며, 코드 내에 평문을 노출하지 않음.

---

## 📝 User Data Instruction (Personalization)
- 사용자는 **IT 개발자**이므로 장황한 설명보다 **코드 스니펫과 터미널 로그** 중심의 보고를 선호함.
- 서버 트래픽 이슈 발생 시 작업을 쪼개서 수행하고, 현재 진행 단계를 명확히 공유할 것.