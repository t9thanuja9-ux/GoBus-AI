# GoBus-AI – Smart Bus Booking System

A Java Spring Boot microservices project with HTML, CSS and JavaScript frontends and MySQL databases.

## 1. Architecture and ports

| Component | Port | Database |
|---|---:|---|
| API Gateway | 8080 | — |
| User Service | 8081 | `gobus_user_db` |
| Route Service | 8082 | `gobus_route_db` |
| Bus Service | 8083 | `gobus_bus_db` |
| Booking Service | 8084 | `gobus_booking_db` |
| Payment Service | 8085 | `gobus_payment_db` |

All services use the same local MySQL server by default (`localhost:3306`) but separate databases. The Gateway forwards `/api/...` requests to the matching service.

## 2. Requirements

- Git
- JDK 21 (the User Service targets Java 17; JDK 21 can run it)
- MySQL Server 8.x
- Internet connection for the first Maven build (dependencies and Maven distribution download)
- A browser and a local static server such as VS Code Live Server

## 3. Clone the repository

```bash
git clone https://github.com/t9thanuja9-ux/GoBus-AI.git
cd GoBus-AI
```

## 4. Database configuration

Start MySQL Server. The services create their own databases and update tables automatically because `spring.jpa.hibernate.ddl-auto=update` is configured.

The default local database username is `root`. **Never commit your actual MySQL password.** Set the same environment variables in every terminal used to start a service.

### Windows PowerShell

**ALL part 1) User Service – port 8081 - 6) API Gateway – port 8080 power shell code use befor use this code same your pc**

```powershell
$env:DB_HOST="localhost"
$env:DB_PORT="3306"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="YOUR_LOCAL_MYSQL_PASSWORD"
$env:ADMIN_PASSWORD="SET_A_STRONG_ADMIN_PASSWORD"
```

Replace the example values on your own computer. Do not paste passwords into GitHub, README files, screenshots, or chat messages. If your MySQL root account has no password, set `$env:DB_PASSWORD=""`.

### macOS / Linux

```bash
export DB_HOST=localhost
export DB_PORT=3306
export DB_USERNAME=root
export DB_PASSWORD='YOUR_LOCAL_MYSQL_PASSWORD'
export ADMIN_PASSWORD='SET_A_STRONG_ADMIN_PASSWORD'
```

`.env.example` is a reference only; Spring Boot does not automatically load `.env`. Use the shell commands above or configure environment variables in your IDE run configuration.

## 5. Start the microservices

Open a separate terminal for each service. In each PowerShell terminal, set the database variables from section 4 before starting the service. Run the services in this order:

### 1) User Service – port 8081

```powershell
cd backend/user-service
.\mvnw.cmd spring-boot:run
```

### 2) Route Service – port 8082

```powershell
cd backend/route-service
.\mvnw.cmd spring-boot:run
```

### 3) Bus Service – port 8083

```powershell
cd backend/bus-service
.\mvnw.cmd spring-boot:run
```

### 4) Booking Service – port 8084

```powershell
cd backend/booking-service
.\mvnw.cmd spring-boot:run
```

### 5) Payment Service – port 8085

```powershell
cd backend/payment-service
.\mvnw.cmd spring-boot:run
```

### 6) API Gateway – port 8080

```powershell
cd backend/api-gateway
.\mvnw.cmd spring-boot:run
```

Keep all six terminals running. If a port is already in use, check which application owns it before stopping anything.

## 6. Open the frontend

Use VS Code Live Server or another static web server to open the frontend. For example, right-click `frontend/user/login.html` and choose **Open with Live Server**. The browser frontend API calls are configured to use the Gateway at `http://localhost:8080/api`.

Pages are under:
- `frontend/user/` – user-facing pages
- `frontend/admin/` – admin pages
- `frontend/admin/member6/` – additional admin management console

Do not open HTML files using `file://` if browser CORS restrictions prevent API requests.

## 7. API Gateway routes

| Gateway path | Target |
|---|---|
| `/api/auth/**` | User Service `8081` |
| `/api/users/**` | User Service `8081` |
| `/api/admin/users/**` | User Service `8081` |
| `/api/routes/**` | Route Service `8082` |
| `/api/buses/**` | Bus Service `8083` |
| `/api/bookings/**` | Booking Service `8084` |
| `/api/payments/**` | Payment Service `8085` |

Examples:
- `GET http://localhost:8080/api/routes`
- `GET http://localhost:8080/api/buses`
- `GET http://localhost:8080/api/bookings`
- `GET http://localhost:8080/api/payments`

An empty array (`[]`) means the endpoint responded successfully but currently has no records.

## 8. Initial admin account

The User Service seeds an administrator if `admin@gobus.com` does not already exist. The password is read from `ADMIN_PASSWORD`. Set a strong value before first startup. If an admin account already exists in the database, changing the environment variable will not update that existing account; use the password-change functionality or reset it through an approved database procedure.

## 8.1. Admin Login Details

Use the following email address to log in to the Admin Dashboard.

- **Admin Email:**    admin@gobus.com
- **Admin Password:**   123

**Important:** Set your admin password before starting the User Service. Do not share real passwords or commit them to the public GitHub repository.

## 9. Testing checklist

1. Confirm MySQL Server is running and the configured credentials work.
2. Confirm each service starts without `APPLICATION FAILED TO START`.
3. Check the Gateway is running on port 8080.
4. Test the direct service endpoint and the matching Gateway endpoint.
5. Register/login through the frontend.
6. Test route and bus listing, booking creation/update/cancellation, payment CRUD, and admin user actions with valid sample data.
7. Check browser Developer Tools → Console and Network for JavaScript errors, CORS failures, and non-2xx API responses.

A successful service startup alone does not prove every frontend action or business workflow is correct. Test each operation before submission.

## 10. Troubleshooting

- **Access denied for user**: verify `DB_USERNAME`, `DB_PASSWORD`, host and port match the MySQL Workbench connection. Re-enter the environment variables in the same terminal before starting the service.
- **Port already in use**: run `netstat -ano | findstr :8080` (replace with the required port), then identify the PID before stopping any process.
- **Gateway returns 503**: the target service is not running, is using a different port, or is unreachable.
- **404 from an API**: confirm the endpoint path exists in the relevant controller.
- **CORS error**: serve the frontend from a local web server and use an origin allowed by the Gateway configuration.
- **Maven wrapper first run**: allow it to download Maven and project dependencies; an internet connection is required.

## 11. Security notes

- Database passwords and admin passwords are environment variables and must not be committed.
- Change any credentials that may have been exposed in earlier local configuration files or shared archives.
- Do not use real card numbers, CVV values, or payment credentials in this academic project.
- The Gateway is a routing layer, not a substitute for authentication/authorization. Protect management endpoints before any public deployment.
