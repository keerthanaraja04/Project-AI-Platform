# 🚀 Project AI Platform

A comprehensive, AI-driven project management and delivery platform that automates the entire software development lifecycle—from the first customer inquiry to the final deployment. 

The platform features a sophisticated **multi-portal architecture** powered by an **intelligent AI core** that provides strategic insights, risk assessments, and automated project orchestration.

---

## 🏗️ Project Scope & High-Level Features

The **Project AI Platform** is designed to eliminate the manual overhead in project scoping, estimation, and management. It leverages advanced Natural Language Processing (NLP) and Large Language Models (LLM) to provide a data-driven approach to software delivery.

### 🌟 Intelligent AI Core
- **Automated Domain Analysis**: Uses NLP (Sentence Transformers) to automatically categorize project requirements into domains like FinTech, Healthcare, E-commerce, or AI/ML.
- **Dynamic Pricing & Estimation**:
  - **Complexity-Based Costing**: Features a weighted complexity engine that adjusts costs based on technical requirements (e.g., Zero Trust security, real-time WebSockets, or high-compliance HIPAA requirements).
  - **Urgency Multipliers**: Automatically calculates rush pricing premiums (up to 35%) for accelerated timelines.
  - **Domain-Specific Margins**: Adjusts project margins based on industry standards (e.g., higher margins for Cybersecurity and FinTech).
- **Roadmap & Blueprint Generation**:
  - **Visual Roadmaps**: Automatically generates sprint plans and visual milestone charts.
  - **Architecture Blueprints**: Creates structured project blueprints and folder hierarchies based on the detected tech stack.
- **Risk Assessment Engine**: Evaluates technical risks and provides mitigation strategies for every sprint.
- **Smart Advisor**: Provides feature tradeoffs and strategic advice to optimize project scope.

### 🛡️ Secure & Scalable Infrastructure
- **Role-Based Access Control (RBAC)**: Fine-grained security for four distinct user roles: Customers, Engineers, Admin, and Staff.
- **JWT-Based Authentication**: Secure, stateless authentication with extended session lifetimes for developer convenience.
- **Real-Time Notifications**: Integrated notification system for project updates, payment confirmations, and assignment alerts.
- **Persistence**: Structured SQLite database with SQLAlchemy ORM for reliable data management.
- **Dockerized Deployment**: Fully containerized environment using Docker Compose for consistent cross-system setup.

---

## 🛠️ Portals & Dashboards

### 👤 Customer Portal (`3000`)
- **Interactive Project Initiation**: Start projects with AI-guided requirement gathering.
- **AI Consultation**: Chat with an AI negotiator to refine features and budgets.
- **Real-Time Tracking**: Monitor project status, view live roadmaps, and track upcoming milestones.
- **Integrated Payments**: Secure payment gateway supporting UPI, Cards, and Netbanking.
- **Notification Center**: Stay updated on project approvals and milestone completions.

### ⚙️ Engineer Portal (`3001`)
- **Sprint Management**: Manage project execution with detailed sprint plans.
- **Risk Dashboard**: View AI-generated risk scores and mitigation recommendations for every sprint.
- **Technical Blueprints**: Access automated project architecture and file structure guides.
- **Collaboration**: Record engineer notes and track sprint-level goal achievements.

### 📊 Admin Dashboard (`3002`)
- **Global Operations**: Overview of all active projects, revenue metrics, and system-wide statistics.
- **Project Assignment**: Intelligently assign engineers to projects based on domain expertise.
- **Financial Tracking**: Monitor project margins, payment statuses, and revenue distribution.
- **User Management**: Oversee all registered users and their roles.

### 🎧 Staff Central (`3003`)
- **Lead Management**: Track and manage potential project inquiries and customer leads.
- **Support System**: Resolve customer queries and manage support tickets.
- **AI-Assisted Resolution**: Use AI insights to respond to complex customer inquiries.

---

## ⚙️ Technical Stack

- **Backend API**: FastAPI (Python), SQLAlchemy, SQLite, Pydantic.
- **AI Service**: FastAPI, Sentence Transformers (NLP), Gemini AI API, Matplotlib (for visualization).
- **Frontend**: React (JS), Modern UI, CSS Modules, React Hooks (useState, useEffect, useMemo, etc.).
- **DevOps**: Docker, Docker Compose, ripgrep (for search), PowerShell.

---

## 🔐 Quick Credentials & Setup

For detailed installation instructions, environment variables, and Docker commands, please refer to the **[SETUP.md](./SETUP.md)** file.

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@aiplatform.com` | `admin123` |
| **Staff** | `staff@aiplatform.com` | `staff123` |

*Note: For manual registration of new admin accounts, use the secret: `ai_admin_2026`*
