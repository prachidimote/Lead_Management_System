# Lead Management System

A clean, full-stack **Lead Management System** built with **React.js (Vite + Bootstrap 5)**, **CodeIgniter 4 (REST API + JWT Auth)**, and **MySQL**.

---

## Project Structure

```text
Lead_Management_System/
├── backend/              # CodeIgniter 4 REST API (Routes -> Filters -> Controllers -> Models)
├── frontend/             # React.js (Vite) SPA with Hooks, Router, Axios & Bootstrap 5
├── database/
│   └── schema.sql        # Minimal MySQL schema + seed data (Admin, User, Statuses, Sample Leads)
└── README.md
```

---

## Prerequisites

- **PHP** 8.1+ (with `mysqli`, `intl`, `zip`, `mbstring`, `json` extensions enabled — in XAMPP `C:\xampp\php\php.ini`, uncomment `extension=intl` and `extension=zip`)
- **Composer** 2.x
- **MySQL** 8.0+ (or MariaDB 10.6+)
- **Node.js** 18+ and **npm**

---

## 1. Database Setup

Import [database/schema.sql](file:///c:/Users/Prachi/Desktop/Lead_Management_System/database/schema.sql) into MySQL:

```bash
mysql -u root -p < database/schema.sql
```

This creates the `lead_management_system` database with 4 tables (`users`, `lead_statuses`, `leads`, `lead_updates`) and seeds:
- **6 Lead Statuses:** `New`, `Contacted`, `Interested`, `Follow-up`, `Converted`, `Not Interested`
- **2 Sample Accounts** (Admin & User) + sample leads and follow-up updates

---

## 2. Backend Setup (CodeIgniter 4 REST API)

```bash
cd backend
composer install
```

Review `backend/.env` (created from `backend/.env.example`):

```ini
CI_ENVIRONMENT = development
app.baseURL = 'http://localhost:8080/'

database.default.hostname = localhost
database.default.database = lead_management_system
database.default.username = root
database.default.password =
database.default.DBDriver = MySQLi
database.default.port = 3306

jwt.secret = 'change_this_to_a_long_random_secret_key_for_lms_2026'
jwt.ttl = 86400
cors.allowedOrigin = 'http://localhost:5173'
```

Run the CodeIgniter 4 development server on port `8080`:

```bash
php spark serve --port 8080
```

---

## 3. Frontend Setup (React + Vite)

```bash
cd frontend
npm install
```

Review `frontend/.env` (created from `frontend/.env.example`):

```ini
VITE_API_BASE_URL=http://localhost:8080/api
```

Run the Vite development server on port `5173`:

```bash
npm run dev
```

Open **http://localhost:5173** in Google Chrome.

---

## Sample Local Login Credentials

| Role  | Email               | Password   | Access Scope |
|-------|---------------------|------------|--------------|
| Admin | `admin@example.com` | `password` | All leads, follow-ups, dashboard, users, statuses, CSV import/export |
| User  | `user@example.com`  | `password` | Own leads (`created_by = user.id`), own follow-ups, scoped dashboard |

---

## API Endpoints Summary

Base URL: `http://localhost:8080/api`

### Authentication
| Method | Endpoint       | Access        | Description |
|--------|----------------|---------------|-------------|
| POST   | `/auth/login`  | Public        | Validate email/password & active status, return JWT |
| GET    | `/auth/me`     | Authenticated | Return current authenticated user |
| POST   | `/auth/logout` | Authenticated | Stateless logout response |

### Dashboard
| Method | Endpoint     | Access        | Description |
|--------|--------------|---------------|-------------|
| GET    | `/dashboard` | Authenticated | Role-scoped total leads, status breakdown, upcoming follow-ups, recent leads |

### Leads & CSV Import/Export
| Method | Endpoint        | Access            | Description |
|--------|-----------------|-------------------|-------------|
| GET    | `/leads`        | Authenticated     | Server-side pagination (`page`, `per_page`), `search`, `status_id` |
| POST   | `/leads`        | Authenticated     | Create lead (enforces unique `country_code` + `phone`) |
| GET    | `/leads/{id}`   | Owner or Admin    | Lead details with creator & timestamps (`403` for non-owner User) |
| PUT    | `/leads/{id}`   | Owner or Admin    | Update lead (`403` for non-owner User) |
| DELETE | `/leads/{id}`   | Owner or Admin    | Delete lead (`403` for non-owner User) |
| POST   | `/leads/import` | Admin only        | Upload CSV (`name`, `country_code`, `phone`, `status`) with row-level error report |
| GET    | `/leads/export` | Admin only        | Download filtered CSV (`search`, `status_id`) |

### Lead Updates (Append-Only Follow-up History)
| Method | Endpoint               | Access         | Description |
|--------|------------------------|----------------|-------------|
| GET    | `/leads/{id}/updates`  | Owner or Admin | List immutable follow-up entries |
| POST   | `/leads/{id}/updates`  | Owner or Admin | Add follow-up entry & update lead's `status_id` in a transaction |

### Users & Statuses
| Method | Endpoint               | Access        | Description |
|--------|------------------------|---------------|-------------|
| GET    | `/users`               | Admin only    | List all users |
| POST   | `/users`               | Admin only    | Create user with bcrypt password |
| PUT    | `/users/{id}`          | Admin only    | Update user details / role / optional password |
| PATCH  | `/users/{id}/status`   | Admin only    | Activate / deactivate user |
| GET    | `/statuses`            | Authenticated | Active statuses (`?include_inactive=1` for Admin) |
| POST   | `/statuses`            | Admin only    | Create lead status |
| PUT    | `/statuses/{id}`       | Admin only    | Rename lead status |
| PATCH  | `/statuses/{id}/status`| Admin only    | Activate / deactivate status |

---

## Git Feature Branch Workflow (Run Locally)

If you want to commit the workspace feature-by-feature into Git:

```bash
git init -b main
git checkout -b feature/database-setup
git add database/schema.sql .gitignore README.md
git commit -m "feat: add minimal MySQL schema and seed data"
git checkout main && git merge --no-ff feature/database-setup

git checkout -b feature/backend-api
git add backend/
git commit -m "feat: implement CI4 REST API with JWT auth, RBAC, leads, updates, users, statuses, and CSV import/export"
git checkout main && git merge --no-ff feature/backend-api

git checkout -b feature/frontend-ui
git add frontend/
git commit -m "feat: implement React Vite frontend with Bootstrap 5, auth context, CRUD, and admin screens"
git checkout main && git merge --no-ff feature/frontend-ui
```
