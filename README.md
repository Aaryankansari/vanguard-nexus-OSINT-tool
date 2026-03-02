# VANGUARD NEXUS
### OSINT Intelligence Platform — v2.0

![Vanguard Nexus Dashboard Preview](docs/assets/dashboard_preview.png)

> **"Global Intelligence Projection. Zero External AI Dependency."**
> Admin-only, full-stack OSINT platform for counter-terrorism, geopolitical risk, and threat intelligence professionals. All inference through locally hosted Ollama.

---

## 🖥️ Operational Interface
The **Vanguard Nexus** dashboard provides a unified "Glass Cockpit" for intelligence analysts:
- **Tactical Map Engine**: Real-time geospatial event display with custom Mercator projection.
- **Signal Pulse Feed**: Live intelligence ingestion with automated severity classification.
- **Neural Synthesis**: Local AI-powered analysis for summarization and threat extraction.
- **Intelligence Archive**: The "Vault" for searchable OSINT nodes, datasets, and tactical papers.

---

## 🏗️ Architecture

| Service | Technology | Port |
|---------|-----------|------|
| **Frontend** | React 18 + TypeScript + Vite + Tailwind CSS | 5173 (dev) / 80 (prod) |
| **Backend** | Node.js + Fastify + node-cron | 3001 |
| **Database** | Supabase (PostgreSQL + Auth + Realtime) | Cloud/54321 |
| **AI Inference** | Ollama (local LLM) | 11434 |

## 🚀 Quick Start

### Prerequisites
- **Node.js** 18+
- **Supabase** project (free tier works for dev)
- **Ollama** installed locally (https://ollama.ai)

### 1. Clone & Install

```bash
# Frontend
cd frontend
cp .env.example .env   # Edit with your Supabase keys
npm install

# Backend
cd ../backend
cp .env.example .env   # Edit with your Supabase service role key
npm install
```

### 2. Set Up Database

Run the SQL in `supabase/schema.sql` in your Supabase SQL Editor. This creates all tables, RLS policies, indexes, and sample data.

### 3. Set Up Ollama

```bash
# Install Ollama (https://ollama.ai)
ollama pull llama3:8b   # Default model (~4.7 GB)
```

### 4. Direct Access
Login has been disabled for seamless access. Visit the app and you will be automatically directed to the Dashboard.

### 5. Run
```bash
# Terminal 1: Backend
cd backend
npm run dev

# Terminal 2: Frontend
cd frontend
npm run dev
```
Visit **http://localhost:5173** for direct access.

---

## 🐳 Docker Deployment

```bash
docker compose up -d
```

This starts Frontend (port 80), Backend (port 3001), and Ollama (port 11434). Configure Supabase via env vars.

---

## 📁 Project Structure

```
vanguard-nexus/
├── frontend/                 # React + Vite
│   ├── src/
│   │   ├── components/
│   │   │   ├── ai/           # AI Synthesis Panel
│   │   │   ├── layout/       # TopNav
│   │   │   ├── map/          # Tactical Map
│   │   │   ├── pulse/        # Live Pulse Feed
│   │   │   └── vault/        # The Vault
│   │   ├── hooks/            # useAuth, useVault, useIntelligence, useAI
│   │   ├── lib/              # Supabase client, utils
│   │   ├── pages/            # Dashboard, AdminPanel, Login
│   │   ├── store/            # Zustand UI state
│   │   └── types/            # TypeScript interfaces
│   └── Dockerfile
├── backend/                  # Fastify
│   ├── src/
│   │   ├── routes/           # auth, ai, admin, health
│   │   ├── middleware/       # JWT auth
│   │   ├── cron/             # Link health, event expiry
│   │   └── lib/              # Supabase, Ollama clients
│   └── Dockerfile
├── supabase/
│   └── schema.sql            # Full database schema + sample data
├── docker-compose.yml
└── README.md
```

---

## 🔒 Security

- **Seamless Access**  All auth gates removed for direct platform use
- **No external AI APIs**  All inference runs through local Ollama
- **No authentication headers required** for API calls
- **Row Level Security** updated to allow public access for all tables
- **Proxy-aware links** to protect analyst IP addresses
- **No telemetry, no analytics, no third-party scripts**

---

## 📋 Core Features

| Feature | Description |
|---------|-------------|
| **The Vault** | Searchable directory of OSINT tools, datasets, papers, and tactics |
| **Tactical Map** | Geospatial event display with layer toggles and time filtering |
| **Live Pulse Feed** | Real-time intelligence stream with severity classification |
| **AI Synthesis** | Summarize, translate, extract threats, analyze tone  all local |
| **Admin Panel** | Full CRUD for vault, pulse, map, users, AI settings, system health |
| **Case Folders** | Personal analyst workspace for saved items with encrypted notes |

---

*Vanguard Nexus v2.0  No external AI  Local inference only*
