# G-PARC ÉTAT - PRD

## Problem Statement
Créer une plateforme de gestion du parc automobile national qui suit le cycle de vie des véhicules (entrée → stockage → opération → sortie) avec synchronisation en temps réel.

## Architecture
- **Frontend**: React + Tailwind + Shadcn UI (dark "Midnight Command" theme)
- **Backend**: FastAPI + MongoDB (Motor async)
- **Auth**: JWT with roles (admin, inspecteur, agent)
- **Language**: French interface

## What's Been Implemented (Feb 2026)
- JWT Authentication with 3 roles (admin, inspecteur, agent)
- Dashboard with stats cards, bar chart (statut), pie chart (motif), recent movements
- Vehicle CRUD with search/filter by type and status
- Movement tracking with full workflow (entrée → stocké → en traitement → validé → sorti)
- Multi-step new entry form (4 steps: vehicle → motif → zone → confirmation)
- Document management with validation workflow (en attente → validé/refusé)
- Alert system for overdue vehicles (90+ days)
- Complete audit log (admin only)
- Zone management with occupancy tracking
- Seed data: 6 vehicles, 5 movements, 3 documents, 2 alerts, 3 users

## Test Results
- Backend: 100% (36/36 tests passed)
- Frontend: 95%+ (all major features working)

## Prioritized Backlog
### P0 (Critical - Next)
- File upload for documents (currently filename-only)
- Real QR code generation and scanning

### P1 (Important)
- Mobile-responsive layout
- Vehicle photo inventory (camera integration)
- Electronic signature capture
- Search by QR code

### P2 (Nice to Have)
- Export reports (PDF/Excel)
- Real-time notifications (WebSocket)
- Offline mode with sync
- API integration with state systems
- Role management UI
- Multi-language support
