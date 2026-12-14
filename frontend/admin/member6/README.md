# Member 6 – Admin Management Console

This is an additive admin console under `frontend/admin/member6/`. Existing project pages and microservices were not overwritten. It reuses the supplied `Website/Admin_pannel/styles` theme files copied into this folder's `theme/` directory.

## Run
1. Start MySQL and the existing services using their own setup instructions.
2. Start User Service (8081), Route Service (8082), Bus Service (8083).
3. Open `frontend/admin/member6/index.html` through a local static server (for example VS Code Live Server).
4. Sign in through the existing user login page; an authenticated account with role `ADMIN` is required. The existing login page stores `gobusToken` and `gobusUser` in localStorage.

## Existing APIs used
- User: `GET /api/admin/users`, `PATCH /api/admin/users/{id}/status`, `DELETE /api/admin/users/{id}`, `GET /api/users/me`, `POST /api/auth/logout` on `http://localhost:8081`.
- Bus: `GET /api/buses` on `http://localhost:8083`.
- Route: `GET /api/routes` on `http://localhost:8082`.
- Payment: `GET /api/payments` configured to `http://localhost:8084` by default.

## Known integration blockers (verified from supplied source configuration)
- The supplied local package now configures Bus Service on port `8083` and Payment Service on port `8084`. Confirm this port allocation with the Payment Service owner before merging. The admin console uses `http://localhost:8084/api` as its default payment API base.
- No Booking Service or booking REST controller/API was present in the supplied repository files. Booking management is therefore not represented as working functionality.
- The supplied local run was checked: all four services started, the dashboard showed all APIs responding, and the Users list request returned HTTP 200. Bus and Payment lists were empty because no records were present. User write actions and every endpoint were not independently verified; repeat tests after integration.
- Existing User Service authentication is token-based; this console checks for a logged-in user with role `ADMIN`. Authorization enforcement remains in the existing User Service for admin user endpoints. Bus/Route/Payment APIs as supplied do not show admin-role enforcement; do not expose these endpoints publicly in a production deployment without adding server-side authorization with the owning members.

## Security
Do not commit real database credentials. The distribution copy of service properties has secrets replaced with environment-variable placeholders; set local environment variables on each developer machine. Never store card numbers or CVV.
