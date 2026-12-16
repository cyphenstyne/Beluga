# Beluga

A role-based trainee outcome tracking and career progression platform. The system tracks trainee outcomes beyond course completion, provides skill gap analysis, enables course providers to align syllabi with market demand, and automates quarterly employment follow-ups.

---

## Architecture Overview

The repository is structured into the following components:

- **`frontend/`** — *(In migration)* Clean slate awaiting the new **Next.js + shadcn/ui** frontend application.
- **[`backend/`](./backend)** — Spring Boot 3 / Java 21 REST API (`backend-beluga`) providing:
  - **Core Service**: Trainee records, course provider onboarding, courses, skills, enrollments, and employment history with PostgreSQL persistence via Spring Data JPA.
  - **AI Service**: Resume ATS token parsing, skill gap analysis against target industry roles, career progression recommendations, and course provider syllabus improvement.
  - **Email Service**: Automated quarterly (every 3 months) trainee follow-up scheduler and email notification triggers.
- **[`database/`](./database)** — PostgreSQL database DDL schemas, comprehensive relational seed data, and data-privacy cleanup scripts:
  - `tables.sql`: Full database schema including roles, skills, courses, enrollments, employment, and indexes.
  - `seed.sql`: Rich development and demo datasets.
  - `cleanup-nonconsent-orphans.sql`: GDPR/privacy enforcement script removing tracking data for non-consenting trainees.
- **[`docs/`](./docs)** — Architecture design specifications, role access control matrices, and UI page wireframe requirements.

---

## Getting Started

### Development Environment (Nix)
Requires Nix with flakes enabled. From the repository root, enter the development shell to use JDK 25 and Node.js:
```bash
nix develop
```

### 1. Database Setup (PostgreSQL)
Ensure PostgreSQL is running, create the database, and run the SQL scripts:
```bash
psql -U postgres -d beluga -f database/tables.sql
psql -U postgres -d beluga -f database/seed.sql
```

### 2. Backend (Spring Boot)
The Nix development shell provides JDK 25; the Maven wrapper downloads Maven as needed:
```bash
cd backend
./mvnw clean spring-boot:run
```
The API server starts on `http://localhost:8080`.

### 3. Frontend (Vite + React)
The Nix development shell provides Node.js. Install dependencies and start the frontend:
```bash
cd frontend
npm ci
npm run dev
```
