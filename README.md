# Admin Template

React 19 + Vite + Tailwind CSS v4 + shadcn/ui 기반 어드민 대시보드 템플릿.

## Stack

- **React 19** + TypeScript
- **Vite 7** (빌드 & 개발 서버)
- **Tailwind CSS v4** + shadcn/ui (new-york style)
- **TanStack Query 5** (서버 상태 관리)
- **React Router 7** (라우팅)
- **Axios** (HTTP 클라이언트, JWT 인터셉터 내장)
- **Lucide Icons**

## Features

- Sidebar layout (collapsible, responsive)
- Breadcrumb navigation
- JWT 인증 (login, token refresh, protected routes)
- 예시 CRUD 페이지 (Posts: list + form)
- Delete confirmation dialog
- URL-synced search filters (`useFilters` hook)
- Pagination (TanStack Table compatible)

## Quick Start

```bash
# 1. 이 템플릿으로 새 레포 생성 (GitHub "Use this template")

# 2. 의존성 설치
pnpm install

# 3. 개발 서버
pnpm dev
```

## Customization

### 1. 프로젝트 정보 변경

- `index.html` — `<title>` 변경
- `src/components/app-sidebar.tsx` — 로고, 프로젝트명, 네비게이션 메뉴
- `src/components/page-breadcrumb.tsx` — pathNames 매핑
- `src/pages/login.tsx` — 로고, 텍스트

### 2. API 연결

- `src/lib/api.ts` — baseURL, 엔드포인트, 타입 정의
- `vite.config.ts` — proxy 대상 서버 주소

### 3. 새 CRUD 페이지 추가

1. `src/lib/api.ts`에 타입 + API 메서드 추가
2. `src/hooks/use-{resource}.ts` — TanStack Query 훅
3. `src/pages/{resource}-list.tsx` — 목록 페이지 (post-list.tsx 참고)
4. `src/pages/{resource}-form.tsx` — 생성/수정 폼 (post-form.tsx 참고)
5. `src/main.tsx`에 라우트 추가
6. `src/components/app-sidebar.tsx`에 메뉴 추가
7. `src/components/page-breadcrumb.tsx`에 pathNames 추가

### 4. 검색 필터 추가 (useFilters)

#### 필터 정의

`src/filters/{resource}-filters.ts`에 필터 필드를 선언:

```tsx
import type { FilterDef } from '@/hooks/use-filters';

export const orderFilters = {
  status:     { default: '',     parse: 'string',  label: 'Status' },
  customerId: { default: '',     parse: 'number',  label: 'Customer' },
  isPaid:     { default: 'true', parse: 'boolean', label: 'Paid' },
  tags:       { default: '',     parse: 'array',   label: 'Tags' },
} satisfies Record<string, FilterDef>;
```

#### 페이지에서 사용

```tsx
const filters = useFilters({
  fields: orderFilters,
  pagination: { page: { default: '1' }, limit: { default: '20' } },
  mode: 'manual',  // 'immediate' | 'manual'
});

// filters.values        — 현재 필터 상태 (string)
// filters.set(key, val) — 단일 필드 변경
// filters.setMany({})   — 여러 필드 동시 변경
// filters.apply()       — URL에 반영 (manual mode, push)
// filters.reset()       — 전체 초기화 (push)
// filters.isDirty       — apply 전 변경 있는지
// filters.serverParams  — 서버 전달용 (parse 적용, 빈 값 제거)
// filters.pagination    — TanStack Table용 { pageIndex, pageSize }
// filters.onPaginationChange — TanStack Table에 전달
```

#### 동작 규칙

- **mode: manual** — 검색 버튼 클릭 시 URL 반영 (push)
- **mode: immediate** — 값 변경 즉시 URL 반영 (replace)
- **pagination** — 모드와 무관하게 즉시 URL 반영 (replace)
- **초기 진입** — default 값을 URL에 세팅 (replace)
- **검색/초기화** — page를 1로 리셋
- **관리하지 않는 querystring** (예: `?language=ko`)은 보존됨

#### 필터 UI 배치

레이아웃은 페이지에서 자유롭게 구성:

```tsx
{/* 한 줄 가로 배치 — 필터 적을 때 */}
<div className="flex gap-3">
  <Input value={filters.values.search}
         onChange={e => filters.set('search', e.target.value)} />
  <Select value={filters.values.status || 'all'}
          onValueChange={v => filters.set('status', v === 'all' ? '' : v)}>
    ...
  </Select>
  <Button onClick={filters.apply} disabled={!filters.isDirty}>Search</Button>
  <Button variant="outline" onClick={filters.reset}>Reset</Button>
</div>

{/* 그리드 배치 — 필터 많을 때 */}
<Card>
  <CardContent className="grid grid-cols-2 gap-4 pt-6">
    ...filters
  </CardContent>
  <CardFooter className="justify-end gap-2">
    <Button variant="outline" onClick={filters.reset}>Reset</Button>
    <Button onClick={filters.apply}>Search</Button>
  </CardFooter>
</Card>
```

### 5. shadcn/ui 컴포넌트 추가

```bash
npx shadcn add [component-name]
```

### 5. 디자인 토큰 변경

`src/index.css`의 `:root` 블록에서 oklch 컬러값 수정.

## Project Structure

```
src/
├── components/
│   ├── ui/              # shadcn/ui 컴포넌트
│   ├── app-sidebar.tsx  # 사이드바 (메뉴 구조)
│   ├── layout.tsx       # 레이아웃 (sidebar + header + main)
│   ├── page-breadcrumb.tsx
│   └── delete-dialog.tsx
├── filters/
│   └── post-filters.ts  # 페이지별 필터 정의
├── hooks/
│   ├── use-debounce.ts
│   ├── use-filters.ts   # URL-synced 검색 필터 hook
│   └── use-posts.ts     # 예시 CRUD 훅
├── lib/
│   ├── api.ts           # Axios 클라이언트 + API 메서드
│   ├── auth.tsx         # AuthProvider + useAuth
│   └── utils.ts         # cn() 헬퍼
├── pages/
│   ├── login.tsx
│   ├── post-list.tsx    # 예시 목록 페이지
│   └── post-form.tsx    # 예시 폼 페이지
├── index.css            # 디자인 토큰 + Tailwind
└── main.tsx             # 라우터 + providers
```
