# User Management Microservice (Member 1)

| Item | Value |
|---|---|
| Folder | `backend/user-service` |
| Port | `8081` |
| Database | `gobus_user_db` (MySQL) |
| Base URL | `http://localhost:8081/api` |
| Default admin | `admin@gobus.com` / `Admin@123` (change in `application.properties`) |

## Run

```
cd backend/user-service
mvn spring-boot:run
```

## Endpoints

| Method | URL | Auth | Success |
|---|---|---|---|
| POST | `/api/auth/register` | none | 201 |
| POST | `/api/auth/login` | none | 200 (returns token) |
| POST | `/api/auth/logout` | user | 200 |
| GET | `/api/users/me` | user | 200 |
| PUT | `/api/users/me` | user | 200 |
| PUT | `/api/users/me/password` | user | 200 |
| GET | `/api/admin/users` | admin | 200 |
| GET | `/api/admin/users/{id}` | admin | 200 |
| PATCH | `/api/admin/users/{id}/status` | admin | 200 |
| DELETE | `/api/admin/users/{id}` | admin | 200 |

Auth header: `Authorization: Bearer <token>`

## Error codes

| Code | When |
|---|---|
| 400 | Validation failed, wrong current password |
| 401 | No token, bad token, wrong email or password |
| 403 | Account disabled, or not an admin |
| 404 | User not found |
| 409 | Email already registered |

## Validation rules

- Full name: 3-100 characters
- Email: valid format, unique
- Phone: `0771234567` or `+94771234567`
- Password: 8-50 characters, at least one letter and one number

## Security

- Passwords hashed with BCrypt
- Password never returned in any response
- Login creates a random 64-character token; logout deletes it
- Disabling a user also logs them out

## Frontend pages

| Page | Purpose |
|---|---|
| `frontend/user/login.html` | Login (admins go to admin profile) |
| `frontend/user/register.html` | Register |
| `frontend/user/profile.html` | View/edit profile, logout |
| `frontend/user/change-password.html` | Change password |
| `frontend/admin/profile.html` | Admin profile |
| `frontend/admin/users.html` | Manage user accounts |

Other services can check a user by calling `GET /api/users/me` with the same token.

## Postman

Import `GoBus-User-Service.postman_collection.json` and run the collection in order.
