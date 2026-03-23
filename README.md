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
- Debounced search
- Pagination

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

### 4. shadcn/ui 컴포넌트 추가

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
├── hooks/
│   ├── use-debounce.ts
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
