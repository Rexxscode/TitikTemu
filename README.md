# TitikTemu

Monorepo dengan frontend React + Vite + TypeScript dan backend Laravel 13.

```
TitikTemu/
├── frontend/   React 19 + Vite + TypeScript
└── backend/    Laravel 13 (PHP 8.3+, SQLite)
```

## Menjalankan

Backend (http://localhost:8000):

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan serve
```

Frontend (http://localhost:5173):

```bash
cd frontend
npm install
npm run dev
```

Vite mem-proxy `/api/*` ke `http://localhost:8000`, jadi tidak perlu konfigurasi CORS saat development.

## Endpoint contoh

- `GET /api/health` -> `{ "status": "ok", ... }`
- `GET /api/ping` -> `{ "message": "pong" }`
