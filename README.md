# EduSaaS Frontend

Frontend de EduSaaS construido con React, Vite y Tailwind CSS.

## Requisitos

- Node.js 20+
- npm 10+

## Variables de entorno

Variable principal:

- `VITE_API_URL=http://localhost:3000/api`

## Desarrollo local

1. Instala dependencias:

```bash
npm install
```

2. Inicia la app:

```bash
npm run dev
```

La aplicación queda disponible en `http://localhost:5173`.

## Docker

El compose del frontend vive ahora en [docker-compose.yml](/Users/jordysarmiento/Documents/school-saas/edusaas-frontend/docker-compose.yml).

```bash
docker compose up --build
```

## Calidad

```bash
npm run lint
npm run build
```
