# Hardware PCB Design Guide

주니어 하드웨어 엔지니어와 SW/FW 개발자를 위한 인터랙티브 하드웨어 설계 리뷰 가이드.

## 개발

```bash
npm install
npm run dev          # http://localhost:4321/pcb
npm run build        # dist/<base>/ + Pagefind 검색 인덱스
npm test             # vitest 단위 테스트
npm run check        # TypeScript 타입 체크 (src/lib, tests)
npm run check:links  # 빌드 결과의 내부 링크 · 앵커 검사 (build 후 실행)
```

검색(⌘K)은 Pagefind 인덱스가 필요하므로 `npm run build` 결과물에서만 동작합니다 (`dev` 서버에서는 안내 문구 표시).

## 배포 설정 (환경 변수)

같은 소스로 여러 호스트에 배포할 수 있습니다. 예시는 `.env.example` 참고.

| 변수 | 기본값 | 설명 |
|--|--|--|
| `BASE_PATH` | `/pcb` | 사이트가 놓이는 경로. `/` 로 시작, `/` 로 끝나지 않게 |
| `SITE_URL` | `https://hulryung.com` | canonical · sitemap 에 쓰이는 origin |
| `BRAND_X_HANDLE` | `hulryung` | footer 의 X 계정 |
| `BRAND_EMAIL` | `hulryung@gmail.com` | footer 연락처 |
| `BRAND_WEBSITE` | (없음) | 설정 시 footer 세 번째 칸에 표시 |
| `BRAND_REPO_URL` | (없음) | 공개 저장소 URL. 설정 시 changelog 페이지에 CHANGELOG.md 링크 표시 |

**내부 링크 규칙**: 소스에서는 항상 `/pcb/...` 로 씁니다 (markdown 링크 · `href` · 이미지 `src` 모두). `scripts/build.sh` 가 빌드 후 `BASE_PATH` 로 치환합니다. 접두어를 빼먹으면 `npm run check:links` 가 잡아냅니다.

## 아키텍처

- Astro + Svelte 5 (인터랙티브 섹션만 island)
- Apache ECharts (시간·주파수 차트 통일)
- MDX 로 토픽 작성, 공통 레이아웃 `src/layouts/TopicLayout.astro`
- 계산 로직은 `src/lib/<영역>/` 에 순수 함수로 (vitest 로 단위 테스트), 위젯은 표시만 담당
- 페이지 공통 껍데기 (head · sidebar · 검색 · footer) 는 `src/layouts/BaseLayout.astro`

## 다크 모드

`<html>` 의 `.dark` 클래스로 전환합니다 (OS 설정을 따르고, 토글 선택은 localStorage 에 저장). 구현은 `src/styles/global.css` 한 곳에 있습니다.

- 컴포넌트는 **라이트 테마 클래스만** 씁니다 (`bg-white`, `text-slate-900`, `bg-amber-50` …). 다크에서는 이 클래스들이 읽는 팔레트 변수(`--color-*`)를 다시 지정하므로 `dark:` 변형을 따로 붙일 필요가 없습니다.
- 색을 하드코딩한 인라인 SVG 도면과 ECharts 캔버스는 `invert + hue-rotate(180deg)` 필터로 색상은 유지하고 밝기만 뒤집습니다. 새 도면도 라이트 기준 색으로 그리면 됩니다.
- 라이트에서 일부러 어두운 요소(`bg-slate-950`)는 예외 규칙으로 유지합니다. 사용 중인 색 계열(slate · indigo · emerald · amber · rose · sky · violet) 외의 계열을 새로 쓰면 다크 팔레트에 추가해야 합니다.

## 새 토픽 추가하기

1. `src/lib/content/topics.ts` 에 `Topic` 엔트리 추가하고 `TOPICS` 와 `CATEGORIES` 양쪽에 등록 (사이드바 · 홈 · 이전/다음 링크가 여기서 생성됨)
2. `src/pages/<slug>.mdx` 생성. `decoupling-capacitor.mdx` 복사 후 수정. **주의**: import 들은 파일 최상단에 두고 `---` frontmatter 펜스로 감싸지 말 것 (Astro MDX의 import 해석 이슈).
3. 7 섹션 구조 유지 (HERO · §1 TL;DR · §2 개념 · §3 탐색1 · §4 탐색2 · §5 검증 · §6 체크리스트 · §7 더 깊이)
4. 필요한 일러스트는 `src/components/concept/<Topic>*.astro` 로
5. 필요한 인터랙티브는 `src/components/sim/<Topic>*.svelte` 로 (ECharts 패턴 따라)

## 디자인 철학 (3-레이어)

1. **개념 (Layer 1)** — SVG 일러스트로 직관
2. **탐색 (Layer 2)** — 슬라이더로 "내가 만져봄"
3. **검증 (Layer 3)** — 실측으로 "현실에서도 그렇다"

시뮬레이션은 교육용 직관 모델. SPICE 수준 정확도 아님. 수치는 ±30% 정도만 신뢰할 것.

## 라이선스

(초기 릴리즈 시 결정 예정)
