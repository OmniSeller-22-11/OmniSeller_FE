# AGENT_CODE_STRUCTURE.md — OmniSeller Frontend

## 1. Purpose

These rules guide AI coding agents working on this React + TypeScript frontend. Read this file before every task.

## 2. Tech Stack

- React 19, TypeScript, Vite 8
- Tailwind CSS 4 (via @tailwindcss/vite plugin)
- Lucide React (icons)
- React Router DOM (for routing — must be added)
- Axios (for API calls — must be added)

## 3. Folder Structure (target — restructure from current Stitch export)

```
src/
├── api/                  ← Axios instance + per-feature API functions
│   ├── axiosInstance.ts   ← base URL, interceptors (attach JWT, handle 401 refresh)
│   ├── authApi.ts         ← register, login, refresh, logout
│   ├── workspaceApi.ts
│   ├── shopApi.ts
│   ├── productApi.ts
│   └── ...
├── hooks/                ← Custom React hooks
│   ├── useAuth.ts         ← wraps AuthContext: login, logout, register, isAuthenticated
│   └── useApi.ts          ← generic fetch hook with loading/error state
├── contexts/             ← React Context providers
│   └── AuthContext.tsx    ← stores accessToken, user info, workspace; handles refresh
├── pages/                ← Route-level components (one per route)
│   ├── auth/
│   │   ├── LoginPage.tsx
│   │   └── RegisterPage.tsx
│   ├── onboarding/
│   │   ├── PlanPage.tsx
│   │   └── ConnectPage.tsx
│   ├── dashboard/
│   │   ├── OverviewPage.tsx
│   │   ├── ProductsPage.tsx
│   │   ├── StoresPage.tsx
│   │   └── AiTasksPage.tsx
│   └── settings/
│       ├── PlansPage.tsx
│       ├── StaffPage.tsx
│       └── ActivityPage.tsx
├── components/           ← Reusable UI components
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   ├── Header.tsx
│   │   └── DashboardLayout.tsx    ← sidebar + header + <Outlet/>
│   ├── ui/
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Modal.tsx
│   │   ├── Drawer.tsx
│   │   ├── Badge.tsx
│   │   ├── StatusPill.tsx
│   │   └── DataTable.tsx
│   └── shared/
│       ├── ProtectedRoute.tsx     ← redirect to login if not authenticated
│       └── OnboardingRoute.tsx    ← redirect to connect if no shops
├── services/             ← Business logic helpers (pure functions, no React)
│   └── moneyFormatter.ts  ← format VND: 1.250.000₫, 842,6M₫
├── utils/                ← Generic utilities
│   └── tokenStorage.ts   ← get/set/clear tokens from localStorage
├── types/                ← TypeScript interfaces and enums
│   ├── auth.ts
│   ├── shop.ts
│   ├── product.ts
│   └── ...
├── App.tsx               ← React Router routes definition
└── main.tsx              ← entry point
```

## 4. Routing (React Router v7)

```
/login                → LoginPage (public)
/register             → RegisterPage (public)
/onboarding/plan      → PlanPage (authenticated, no workspace check)
/onboarding/connect   → ConnectPage (authenticated)
/                     → DashboardLayout wrapper
  /overview           → OverviewPage
  /products           → ProductsPage
  /stores             → StoresPage
  /ai-tasks           → AiTasksPage
  /settings/plans     → PlansPage
  /settings/staff     → StaffPage
  /settings/activity  → ActivityPage
```

## 5. Auth Flow (Frontend)

1. Register/Login → receive `{ accessToken, refreshToken, user, workspace }` from BE.
2. Store tokens in localStorage via `tokenStorage.ts`.
3. `AuthContext` holds current user/workspace/tokens in state.
4. `axiosInstance` request interceptor: attach `Authorization: Bearer <accessToken>`.
5. `axiosInstance` response interceptor: on 401, call `/api/auth/refresh` with refreshToken → if success, retry original request with new accessToken; if fail, redirect to `/login`.
6. `ProtectedRoute` checks `AuthContext.isAuthenticated` → redirect `/login` if false.
7. Logout: call `DELETE /api/auth/logout`, clear localStorage, reset AuthContext, redirect `/login`.

## 6. API Calls

- All API calls go through `axiosInstance` (never raw `fetch`).
- Per-feature API files export async functions: `authApi.login(email, password)`.
- Pages call API functions, not Axios directly.
- Handle loading and error states in pages using `useState` or custom `useApi` hook.

## 7. Design System (from Stitch — keep consistent)

- Primary: #5B3FD9 (Violet). Surface: #FFFFFF. Background: #F6F4FF.
- Text: #211D3B (primary), #6B6785 (secondary). Border: #E4E1F0.
- Status: #12A150 (good), #D98E04 (warning), #D92D20 (risk).
- Channel: Shopee #EE4D2D, TikTok #161823, Website #F59E0B.
- Font: Be Vietnam Pro (headings 600), Inter (body). Sizes: 12/14/16/20/28.
- Border radius: input/button 8px, card 12px, modal 16px.
- All text in Vietnamese. Money format: 1.250.000₫. Short: 842,6M₫.

## 8. Component Rules

- Pages are route-level, contain layout and data fetching logic.
- Components are reusable UI pieces, receive data via props.
- No API calls inside components (only in pages or hooks).
- Use TypeScript interfaces for all props.
- No `any` type. Prefer explicit interfaces.

## 9. Error Handling

- API errors: catch in page, show toast or inline error message.
- Form validation: client-side with HTML5 + custom logic before submit; server validation errors displayed per-field.
- Network errors: show "Không thể kết nối đến máy chủ. Vui lòng thử lại."
- 403 Forbidden: show "Bạn không có quyền thực hiện thao tác này."
- 404 Not Found: show empty state with action suggestion.

## 10. Do Not

- Do not use `@google/genai` in production code (Stitch artifact, remove it).
- Do not use `ScreenSwitcherBar` component (Stitch debug tool, remove it).
- Do not store mock data in `src/data/mockData.ts` after connecting to real API (keep only for seeding/demo).
- Do not hard-code API base URL (use env variable `VITE_API_BASE_URL`).
- Do not add comments to code. Express intent with clear names.
