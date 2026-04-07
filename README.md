# G-PARC ÉTAT - Système de Gestion du Parc Automobile National

## Vue d'ensemble

G-PARC ÉTAT est une plateforme web professionnelle de gestion du parc automobile national. Elle permet de suivre le cycle de vie complet d'un véhicule : de son entrée dans le parc jusqu'à sa sortie définitive.

---

## Architecture Technique

```
┌─────────────────────────────────────────────────┐
│                   Frontend                       │
│          React + Tailwind CSS + Shadcn UI        │
│              (Port 3000)                         │
├─────────────────────────────────────────────────┤
│                   Backend API                    │
│              FastAPI (Python)                    │
│              (Port 8001)                         │
├─────────────────────────────────────────────────┤
│                  Base de Données                 │
│                   MongoDB                        │
│              (Port 27017)                        │
└─────────────────────────────────────────────────┘
```

### Stack Technique
| Composant | Technologie |
|-----------|-------------|
| Frontend | React 19, Tailwind CSS 3, Shadcn UI, Recharts |
| Backend | FastAPI, Motor (async MongoDB), Pydantic |
| Base de données | MongoDB |
| Authentification | JWT (python-jose + bcrypt) |
| Thème | "Midnight Command" (dark mode) |
| Langue | Français (fr-FR) |

---

## Structure du Projet

```
/app/
├── backend/
│   ├── server.py              # API FastAPI complète
│   ├── requirements.txt       # Dépendances Python
│   └── .env                   # Variables d'environnement
├── frontend/
│   ├── package.json           # Dépendances Node.js
│   ├── tailwind.config.js     # Configuration Tailwind
│   ├── .env                   # Variables d'environnement frontend
│   ├── public/                # Assets statiques
│   └── src/
│       ├── index.js           # Point d'entrée React
│       ├── index.css          # Styles globaux + thème dark
│       ├── App.js             # Router + AuthContext
│       ├── App.css            # Styles personnalisés
│       ├── components/
│       │   ├── Layout.js      # Layout principal (sidebar + header)
│       │   ├── Sidebar.js     # Navigation latérale
│       │   └── ui/            # Composants Shadcn UI
│       └── pages/
│           ├── LoginPage.js          # Page de connexion
│           ├── DashboardPage.js      # Tableau de bord
│           ├── VehiculesPage.js      # Gestion des véhicules
│           ├── MouvementsPage.js     # Suivi des mouvements
│           ├── NouvelleEntreePage.js  # Formulaire d'entrée
│           ├── DocumentsPage.js      # Gestion des documents
│           ├── AlertesPage.js        # Alertes de dépassement
│           └── AuditPage.js          # Journal d'audit
├── memory/
│   └── PRD.md                 # Product Requirements Document
└── README.md                  # Ce fichier
```

---

## Fonctionnalités

### 1. Authentification JWT
- 3 rôles : **Admin**, **Inspecteur**, **Agent**
- Tokens JWT avec expiration 24h
- Protection des routes par rôle

### 2. Tableau de Bord
- Taux d'occupation du parc
- Nombre de véhicules par statut (graphique barres)
- Répartition par motif d'entrée (graphique camembert)
- Mouvements récents
- Compteur d'alertes actives

### 3. Gestion des Véhicules
- CRUD complet (Créer, Lire, Modifier, Supprimer)
- Recherche par plaque, VIN ou marque
- Filtres par type (Privé, État, Saisi) et statut
- Statuts : En attente → Stocké → En traitement → Bon pour sortie → Sorti

### 4. Suivi des Mouvements
- Enregistrement des entrées/sorties
- Workflow de progression du statut
- Code QR unique par mouvement
- Informations conducteur et motif

### 5. Formulaire Nouvelle Entrée (4 étapes)
1. **Véhicule** : Informations du véhicule (nouveau ou existant)
2. **Conducteur** : Motif d'entrée et informations du conducteur
3. **Zone** : Affectation à une zone de stationnement
4. **Confirmation** : Récapitulatif et validation

### 6. Gestion des Documents
- Types : PV de Saisie, Quittance, Certificat de Conformité
- Workflow de validation (En attente → Validé / Refusé)
- Validation réservée aux Inspecteurs et Admins

### 7. Alertes
- Détection automatique des véhicules dépassant 90 jours
- Traitement manuel des alertes
- Historique des alertes traitées

### 8. Journal d'Audit (Admin uniquement)
- Traçabilité complète de toutes les actions
- Filtrage par type d'entité
- Horodatage et identification de l'agent

---

## API Endpoints

### Authentification
| Méthode | Route | Description |
|---------|-------|-------------|
| POST | `/api/auth/register` | Inscription |
| POST | `/api/auth/login` | Connexion |
| GET | `/api/auth/me` | Profil utilisateur |

### Véhicules
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/vehicules` | Liste (avec recherche/filtres) |
| POST | `/api/vehicules` | Créer un véhicule |
| GET | `/api/vehicules/{id}` | Détail d'un véhicule |
| PUT | `/api/vehicules/{id}` | Modifier un véhicule |
| DELETE | `/api/vehicules/{id}` | Supprimer (admin) |

### Mouvements
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/mouvements` | Liste des mouvements |
| POST | `/api/mouvements` | Enregistrer une entrée |
| GET | `/api/mouvements/{id}` | Détail d'un mouvement |
| PUT | `/api/mouvements/{id}` | Mettre à jour le statut |
| POST | `/api/mouvements/{id}/sortie` | Enregistrer une sortie |

### Documents
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/documents` | Liste des documents |
| POST | `/api/documents` | Ajouter un document |
| PUT | `/api/documents/{id}/valider` | Valider/Refuser |

### Alertes
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/alertes` | Liste des alertes |
| PUT | `/api/alertes/{id}/traiter` | Traiter une alerte |
| POST | `/api/alertes/verifier` | Vérifier les dépassements |

### Dashboard & Autres
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/dashboard/stats` | Statistiques du tableau de bord |
| GET | `/api/zones` | Liste des zones |
| GET | `/api/audit-logs` | Journal d'audit (admin) |
| GET | `/api/users` | Liste des utilisateurs (admin) |

---

## Base de Données (Collections MongoDB)

### users
```json
{
  "id": "uuid",
  "nom": "string",
  "email": "string",
  "password_hash": "bcrypt hash",
  "role": "admin | inspecteur | agent",
  "created_at": "ISO datetime"
}
```

### vehicules
```json
{
  "id": "uuid",
  "vin": "string (unique)",
  "plaque": "string",
  "marque": "string",
  "modele": "string",
  "couleur": "string",
  "type_vehicule": "prive | etat | saisi",
  "statut": "en_attente | stocke | en_traitement | bon_pour_sortie | sorti",
  "date_creation": "ISO datetime"
}
```

### mouvements
```json
{
  "id": "uuid",
  "vehicule_id": "uuid",
  "vehicule_plaque": "string",
  "vehicule_marque": "string",
  "date_entree": "ISO datetime",
  "date_sortie": "ISO datetime | null",
  "agent_entree_id": "uuid",
  "agent_entree_nom": "string",
  "motif": "saisie | immatriculation | controle_technique | fourriere",
  "zone": "A | B | C | D | E",
  "emplacement": "string",
  "statut": "entree | stocke | en_traitement | valide | sorti",
  "qr_code": "GPARC-XXXXXXXX",
  "conducteur_nom": "string",
  "conducteur_tel": "string"
}
```

### documents
```json
{
  "id": "uuid",
  "mouvement_id": "uuid",
  "type_doc": "pv_saisie | quittance | certificat_conformite | autre",
  "nom_fichier": "string",
  "statut_validation": "en_attente | valide | refuse",
  "validateur_nom": "string | null",
  "date_creation": "ISO datetime"
}
```

### alertes
```json
{
  "id": "uuid",
  "vehicule_id": "uuid",
  "vehicule_plaque": "string",
  "type_alerte": "depassement_delai",
  "message": "string",
  "statut": "active | traitee",
  "date_creation": "ISO datetime"
}
```

### audit_logs
```json
{
  "id": "uuid",
  "agent_id": "uuid",
  "agent_nom": "string",
  "action": "string",
  "details": "string",
  "entite_type": "vehicule | mouvement | document | alerte",
  "entite_id": "uuid",
  "timestamp": "ISO datetime"
}
```

---

## Installation et Déploiement

### Prérequis
- Python 3.11+
- Node.js 18+
- MongoDB 6+

### Backend
```bash
cd backend
pip install -r requirements.txt
# Configurer le .env
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### Frontend
```bash
cd frontend
yarn install
# Configurer le .env (REACT_APP_BACKEND_URL)
yarn start
```

### Variables d'environnement

**Backend (.env)**
```
MONGO_URL="mongodb://localhost:27017"
DB_NAME="gparc_etat"
CORS_ORIGINS="*"
JWT_SECRET="votre-clé-secrète"
```

**Frontend (.env)**
```
REACT_APP_BACKEND_URL=http://localhost:8001
```

---

## Comptes de Démonstration

| Rôle | Email | Mot de passe |
|------|-------|-------------|
| Admin | admin@gparc.gov | admin123 |
| Inspecteur | diallo@gparc.gov | inspect123 |
| Agent | traore@gparc.gov | agent123 |

---

## Zones du Parc

| Zone | Nom | Capacité | Type |
|------|-----|----------|------|
| A | Zone A - Saisies | 50 | Saisie |
| B | Zone B - Immatriculation | 40 | Immatriculation |
| C | Zone C - Contrôle Technique | 30 | Contrôle |
| D | Zone D - Fourrière | 40 | Fourrière |
| E | Zone E - Transit | 40 | Transit |

---

## Évolutions Futures

### P0 - Priorité Haute
- Upload réel de fichiers (images/PDF)
- Génération de QR codes réels (image)
- Scan QR code pour recherche rapide

### P1 - Important
- Application mobile (Flutter) pour les agents terrain
- Signature électronique capture
- Inventaire photo des véhicules
- Export PDF des rapports

### P2 - Nice to Have
- Notifications temps réel (WebSocket)
- Mode hors-ligne avec synchronisation
- Intégration API systèmes étatiques
- Reconnaissance OCR des plaques

---

## Licence

Projet développé pour la gestion du parc automobile national.
