# Deployment Guide

## Docker Compose (Recommended)

### Production Deployment

1. Copy and configure environment:
```bash
cp .env.example .env
# Set production values for JWT_SECRET, DB_PASSWORD, etc.
```

2. Build and start:
```bash
docker-compose up -d --build
```

3. Access:
- Frontend: `http://localhost:5173` (or via Nginx on port 80)
- Backend API: `http://localhost:5000`
- Swagger Docs: `http://localhost:5000/api-docs`

### Services

| Service | Port | Description |
|---------|------|-------------|
| mysql | 3306 | MySQL database |
| backend | 5000 | Express API |
| frontend | 5173 | React SPA (Nginx) |
| nginx | 80 | Reverse proxy |

---

## Frontend — Vercel

1. Push frontend to GitHub
2. Import project in Vercel
3. Set root directory to `frontend`
4. Environment variables:
   ```
   VITE_API_URL=https://your-backend-url.com/api/v1
   ```
5. Deploy

Build command: `npm run build`
Output directory: `dist`

---

## Backend — Render / Railway

### Render

1. Create new Web Service from GitHub repo
2. Root directory: `backend`
3. Build command: `npm install && npx prisma generate && npm run build`
4. Start command: `npx prisma migrate deploy && npm start`
5. Add MySQL database and set `DATABASE_URL`

### Railway

1. Deploy from GitHub
2. Add MySQL plugin
3. Set environment variables from `.env.example`
4. Railway auto-detects Node.js — set start command:
   ```
   npx prisma migrate deploy && npm start
   ```

---

## AWS Deployment

### Architecture

```
Route 53 → CloudFront → S3 (Frontend)
                     → ALB → ECS/Fargate (Backend) → RDS MySQL
```

### Steps

1. **RDS**: Create MySQL instance, note connection string
2. **ECS**: Deploy backend Docker container
3. **S3 + CloudFront**: Host frontend static build
4. **ALB**: Route `/api/*` to backend, `/*` to CloudFront

### Environment Variables (Production)

```env
NODE_ENV=production
DATABASE_URL=mysql://user:pass@rds-endpoint:3306/cems
JWT_SECRET=<strong-random-secret>
JWT_REFRESH_SECRET=<strong-random-secret>
FRONTEND_URL=https://your-domain.com
SMTP_USER=your-smtp-user
SMTP_PASS=your-smtp-password
```

---

## Nginx Reverse Proxy

The included `nginx/nginx.conf` routes:
- `/api/*` → Backend
- `/uploads/*` → Backend static files
- `/*` → Frontend

For SSL, add Let's Encrypt certificates:

```nginx
listen 443 ssl;
ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
```

---

## Health Checks

- Backend: `GET /health`
- Database: Prisma connection on startup

---

## Backup

```bash
# MySQL backup
docker exec cems-mysql mysqldump -u cems -p college_events > backup.sql

# Restore
cat backup.sql | docker exec -i cems-mysql mysql -u cems -p college_events
```

---

## Monitoring

Recommended:
- **Logs**: Docker logs / CloudWatch
- **Uptime**: UptimeRobot on `/health`
- **Errors**: Sentry integration (optional)

---

## Security Checklist

- [ ] Change all default passwords and JWT secrets
- [ ] Enable HTTPS in production
- [ ] Set restrictive CORS (`FRONTEND_URL`)
- [ ] Configure rate limiting
- [ ] Use managed MySQL with encryption
- [ ] Never commit `.env` files
