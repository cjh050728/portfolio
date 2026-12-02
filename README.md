# BUILD. SOLVE. GROW.
### 최주희의 바이브코딩 포트폴리오

문제를 발견하고, AI와 함께 해결하며, 아이디어를 현실로 만드는 과정.

**사이트:** https://cjh050728.github.io/portfolio/

## 구성
- **INTRO** 소개, GitHub 바로가기
- **PROJECT ARCHIVE** 프로젝트 카드, 검색, 카테고리·기술 스택 필터
- **MY WORKFLOW** DISCOVER → DEFINE → PROMPT → BUILD → TEST → IMPROVE
- **AI & PROMPT ENGINEERING** 프로젝트별 프롬프트 기록 모음
- **GITHUB** 공개 저장소 불러오기 → 포트폴리오에 등록
- 프로젝트 상세: OVERVIEW · WHY I STARTED · PROBLEM · SOLUTION · AI PROMPT LOG · KEY FEATURES · RESULT · DEMO & SOURCE

## 파일
| 파일 | 역할 |
|---|---|
| `index.html` | 화면 틀 |
| `css/style.css` | 디자인 (색은 맨 위 `:root`) |
| `js/seed.js` | **프로젝트 데이터** — 새 프로젝트는 여기 목록에 추가 |
| `js/store.js` | 저장 담당 (지금은 localStorage, 나중에 DB 어댑터로 교체 가능) |
| `js/app.js` | 화면과 기능 |

## 프로젝트 추가하는 법
- 주소 끝에 `#admin`을 붙이면 추가·수정·삭제 버튼이 보여요. (`#admin-off`로 다시 숨김)
- 사이트에서 **＋ 프로젝트 추가** → 이 브라우저에 저장돼요.
- 모두에게 보이게 하려면 사이트 아래 **데이터 내보내기**로 복사한 `projects` 내용을 `js/seed.js`의 `PORTFOLIO_SEED`에 넣고 다시 올려요.

확인되지 않은 칸은 비워 두고 화면에 '입력 대기'로 보여 줘요.
