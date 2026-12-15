# Beluga

A role-based trainee outcome tracking and career progression platform connecting learners, course providers, skills, and target career roles.

---

## Repository Structure

- **[`frontend/`](./frontend)** — React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + Framer Motion web application featuring the landing hero showcase, top navigation bar, and sign-in view.
- **[`backend/`](./backend)** — Spring Boot 4.2.0 / Java 25 Maven project (`com.beluga:backend`) configured with Spring WebMVC, Spring Data JPA, Spring Security, Bean Validation, PostgreSQL driver, and Lombok (currently the initial application skeleton).
- **[`database/`](./database)** — PostgreSQL DDL schema ([`tables.sql`](./database/tables.sql)) covering users, students, course providers, trainers, skills, career roles, courses, materials/videos, enrollments, kicks/rejoin requests, reviews, certification coupons, feedback, and refresh tokens.
- **[`assets/`](./assets)** — Hero illustration source PNGs and responsive WebP exports (`mobile/`, `tablet/`, `desktop/`, `uhd/`).
- **[`docs/`](./docs)** — Architecture and planning documents:
  - [`api_architecture.md`](./docs/api_architecture.md): REST API style, auth transport, and security plan.
  - [`rolesAndServices.md`](./docs/rolesAndServices.md): Role capabilities and Core / AI / Email service scope.
  - [`pages.md`](./docs/pages.md): Planned role pages and workflows.
  - [`LandignPageIdea.md`](./docs/LandignPageIdea.md) & [`todos.md`](./docs/todos.md): Landing page notes and schema follow-ups.

---

## Getting Started

### 1. Database Setup (PostgreSQL)
Create a PostgreSQL database and apply the schema:
```bash
psql -U postgres -d beluga -f database/tables.sql
```

### 2. Backend (Spring Boot)
Requires Java 25. Configure your PostgreSQL datasource settings in `backend/src/main/resources/application.properties` (or via environment variables) before running:
```bash
cd backend
./mvnw spring-boot:run
```

### 3. Frontend (Vite + React)
Requires Node.js and npm:
```bash
cd frontend
npm install
npm run dev
```

Useful frontend checks:
```bash
cd frontend
npm run lint
npm run build
```
