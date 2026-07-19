# 🛠️ System Setup & Connection Guide

This document provides detailed instructions on how to set up the **Project AI Platform** on a new system and explains the internal service connections.

---

## 🏗️ 1. Service Connection Map

The platform uses a microservices-style architecture. Understanding how they talk to each other is key for setup:

| Source | Destination | Connection Type | Default URL (Docker) | Default URL (Local) |
| :--- | :--- | :--- | :--- | :--- |
| **All Frontends** | **Backend API** | External HTTP | `http://localhost:8000` | `http://localhost:8000` |
| **Backend API** | **AI Service** | Internal HTTP | `http://ai-service:9000` | `http://localhost:9000` |
| **Customer Frontend**| **AI Service** | External HTTP | `http://localhost:9000` | `http://localhost:9000` |

### Key Environment Variables
- `REACT_APP_BACKEND_URL`: Used by React apps to find the API.
- `AI_SERVICE_URL`: Used by the Backend to find the AI engine.
- `JWT_SECRET`: Secret key for authentication (must match across services).

---

## 🐳 2. Docker Setup (Recommended)

Docker is the fastest way to get the project running on another system.

### Prerequisites
- Install **Docker Desktop** (Windows/Mac) or **Docker Engine** (Linux).
- Ensure `docker-compose` is available in your terminal.

### Steps to Run
1. **Clone the repository** to the new system.
2. **Open a terminal** in the root directory.
3. **Run the build command**:
   ```bash
   docker-compose up --build
   ```
4. **Wait for initialization**: The AI service will download the necessary NLP models on the first run.

### Troubleshooting Docker
- **Port Conflicts**: Ensure ports `3000-3003`, `8000`, and `9000` are not being used by other apps.
- **Memory**: The AI service requires at least 2GB of RAM to load ML models.

---

## 💻 3. Manual Setup (Without Docker)

If you don't use Docker, follow these steps in order:

### Phase 1: Backend & AI Engine
1. **Python 3.10+** must be installed.
2. In `backend/`:
   - `pip install -r requirements.txt`
   - `python -m uvicorn app.main:app --reload --port 8000`
3. In `ai-services/`:
   - `pip install -r requirements.txt`
   - `python -m uvicorn app.main:app --reload --port 9000`

### Phase 2: Frontend Portals
1. **Node.js 18+** must be installed.
2. In each directory (`frontend/`, `frontend-engineer/`, etc.):
   - `npm install`
   - `npm start`

---

## 📁 4. Database & Persistence
- The project uses **SQLite** for simplicity.
- The database file is located at `backend/ai_platform.db`.
- **Docker Users**: This file is persisted via a volume mapping, so your data survives container restarts.
