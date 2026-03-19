# 🚀 Deployment Guide - TN SmartLogix

Complete guide for deploying TN SmartLogix to production environments.

---

## 📋 Deployment Checklist

### Pre-Deployment
- [ ] All integration tests pass
- [ ] Code reviewed and tested
- [ ] Environment variables configured
- [ ] Database setup (if applicable)
- [ ] SSL certificates obtained
- [ ] CORS settings updated
- [ ] Error logging enabled
- [ ] Monitoring tools setup

### During Deployment
- [ ] Backup existing data
- [ ] Run migrations
- [ ] Deploy backend first
- [ ] Verify API endpoints
- [ ] Deploy frontend
- [ ] Run smoke tests
- [ ] Monitor error logs
- [ ] Verify user access

### Post-Deployment
- [ ] Monitor application performance
- [ ] Check error rates
- [ ] Verify data accuracy
- [ ] Gather user feedback
- [ ] Document any issues
- [ ] Schedule follow-up reviews

---

## 🐳 Docker Deployment (Recommended)

### Prerequisites
- Docker installed: https://docs.docker.com/get-docker/
- Docker Compose installed: https://docs.docker.com/compose/install/

### Setup Docker

Create `docker-compose.yml` in project root:

```yaml
version: '3.8'

services:
  # Backend API Service
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: smartlogix-backend
    ports:
      - "8000:8000"
    environment:
      - PYTHONUNBUFFERED=1
      - API_HOST=0.0.0.0
      - API_PORT=8000
    volumes:
      - ./backend/data:/app/data
      - ./backend/models:/app/models
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s

  # Frontend Web Service
  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: smartlogix-frontend
    ports:
      - "80:80"
    depends_on:
      - backend
    restart: unless-stopped
    environment:
      - VITE_API_URL=http://backend:8000

volumes:
  backend_data:
    driver: local
```

Create `backend/Dockerfile`:

```dockerfile
FROM python:3.10-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy and install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Create models directory
RUN mkdir -p models data

# Expose port
EXPOSE 8000

# Run application
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
```

Create `frontend/Dockerfile`:

```dockerfile
# Build stage
FROM node:16-alpine as build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Runtime stage
FROM nginx:alpine

# Copy built files
COPY --from=build /app/dist /usr/share/nginx/html

# Copy Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

Create `frontend/nginx.conf`:

```nginx
server {
    listen 80;
    server_name _;

    root /usr/share/nginx/html;
    index index.html;

    # Serve static files
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # React Router support
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API proxy (optional, if needed)
    location /api/ {
        proxy_pass http://backend:8000/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

### Deploy with Docker

```bash
# Build images
docker-compose build

# Start services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# View running containers
docker ps
```

**Access:**
- Frontend: http://localhost:80
- Backend: http://localhost:8000
- API Docs: http://localhost:8000/docs

---

## ☁️ Cloud Deployment

### Google Cloud Run (Recommended)

#### Backend Deployment

```bash
# Install Google Cloud CLI
# https://cloud.google.com/sdk/docs/install

# Configure project
gcloud config set project YOUR_PROJECT_ID

# Build and deploy backend
cd backend
gcloud run deploy smartlogix-backend \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars API_HOST=0.0.0.0,API_PORT=8080

# Note the service URL
```

#### Frontend Deployment

```bash
# Build frontend
cd frontend
npm run build

# Deploy to Firebase Hosting
npm install -g firebase-tools
firebase login
firebase init hosting
firebase deploy

# Or use Vercel:
npm i -g vercel
vercel --prod
```

### AWS Deployment

#### Elastic Beanstalk (Backend)

```bash
# Install EB CLI
pip install awsebcli

# Initialize application
cd backend
eb init -p python-3.10 smartlogix-backend

# Create environment
eb create smartlogix-env

# Deploy
eb deploy

# View logs
eb logs
```

#### S3 + CloudFront (Frontend)

```bash
# Build frontend
cd frontend
npm run build

# Deploy to S3
aws s3 sync dist/ s3://your-bucket-name/ --delete

# Invalidate CloudFront
aws cloudfront create-invalidation \
  --distribution-id YOUR_DIST_ID \
  --paths "/*"
```

### Azure Deployment

#### App Service (Backend)

```bash
# Install Azure CLI
# https://docs.microsoft.com/en-us/cli/azure/install-azure-cli

# Login
az login

# Create resource group
az group create \
  --name smartlogix-rg \
  --location eastus

# Create App Service plan
az appservice plan create \
  --name smartlogix-plan \
  --resource-group smartlogix-rg

# Create web app
az webapp create \
  --resource-group smartlogix-rg \
  --plan smartlogix-plan \
  --name smartlogix-api \
  --runtime "python|3.10"

# Deploy code
cd backend
az webapp up \
  --resource-group smartlogix-rg \
  --name smartlogix-api
```

#### Static Web Apps (Frontend)

```bash
# Create static web app
az staticwebapp create \
  --resource-group smartlogix-rg \
  --name smartlogix-frontend \
  --location eastus

# Deploy
cd frontend
npm run build
az staticwebapp upload \
  --source dist/ \
  --name smartlogix-frontend
```

---

## 🔒 Security Hardening

### Backend Security

Update `backend/app.py`:

```python
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.middleware.gzip import GZIPMiddleware

# Update CORS for production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://yourdomain.com"],  # Specific domain
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
    max_age=3600,
)

# Add trusted host
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=["yourdomain.com"]
)

# Add GZIP compression
app.add_middleware(GZIPMiddleware, minimum_size=1000)
```

### Database Security

```python
# Use environment variables for credentials
import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
SECRET_KEY = os.getenv("SECRET_KEY")
API_KEY = os.getenv("API_KEY")
```

### Implement Rate Limiting

```bash
pip install slowapi
```

```python
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter

@app.get("/inventory/")
@limiter.limit("100/minute")
async def get_all_inventory(request: Request):
    # ...implementation
```

---

## 📊 Monitoring & Logging

### Application Monitoring

```bash
pip install sentry-sdk
```

```python
import sentry_sdk
from sentry_sdk.integrations.fastapi import FastApiIntegration

sentry_sdk.init(
    dsn="https://your-sentry-dsn@sentry.io/project",
    integrations=[FastApiIntegration()],
    traces_sample_rate=1.0,
    environment="production"
)
```

### Log Management

```python
import logging
from logging.handlers import RotatingFileHandler

# Configure logging
log_handler = RotatingFileHandler(
    'logs/app.log',
    maxBytes=10485760,  # 10MB
    backupCount=10
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[log_handler]
)
```

### Health Checks

Ensure health endpoint is monitored:

```bash
# Google Cloud Run
gcloud run services describe smartlogix-backend \
  --format=yaml | grep -i health

# AWS Elastic Beanstalk
aws elasticbeanstalk describe-environment-health \
  --environment-name smartlogix-env
```

---

## 🔄 CI/CD Pipeline

### GitHub Actions

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy TN SmartLogix

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v2

      - name: Setup Python
        uses: actions/setup-python@v2
        with:
          python-version: 3.10

      - name: Setup Node
        uses: actions/setup-node@v2
        with:
          node-version: 16

      - name: Install backend dependencies
        run: |
          cd backend
          pip install -r requirements.txt

      - name: Run backend tests
        run: |
          cd backend
          python integration_tests.py

      - name: Install frontend dependencies
        run: |
          cd frontend
          npm install

      - name: Build frontend
        run: |
          cd frontend
          npm run build

      - name: Build Docker images
        run: docker-compose build

      - name: Push to registry
        if: github.ref == 'refs/heads/main'
        run: |
          docker tag smartlogix-backend:latest username/smartlogix-backend:latest
          docker push username/smartlogix-backend:latest

      - name: Deploy to production
        if: github.ref == 'refs/heads/main'
        run: |
          # Add your deployment command here
          echo "Deploying to production..."
```

---

## 📈 Performance Optimization

### Database Optimization

```python
# Add indexing
from sqlalchemy import Index

Index('idx_order_date', 'order_date')
Index('idx_warehouse', 'warehouse')
```

### Caching Strategy

```python
from redis import Redis
from functools import lru_cache

redis_client = Redis(host='localhost', port=6379)

@app.get("/inventory/")
def get_all_inventory():
    # Check cache
    cached = redis_client.get("inventory_all")
    if cached:
        return json.loads(cached)

    # Fetch from database
    result = fetch_inventory()

    # Cache for 5 minutes
    redis_client.setex("inventory_all", 300, json.dumps(result))

    return result
```

### Load Balancing

Use NGinx as reverse proxy:

```nginx
upstream backend {
    server backend1:8000;
    server backend2:8000;
    server backend3:8000;
}

server {
    listen 80;

    location /api/ {
        proxy_pass http://backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

---

## 🧪 Smoke Tests

After deployment, verify:

```bash
#!/bin/bash

# Check API health
curl -f http://api.yourdomain.com/health || exit 1

# Check inventory endpoint
curl -f http://api.yourdomain.com/inventory/ || exit 1

# Check frontend
curl -f http://yourdomain.com/ || exit 1

# Run quick test
python integration_tests.py || exit 1

echo "✅ All smoke tests passed!"
```

---

## 📝 Environment Variables

Create `.env` file (never commit to git):

```env
# FastAPI
API_HOST=0.0.0.0
API_PORT=8000
DEBUG=False
SECRET_KEY=your-secret-key-here

# Database
DATABASE_URL=postgresql://user:password@localhost/dbname

# Monitoring
SENTRY_DSN=https://your-sentry-dsn@sentry.io/project
LOG_LEVEL=INFO

# Security
ALLOWED_HOSTS=yourdomain.com,www.yourdomain.com
CORS_ORIGINS=https://yourdomain.com

# API Keys
ML_MODEL_PATH=/app/models/delay_model.pkl
```

---

## 🔄 Rollback Plan

### If Deployment Fails

```bash
# Docker
docker-compose down
docker-compose up -d (previous version)

# Cloud Run
gcloud run deploy smartlogix-backend \
  --image gcr.io/project/smartlogix-backend:previous-tag

# AWS EB
eb swap smartlogix-env smartlogix-env-prev

# Azure
az webapp deployment slot swap \
  --resource-group smartlogix-rg \
  --name smartlogix-api \
  --slot staging
```

---

## 📊 Deployment Checklist (Final)

Before going live:

- [ ] SSL certificate installed
- [ ] CORS origins updated
- [ ] Database backups configured
- [ ] Monitoring tools active
- [ ] Error logging enabled
- [ ] Rate limiting configured
- [ ] Health checks passing
- [ ] Performance tests OK
- [ ] Security scan passed
- [ ] Documentation updated
- [ ] Team trained
- [ ] Runbooks created
- [ ] On-call schedule ready
- [ ] Incident response plan
- [ ] User communication planned

---

## 🎯 Success Criteria

Deployment is successful when:

✅ API responds to all endpoints in < 500ms
✅ Frontend loads in < 3 seconds
✅ ML predictions work with > 80% accuracy
✅ No errors in logs
✅ All integration tests pass
✅ Users can access all features
✅ Monitoring shows healthy metrics

---

<div align="center">

**Deployment Complete!** 🚀

[Back to README](README.md) | [Quick Start](QUICKSTART.md)

</div>
