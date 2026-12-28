# Student Portal UI

A lightweight React + Vite frontend for the FastAPI + PostgreSQL Student CRUD API ([`Priyojit02/fastapi_project`](https://github.com/Priyojit02/fastapi_project)).

## Features
- View students with **department filter**, **sorting** (`gpa`, `age`, `name`, `asc`/`desc`), and **pagination**
- **Create** new students with live validation (`POST /CreateStudent`)
- **Edit** students with partial updates (`PUT /UpdateStudent/{student_id}`)
- **Delete** students with a confirmation dialog (`DELETE /DeleteStudent/{student_id}`)
- Computed grade badges (`A+`, `A`, `B`, `F`) matching the backend logic
- Clean error handling for FastAPI `400`, `404`, and `422` validation responses

## Local Development
```bash
npm install
npm run dev
```

Optionally copy `.env.example` to `.env` to point at a local backend:
```env
VITE_API_URL=http://127.0.0.1:8000
```

## Deploy on Render (Static Site)
1. Click **New → Static Site** and select `Priyojit02/student-portal-ui`.
2. **Build Command:** `npm install && npm run build`
3. **Publish Directory:** `dist`
4. **Environment Variable (optional):** `VITE_API_URL` = `https://fastapi-project-y054.onrender.com`
5. Click **Create Static Site**.
