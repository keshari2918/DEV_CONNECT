# DevConnect — Developer Collaboration & Code Review Platform

Full-stack MVP implementing the DevConnect PRD with a **Java 21 + Spring Boot 3.5 + Spring Security (JWT) + Spring Data JPA + MySQL 8** backend and a **React + React Router + Axios + Tailwind CSS** frontend.

## Tech Stack

- **Backend:** Java 21, Spring Boot 3.5.0, Spring Web, Spring Security, Spring Data JPA / Hibernate, Bean Validation, JJWT 0.12.6, MySQL 8, Springdoc OpenAPI (Swagger UI), JUnit 5 & Mockito, Maven (`mvnw`).
- **Frontend:** React 18, React Router v7, Axios, Tailwind CSS v3, Lucide Icons, Vite.

## Implemented Guardrails & Business Rules

1. **Authentication & Password Security:** BCrypt password hashing; stateless JWT authentication; `ADMIN` self-registration is blocked (`403 Forbidden`).
2. **Backend Authorization (RBAC + Project-Level):** Every endpoint enforces server-side authorization (`Admin`, `Team Leader`, `Developer`, `Reviewer`, plus project-level `LEADER`, `DEVELOPER`, `REVIEWER`). Non-members cannot access private projects or tasks.
3. **Task & Membership Integrity:** Task assignees and designated reviewers must belong to the task's project; removing a member unassigns their project tasks cleanly.
4. **Code Submission Safety:** Submitted code snippets are size-capped (`50,000` chars) and rendered strictly as plain text (`<pre><code>`), never executed or compiled. `GITHUB_URL` submissions validate strict `https://github.com/<owner>/<repo>/pull/<number>` format.
5. **Review & Resubmission Policy:** Resubmissions create new versioned records while preserving prior history. Self-approval is disabled by default (`allowSelfApproval = false`).
6. **Error Handling & Hygiene:** Centralized `@RestControllerAdvice` returns structured `ApiError` JSON without exposing stack traces, passwords, or secrets.

## Running Locally

### 1. Backend (Spring Boot + MySQL 8)

Set MySQL credentials via environment variables (defaults to `localhost:3306/devconnect`, user `root`, empty password):

```powershell
cd backend
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your-mysql-password"
$env:JWT_SECRET="replace-with-a-long-random-secret-key-at-least-32-chars"
.\mvnw.cmd spring-boot:run
```

Swagger / OpenAPI UI: `http://localhost:8080/swagger-ui.html`

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Frontend dev server: `http://localhost:5173` (proxies `/api` to `http://localhost:8080`).

### 3. Running Tests

```powershell
cd backend
.\mvnw.cmd test
```

### 4. Docker Compose (Optional)

```powershell
docker compose up --build
```
