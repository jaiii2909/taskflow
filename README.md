# TaskFlow — Full-Stack Project Management App

A complete project management system with role-based access control, built with React + Node.js + SQLite.

## 🚀 Live Demo

> Deploy URL goes here after Railway deployment

**Demo Accounts:**
| Email | Password | Role |
|-------|----------|------|
| admin@demo.com | admin123 | Admin |
| member@demo.com | pass123 | Member |
| sam@demo.com | pass123 | Member |
| riley@demo.com | pass123 | Member |

---

## ✨ Features

### Authentication
- JWT-based signup/login with bcrypt password hashing
- 7-day token expiry with auto-redirect on expiry
- Role selection during registration

### Role-Based Access Control
| Feature | Admin | Member |
|---------|-------|--------|
| View all projects | ✅ | Own projects only |
| Create projects | ✅ | ✅ |
| Delete any project | ✅ | Own projects only |
| View Team page | ✅ | ❌ |
| Change user roles | ✅ | ❌ |
| Manage project members | ✅ | Project owners only |
| Edit/delete any task | ✅ | Assigned tasks only |

### Projects
- Create, edit, delete projects with custom colors
- Progress tracking (% complete based on done tasks)
- Team member management per project
- Task stats per project (total, todo, in-progress, done)

### Tasks
- Full CRUD with title, description, status, priority, due date, assignee
- One-click toggle done/todo
- Filter by status (All / To Do / In Progress / Done / Overdue)
- Text search
- Overdue detection with visual warnings

### Dashboard
- Summary stats: projects, in-progress, done, overdue
- Per-project progress bars
- Task status breakdown with bar chart
- Recent tasks table

### Team Management (Admin)
- View all users with project/task counts
- Toggle Admin ↔ Member role
- Invite new members with credentials
- Remove users

---

## 🛠 Tech Stack

**Backend:**
- Node.js + Express
- SQLite via `better-sqlite3` (zero-config, file-based)
- JWT authentication (`jsonwebtoken`)
- bcrypt password hashing (`bcryptjs`)

**Frontend:**
- React 18 + React Router v6
- Axios for API calls
- Custom CSS (no UI library — fully hand-crafted design)
- Google Fonts: Syne + DM Sans

**Deployment:**
- Railway (monorepo: serves React build from Express)

---

## 📦 Project Structure

```
taskflow/
├── server/
│   ├── index.js          # Express entry point
│   ├── db.js             # SQLite setup + schema
│   ├── seed.js           # Demo data seeder
│   ├── middleware.js      # JWT auth middleware
│   ├── utils/uuid.js
│   └── routes/
│       ├── auth.js       # POST /register, POST /login, GET /me
│       ├── projects.js   # CRUD + member management
│       ├── tasks.js      # CRUD + status patch
│       └── users.js      # List, role change, delete, dashboard stats
├── client/
│   ├── public/index.html
│   └── src/
│       ├── App.js
│       ├── index.css
│       ├── api.js          # All API calls (axios)
│       ├── context/AuthContext.js
│       ├── components/
│       │   ├── Layout.js   # Sidebar + topbar
│       │   ├── Modals.js   # Project/Task/Members modals
│       │   └── UI.js       # Shared components + helpers
│       └── pages/
│           ├── AuthPage.js
│           ├── Dashboard.js
│           ├── Projects.js
│           ├── ProjectDetail.js
│           ├── Tasks.js
│           └── Team.js
├── railway.toml
└── package.json
```

---

## 🌐 Deploy on Railway

### 1. Push to GitHub
```bash
git init
git add .
git commit -m "initial commit"
git remote add origin https://github.com/YOUR_USERNAME/taskflow.git
git push -u origin main
```

### 2. Deploy on Railway
1. Go to [railway.app](https://railway.app) → **New Project**
2. Choose **Deploy from GitHub repo** → select your repo
3. Railway auto-detects the config from `railway.toml`
4. Add environment variables:
   - `JWT_SECRET` = any long random string (e.g. `openssl rand -hex 32`)
   - `NODE_ENV` = `production`
5. Click **Deploy** — Railway builds and serves the app

### 3. The build process
Railway runs:
1. `npm install` — installs server deps
2. `npm run build` → `cd client && npm install && npm run build` — builds React
3. `npm start` → `node server/index.js` — serves everything

The Express server serves the React build as static files, so one Railway service handles both.

---

## 💻 Local Development

```bash
# Install server deps
npm install

# Install client deps + start client dev server
cd client && npm install && npm start

# In a separate terminal, start the backend
cd .. && npm run dev
```

The React dev server proxies API calls to `localhost:5000` (configured in `client/package.json`).

---

## 🔌 API Reference

### Auth
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/register | — | Create account |
| POST | /api/auth/login | — | Login |
| GET | /api/auth/me | ✅ | Get current user |

### Projects
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/projects | ✅ | List projects |
| POST | /api/projects | ✅ | Create project |
| GET | /api/projects/:id | ✅ | Get project details |
| PUT | /api/projects/:id | ✅ | Update project |
| DELETE | /api/projects/:id | ✅ | Delete project |
| PUT | /api/projects/:id/members | ✅ | Update members |

### Tasks
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/tasks | ✅ | List tasks (filterable) |
| POST | /api/tasks | ✅ | Create task |
| PUT | /api/tasks/:id | ✅ | Update task |
| PATCH | /api/tasks/:id/status | ✅ | Quick status update |
| DELETE | /api/tasks/:id | ✅ | Delete task |

### Users (Admin)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/users | ✅ | List all users |
| PUT | /api/users/:id/role | Admin | Change role |
| DELETE | /api/users/:id | Admin | Remove user |
| GET | /api/users/stats/dashboard | ✅ | Dashboard stats |

---

## 📄 Database Schema

**users** — id, name, email, password (hashed), role, color, avatar, created_at

**projects** — id, name, description, color, owner_id → users, created_at

**project_members** — project_id → projects, user_id → users (junction table)

**tasks** — id, title, description, status, priority, due_date, project_id → projects, assignee_id → users, created_by → users, created_at, updated_at

All foreign keys enforced with SQLite `PRAGMA foreign_keys = ON`.

---

## 🔒 Security

- Passwords hashed with bcrypt (10 rounds)
- JWT tokens expire in 7 days
- Role checks on every sensitive endpoint
- SQL injection protected by prepared statements (better-sqlite3)
- CORS configured (set `CLIENT_URL` env var in production)
