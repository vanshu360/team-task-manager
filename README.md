# Team Task Manager

A full-stack, responsive web application for project and task management with role-based access control (RBAC).

## 🚀 Technologies Used
- **Frontend & Backend**: Next.js 15 (App Router, Route Handlers, Server-client architecture)
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Authentication**: JWT-based session stored in secure, `HttpOnly` cookies.
- **Styling**: Vanilla CSS (modern, dark-themed, responsive dashboard and Kanban boards)

---

## 🛠️ Features Implemented
1. **Authentication**:
   - Signup and Login flows with password hashing via `bcryptjs`.
   - Token validation and API route protection via Next.js Edge Middleware.
2. **Project Management**:
   - Create, list, edit, and delete projects.
   - Project Owner retains root deletion rights.
3. **Role-Based Access Control (RBAC)**:
   - **Project Admin**: Can edit project settings, add team members by email, remove team members, and delete tasks.
   - **Project Member**: Can view project, create tasks, assign tasks, and edit task parameters/status.
4. **Kanban Task Board**:
   - 4-column workflow: `To Do`, `In Progress`, `In Review`, and `Done`.
   - Update title, description, status, priority (`LOW`/`MEDIUM`/`HIGH`), assignee, and due date.
5. **Dashboard Analytics**:
   - Total Projects, Total Tasks, Completed Tasks, and Overdue Tasks counters.
   - Global view of recent tasks and project quick-links.

---

## ⚙️ Local Development Setup

### Prerequisites
- Node.js (v18+)
- Docker (optional, for local database) or a running PostgreSQL database.

### Setup Instructions
1. **Clone or Open project** in your terminal:
   ```bash
   cd D:/team-task-manager
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Start local database** using Docker Compose:
   ```bash
   docker-compose up -d
   ```
   *Alternatively, update the `DATABASE_URL` in the `.env` file to point to your existing PostgreSQL instance.*

4. **Initialize database schema**:
   ```bash
   npx prisma db push
   ```

5. **Run the development server**:
   ```bash
   npm run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🌐 Railway Deployment Guidelines

This application is ready to be deployed to **Railway** in minutes:

### Step 1: Push to GitHub
Create a new repository on GitHub and push your local directory to it:
```bash
git init
git add .
git commit -m "Initial commit: Team Task Manager"
git branch -M main
git remote add origin <your-github-repo-url>
git push -u origin main
```

### Step 2: Set up PostgreSQL on Railway
1. Log in to [Railway](https://railway.app/).
2. Click **New Project** -> **Provision PostgreSQL**.
3. Railway will provision a new database and expose it.

### Step 3: Deploy the Next.js App
1. In the same project dashboard on Railway, click **New** -> **GitHub Repo**.
2. Select your `team-task-manager` repository.
3. Go to the service settings for the Next.js app and add the following **Variables**:
   - `JWT_SECRET`: Generate a random long string.
   - `DATABASE_URL`: `${{ Postgres.DATABASE_URL }}` (Railway automatically binds this if they are in the same project).
4. Click **Deploy**. Railway will run the build script.

### Step 4: Configure Database migrations on Build
To automatically run Prisma schema updates on deploy, add/update the `build` script in `package.json` to:
```json
"build": "prisma generate && prisma db push && next build"
```
*(We have pre-configured this inside your project's `package.json` for seamless deployments).*
