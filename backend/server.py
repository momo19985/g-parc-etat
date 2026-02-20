from fastapi import FastAPI, APIRouter, Depends, HTTPException, status, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import jwt, JWTError
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'fallback-secret')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

app = FastAPI()
api_router = APIRouter(prefix="/api")

# ─── MODELS ──────────────────────────────────────────────

class UserCreate(BaseModel):
    nom: str
    email: str
    password: str
    role: str = "agent"

class UserLogin(BaseModel):
    email: str
    password: str

class UserOut(BaseModel):
    id: str
    nom: str
    email: str
    role: str
    created_at: str

class VehiculeCreate(BaseModel):
    vin: str
    plaque: str
    marque: str
    modele: str
    couleur: str
    type_vehicule: str = "prive"

class VehiculeUpdate(BaseModel):
    plaque: Optional[str] = None
    marque: Optional[str] = None
    modele: Optional[str] = None
    couleur: Optional[str] = None
    type_vehicule: Optional[str] = None
    statut: Optional[str] = None

class MouvementCreate(BaseModel):
    vehicule_id: str
    motif: str
    zone: str = ""
    emplacement: str = ""
    notes: str = ""
    conducteur_nom: str = ""
    conducteur_tel: str = ""

class MouvementUpdate(BaseModel):
    statut: Optional[str] = None
    zone: Optional[str] = None
    emplacement: Optional[str] = None
    notes: Optional[str] = None

class DocumentCreate(BaseModel):
    mouvement_id: str
    type_doc: str
    nom_fichier: str

class SortieRequest(BaseModel):
    notes: str = ""

# ─── AUTH HELPERS ────────────────────────────────────────

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)

def create_token(user_id: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Token invalide")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="Utilisateur non trouvé")
        return user
    except JWTError:
        raise HTTPException(status_code=401, detail="Token invalide ou expiré")

# ─── AUDIT HELPER ────────────────────────────────────────

async def log_audit(agent_id: str, agent_nom: str, action: str, details: str, entite_type: str, entite_id: str):
    doc = {
        "id": str(uuid.uuid4()),
        "agent_id": agent_id,
        "agent_nom": agent_nom,
        "action": action,
        "details": details,
        "entite_type": entite_type,
        "entite_id": entite_id,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    await db.audit_logs.insert_one(doc)

# ─── AUTH ROUTES ─────────────────────────────────────────

@api_router.post("/auth/register")
async def register(data: UserCreate):
    existing = await db.users.find_one({"email": data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email déjà utilisé")
    user = {
        "id": str(uuid.uuid4()),
        "nom": data.nom,
        "email": data.email,
        "password_hash": hash_password(data.password),
        "role": data.role,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user)
    token = create_token(user["id"], user["role"])
    return {"token": token, "user": {"id": user["id"], "nom": user["nom"], "email": user["email"], "role": user["role"]}}

@api_router.post("/auth/login")
async def login(data: UserLogin):
    user = await db.users.find_one({"email": data.email}, {"_id": 0})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Email ou mot de passe incorrect")
    token = create_token(user["id"], user["role"])
    return {"token": token, "user": {"id": user["id"], "nom": user["nom"], "email": user["email"], "role": user["role"]}}

@api_router.get("/auth/me")
async def get_me(user=Depends(get_current_user)):
    return {"id": user["id"], "nom": user["nom"], "email": user["email"], "role": user["role"]}

# ─── VEHICULE ROUTES ────────────────────────────────────

@api_router.get("/vehicules")
async def list_vehicules(
    search: str = Query("", description="Rechercher par plaque ou VIN"),
    type_vehicule: str = Query("", description="Filtrer par type"),
    statut: str = Query("", description="Filtrer par statut"),
    user=Depends(get_current_user)
):
    query = {}
    if search:
        query["$or"] = [
            {"plaque": {"$regex": search, "$options": "i"}},
            {"vin": {"$regex": search, "$options": "i"}},
            {"marque": {"$regex": search, "$options": "i"}}
        ]
    if type_vehicule:
        query["type_vehicule"] = type_vehicule
    if statut:
        query["statut"] = statut
    vehicles = await db.vehicules.find(query, {"_id": 0}).sort("date_creation", -1).to_list(500)
    return vehicles

@api_router.post("/vehicules")
async def create_vehicule(data: VehiculeCreate, user=Depends(get_current_user)):
    existing = await db.vehicules.find_one({"vin": data.vin}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Un véhicule avec ce VIN existe déjà")
    vehicule = {
        "id": str(uuid.uuid4()),
        "vin": data.vin.upper(),
        "plaque": data.plaque.upper(),
        "marque": data.marque,
        "modele": data.modele,
        "couleur": data.couleur,
        "type_vehicule": data.type_vehicule,
        "statut": "en_attente",
        "date_creation": datetime.now(timezone.utc).isoformat()
    }
    await db.vehicules.insert_one(vehicule)
    await log_audit(user["id"], user["nom"], "creation_vehicule", f"Véhicule {vehicule['plaque']} créé", "vehicule", vehicule["id"])
    result = await db.vehicules.find_one({"id": vehicule["id"]}, {"_id": 0})
    return result

@api_router.get("/vehicules/{vehicule_id}")
async def get_vehicule(vehicule_id: str, user=Depends(get_current_user)):
    v = await db.vehicules.find_one({"id": vehicule_id}, {"_id": 0})
    if not v:
        raise HTTPException(status_code=404, detail="Véhicule non trouvé")
    return v

@api_router.put("/vehicules/{vehicule_id}")
async def update_vehicule(vehicule_id: str, data: VehiculeUpdate, user=Depends(get_current_user)):
    updates = {k: v for k, v in data.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="Aucune donnée à mettre à jour")
    await db.vehicules.update_one({"id": vehicule_id}, {"$set": updates})
    await log_audit(user["id"], user["nom"], "modification_vehicule", f"Véhicule {vehicule_id} mis à jour: {list(updates.keys())}", "vehicule", vehicule_id)
    v = await db.vehicules.find_one({"id": vehicule_id}, {"_id": 0})
    return v

@api_router.delete("/vehicules/{vehicule_id}")
async def delete_vehicule(vehicule_id: str, user=Depends(get_current_user)):
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Accès refusé")
    result = await db.vehicules.delete_one({"id": vehicule_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Véhicule non trouvé")
    await log_audit(user["id"], user["nom"], "suppression_vehicule", f"Véhicule {vehicule_id} supprimé", "vehicule", vehicule_id)
    return {"message": "Véhicule supprimé"}

# ─── MOUVEMENT ROUTES ───────────────────────────────────

@api_router.get("/mouvements")
async def list_mouvements(
    statut: str = Query("", description="Filtrer par statut"),
    motif: str = Query("", description="Filtrer par motif"),
    user=Depends(get_current_user)
):
    query = {}
    if statut:
        query["statut"] = statut
    if motif:
        query["motif"] = motif
    mouvements = await db.mouvements.find(query, {"_id": 0}).sort("date_entree", -1).to_list(500)
    return mouvements

@api_router.post("/mouvements")
async def create_mouvement(data: MouvementCreate, user=Depends(get_current_user)):
    vehicule = await db.vehicules.find_one({"id": data.vehicule_id}, {"_id": 0})
    if not vehicule:
        raise HTTPException(status_code=404, detail="Véhicule non trouvé")
    qr_code = f"GPARC-{str(uuid.uuid4())[:8].upper()}"
    mouvement = {
        "id": str(uuid.uuid4()),
        "vehicule_id": data.vehicule_id,
        "vehicule_plaque": vehicule["plaque"],
        "vehicule_marque": vehicule["marque"],
        "vehicule_modele": vehicule.get("modele", ""),
        "date_entree": datetime.now(timezone.utc).isoformat(),
        "date_sortie": None,
        "agent_entree_id": user["id"],
        "agent_entree_nom": user["nom"],
        "agent_sortie_id": None,
        "agent_sortie_nom": None,
        "motif": data.motif,
        "zone": data.zone,
        "emplacement": data.emplacement,
        "statut": "entree",
        "qr_code": qr_code,
        "notes": data.notes,
        "conducteur_nom": data.conducteur_nom,
        "conducteur_tel": data.conducteur_tel
    }
    await db.mouvements.insert_one(mouvement)
    await db.vehicules.update_one({"id": data.vehicule_id}, {"$set": {"statut": "stocke"}})
    await log_audit(user["id"], user["nom"], "entree_vehicule", f"Entrée du véhicule {vehicule['plaque']} - Motif: {data.motif}", "mouvement", mouvement["id"])
    result = await db.mouvements.find_one({"id": mouvement["id"]}, {"_id": 0})
    return result

@api_router.get("/mouvements/{mouvement_id}")
async def get_mouvement(mouvement_id: str, user=Depends(get_current_user)):
    m = await db.mouvements.find_one({"id": mouvement_id}, {"_id": 0})
    if not m:
        raise HTTPException(status_code=404, detail="Mouvement non trouvé")
    return m

@api_router.put("/mouvements/{mouvement_id}")
async def update_mouvement(mouvement_id: str, data: MouvementUpdate, user=Depends(get_current_user)):
    updates = {k: v for k, v in data.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="Aucune donnée")
    # Update vehicle status based on movement status
    mouvement = await db.mouvements.find_one({"id": mouvement_id}, {"_id": 0})
    if not mouvement:
        raise HTTPException(status_code=404, detail="Mouvement non trouvé")
    if "statut" in updates:
        status_map = {"stocke": "stocke", "en_traitement": "en_traitement", "valide": "bon_pour_sortie"}
        if updates["statut"] in status_map:
            await db.vehicules.update_one({"id": mouvement["vehicule_id"]}, {"$set": {"statut": status_map[updates["statut"]]}})
    await db.mouvements.update_one({"id": mouvement_id}, {"$set": updates})
    await log_audit(user["id"], user["nom"], "modification_mouvement", f"Mouvement {mouvement_id} mis à jour: {updates}", "mouvement", mouvement_id)
    result = await db.mouvements.find_one({"id": mouvement_id}, {"_id": 0})
    return result

@api_router.post("/mouvements/{mouvement_id}/sortie")
async def sortie_vehicule(mouvement_id: str, data: SortieRequest, user=Depends(get_current_user)):
    mouvement = await db.mouvements.find_one({"id": mouvement_id}, {"_id": 0})
    if not mouvement:
        raise HTTPException(status_code=404, detail="Mouvement non trouvé")
    if mouvement["statut"] not in ["valide", "bon_pour_sortie", "entree", "stocke", "en_traitement"]:
        raise HTTPException(status_code=400, detail="Ce mouvement ne peut pas être clôturé")
    updates = {
        "statut": "sorti",
        "date_sortie": datetime.now(timezone.utc).isoformat(),
        "agent_sortie_id": user["id"],
        "agent_sortie_nom": user["nom"],
        "notes": data.notes if data.notes else mouvement.get("notes", "")
    }
    await db.mouvements.update_one({"id": mouvement_id}, {"$set": updates})
    await db.vehicules.update_one({"id": mouvement["vehicule_id"]}, {"$set": {"statut": "sorti"}})
    await log_audit(user["id"], user["nom"], "sortie_vehicule", f"Sortie du véhicule {mouvement['vehicule_plaque']}", "mouvement", mouvement_id)
    result = await db.mouvements.find_one({"id": mouvement_id}, {"_id": 0})
    return result

# ─── DOCUMENT ROUTES ────────────────────────────────────

@api_router.get("/documents")
async def list_documents(mouvement_id: str = Query(""), user=Depends(get_current_user)):
    query = {}
    if mouvement_id:
        query["mouvement_id"] = mouvement_id
    docs = await db.documents.find(query, {"_id": 0}).sort("date_creation", -1).to_list(500)
    return docs

@api_router.post("/documents")
async def create_document(data: DocumentCreate, user=Depends(get_current_user)):
    doc = {
        "id": str(uuid.uuid4()),
        "mouvement_id": data.mouvement_id,
        "type_doc": data.type_doc,
        "nom_fichier": data.nom_fichier,
        "statut_validation": "en_attente",
        "validateur_id": None,
        "validateur_nom": None,
        "date_creation": datetime.now(timezone.utc).isoformat(),
        "date_validation": None,
        "createur_id": user["id"],
        "createur_nom": user["nom"]
    }
    await db.documents.insert_one(doc)
    await log_audit(user["id"], user["nom"], "ajout_document", f"Document {data.type_doc} ajouté au mouvement {data.mouvement_id}", "document", doc["id"])
    result = await db.documents.find_one({"id": doc["id"]}, {"_id": 0})
    return result

@api_router.put("/documents/{doc_id}/valider")
async def valider_document(doc_id: str, action: str = Query(..., description="valider ou refuser"), user=Depends(get_current_user)):
    if user["role"] not in ["admin", "inspecteur"]:
        raise HTTPException(status_code=403, detail="Seuls les inspecteurs et admins peuvent valider")
    if action not in ["valider", "refuser"]:
        raise HTTPException(status_code=400, detail="Action invalide")
    statut = "valide" if action == "valider" else "refuse"
    updates = {
        "statut_validation": statut,
        "validateur_id": user["id"],
        "validateur_nom": user["nom"],
        "date_validation": datetime.now(timezone.utc).isoformat()
    }
    await db.documents.update_one({"id": doc_id}, {"$set": updates})
    await log_audit(user["id"], user["nom"], f"document_{action}", f"Document {doc_id} {statut}", "document", doc_id)
    result = await db.documents.find_one({"id": doc_id}, {"_id": 0})
    return result

# ─── ALERTE ROUTES ──────────────────────────────────────

@api_router.get("/alertes")
async def list_alertes(statut: str = Query(""), user=Depends(get_current_user)):
    query = {}
    if statut:
        query["statut"] = statut
    alertes = await db.alertes.find(query, {"_id": 0}).sort("date_creation", -1).to_list(500)
    return alertes

@api_router.put("/alertes/{alerte_id}/traiter")
async def traiter_alerte(alerte_id: str, user=Depends(get_current_user)):
    updates = {
        "statut": "traitee",
        "date_traitement": datetime.now(timezone.utc).isoformat(),
        "traite_par_id": user["id"],
        "traite_par_nom": user["nom"]
    }
    await db.alertes.update_one({"id": alerte_id}, {"$set": updates})
    await log_audit(user["id"], user["nom"], "traitement_alerte", f"Alerte {alerte_id} traitée", "alerte", alerte_id)
    result = await db.alertes.find_one({"id": alerte_id}, {"_id": 0})
    return result

@api_router.post("/alertes/verifier")
async def verifier_alertes(user=Depends(get_current_user)):
    """Check all active movements for overdue vehicles (>90 days)"""
    seuil = (datetime.now(timezone.utc) - timedelta(days=90)).isoformat()
    mouvements_actifs = await db.mouvements.find(
        {"statut": {"$nin": ["sorti"]}, "date_entree": {"$lt": seuil}},
        {"_id": 0}
    ).to_list(500)
    created = 0
    for m in mouvements_actifs:
        existing = await db.alertes.find_one({"mouvement_id": m["id"], "statut": "active"}, {"_id": 0})
        if not existing:
            alerte = {
                "id": str(uuid.uuid4()),
                "vehicule_id": m["vehicule_id"],
                "vehicule_plaque": m["vehicule_plaque"],
                "mouvement_id": m["id"],
                "type_alerte": "depassement_delai",
                "message": f"Le véhicule {m['vehicule_plaque']} dépasse le délai légal de 90 jours (entré le {m['date_entree'][:10]})",
                "statut": "active",
                "date_creation": datetime.now(timezone.utc).isoformat(),
                "date_traitement": None,
                "traite_par_id": None,
                "traite_par_nom": None
            }
            await db.alertes.insert_one(alerte)
            created += 1
    return {"message": f"{created} nouvelles alertes créées", "total_verifiees": len(mouvements_actifs)}

# ─── AUDIT ROUTES ───────────────────────────────────────

@api_router.get("/audit-logs")
async def list_audit_logs(
    entite_type: str = Query(""),
    limit: int = Query(100, le=500),
    user=Depends(get_current_user)
):
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Accès réservé aux administrateurs")
    query = {}
    if entite_type:
        query["entite_type"] = entite_type
    logs = await db.audit_logs.find(query, {"_id": 0}).sort("timestamp", -1).to_list(limit)
    return logs

# ─── DASHBOARD ROUTES ───────────────────────────────────

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(user=Depends(get_current_user)):
    total_vehicules = await db.vehicules.count_documents({})
    vehicules_stockes = await db.vehicules.count_documents({"statut": {"$in": ["stocke", "en_traitement", "bon_pour_sortie", "en_attente"]}})
    vehicules_sortis = await db.vehicules.count_documents({"statut": "sorti"})
    total_mouvements = await db.mouvements.count_documents({})
    mouvements_actifs = await db.mouvements.count_documents({"statut": {"$nin": ["sorti"]}})
    alertes_actives = await db.alertes.count_documents({"statut": "active"})
    
    # Vehicle type distribution
    type_counts = {}
    for t in ["prive", "etat", "saisi"]:
        type_counts[t] = await db.vehicules.count_documents({"type_vehicule": t})
    
    # Status distribution
    status_counts = {}
    for s in ["en_attente", "stocke", "en_traitement", "bon_pour_sortie", "sorti"]:
        status_counts[s] = await db.vehicules.count_documents({"statut": s})
    
    # Recent movements
    recent = await db.mouvements.find({}, {"_id": 0}).sort("date_entree", -1).to_list(10)
    
    # Motif distribution
    motif_counts = {}
    for m in ["saisie", "immatriculation", "controle_technique", "fourriere"]:
        motif_counts[m] = await db.mouvements.count_documents({"motif": m})
    
    capacite_max = 200
    taux_occupation = round((vehicules_stockes / capacite_max) * 100, 1) if capacite_max > 0 else 0
    
    return {
        "total_vehicules": total_vehicules,
        "vehicules_stockes": vehicules_stockes,
        "vehicules_sortis": vehicules_sortis,
        "total_mouvements": total_mouvements,
        "mouvements_actifs": mouvements_actifs,
        "alertes_actives": alertes_actives,
        "taux_occupation": taux_occupation,
        "capacite_max": capacite_max,
        "type_counts": type_counts,
        "status_counts": status_counts,
        "motif_counts": motif_counts,
        "recent_mouvements": recent
    }

# ─── ZONES ROUTE ────────────────────────────────────────

@api_router.get("/zones")
async def list_zones(user=Depends(get_current_user)):
    zones = [
        {"id": "A", "nom": "Zone A - Saisies", "capacite": 50, "type": "saisie"},
        {"id": "B", "nom": "Zone B - Immatriculation", "capacite": 40, "type": "immatriculation"},
        {"id": "C", "nom": "Zone C - Contrôle Technique", "capacite": 30, "type": "controle"},
        {"id": "D", "nom": "Zone D - Fourrière", "capacite": 40, "type": "fourriere"},
        {"id": "E", "nom": "Zone E - Transit", "capacite": 40, "type": "transit"}
    ]
    for z in zones:
        z["occupe"] = await db.mouvements.count_documents({"zone": z["id"], "statut": {"$nin": ["sorti"]}})
    return zones

# ─── USERS ROUTE ────────────────────────────────────────

@api_router.get("/users")
async def list_users(user=Depends(get_current_user)):
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Accès réservé")
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).sort("created_at", -1).to_list(100)
    return users

# ─── APP CONFIG ─────────────────────────────────────────

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ─── SEED DATA ──────────────────────────────────────────

async def seed_data():
    admin_exists = await db.users.find_one({"email": "admin@gparc.gov"})
    if admin_exists:
        return
    
    logger.info("Seeding initial data...")
    
    # Create users
    users = [
        {"id": str(uuid.uuid4()), "nom": "Administrateur", "email": "admin@gparc.gov", "password_hash": hash_password("admin123"), "role": "admin", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "nom": "Inspecteur Diallo", "email": "diallo@gparc.gov", "password_hash": hash_password("inspect123"), "role": "inspecteur", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "nom": "Agent Traoré", "email": "traore@gparc.gov", "password_hash": hash_password("agent123"), "role": "agent", "created_at": datetime.now(timezone.utc).isoformat()},
    ]
    await db.users.insert_many(users)
    agent = users[2]
    
    # Create vehicles
    vehicules = [
        {"id": str(uuid.uuid4()), "vin": "WBA3B1C51FK195678", "plaque": "AB-1234-CD", "marque": "Toyota", "modele": "Hilux", "couleur": "Blanc", "type_vehicule": "saisi", "statut": "stocke", "date_creation": (datetime.now(timezone.utc) - timedelta(days=120)).isoformat()},
        {"id": str(uuid.uuid4()), "vin": "1HGBH41JXMN109876", "plaque": "EF-5678-GH", "marque": "Peugeot", "modele": "308", "couleur": "Noir", "type_vehicule": "prive", "statut": "en_traitement", "date_creation": (datetime.now(timezone.utc) - timedelta(days=45)).isoformat()},
        {"id": str(uuid.uuid4()), "vin": "JTDKN3DU5A0123456", "plaque": "IJ-9012-KL", "marque": "Renault", "modele": "Duster", "couleur": "Gris", "type_vehicule": "etat", "statut": "stocke", "date_creation": (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()},
        {"id": str(uuid.uuid4()), "vin": "5YJSA1DG9DFP14616", "plaque": "MN-3456-OP", "marque": "Mercedes", "modele": "Classe C", "couleur": "Bleu", "type_vehicule": "saisi", "statut": "bon_pour_sortie", "date_creation": (datetime.now(timezone.utc) - timedelta(days=95)).isoformat()},
        {"id": str(uuid.uuid4()), "vin": "WVWZZZ3CZWE123789", "plaque": "QR-7890-ST", "marque": "Hyundai", "modele": "Tucson", "couleur": "Rouge", "type_vehicule": "prive", "statut": "sorti", "date_creation": (datetime.now(timezone.utc) - timedelta(days=60)).isoformat()},
        {"id": str(uuid.uuid4()), "vin": "KMHD74LFXMU654321", "plaque": "UV-2345-WX", "marque": "Nissan", "modele": "Patrol", "couleur": "Blanc", "type_vehicule": "etat", "statut": "en_attente", "date_creation": datetime.now(timezone.utc).isoformat()},
    ]
    await db.vehicules.insert_many(vehicules)
    
    # Create movements
    mouvements = []
    for i, v in enumerate(vehicules[:5]):
        m = {
            "id": str(uuid.uuid4()),
            "vehicule_id": v["id"],
            "vehicule_plaque": v["plaque"],
            "vehicule_marque": v["marque"],
            "vehicule_modele": v["modele"],
            "date_entree": v["date_creation"],
            "date_sortie": datetime.now(timezone.utc).isoformat() if v["statut"] == "sorti" else None,
            "agent_entree_id": agent["id"],
            "agent_entree_nom": agent["nom"],
            "agent_sortie_id": agent["id"] if v["statut"] == "sorti" else None,
            "agent_sortie_nom": agent["nom"] if v["statut"] == "sorti" else None,
            "motif": ["saisie", "immatriculation", "controle_technique", "saisie", "fourriere"][i],
            "zone": ["A", "B", "C", "A", "D"][i],
            "emplacement": f"Emplacement {i+1}",
            "statut": {"stocke": "stocke", "en_traitement": "en_traitement", "stocke": "stocke", "bon_pour_sortie": "valide", "sorti": "sorti"}.get(v["statut"], "entree"),
            "qr_code": f"GPARC-{str(uuid.uuid4())[:8].upper()}",
            "notes": "",
            "conducteur_nom": f"Conducteur {i+1}",
            "conducteur_tel": f"+223 7{i}00 0000"
        }
        mouvements.append(m)
    await db.mouvements.insert_many(mouvements)
    
    # Create alerts for overdue vehicles
    alerte = {
        "id": str(uuid.uuid4()),
        "vehicule_id": vehicules[0]["id"],
        "vehicule_plaque": vehicules[0]["plaque"],
        "mouvement_id": mouvements[0]["id"],
        "type_alerte": "depassement_delai",
        "message": f"Le véhicule {vehicules[0]['plaque']} dépasse le délai légal de 90 jours",
        "statut": "active",
        "date_creation": datetime.now(timezone.utc).isoformat(),
        "date_traitement": None,
        "traite_par_id": None,
        "traite_par_nom": None
    }
    await db.alertes.insert_one(alerte)
    
    alerte2 = {
        "id": str(uuid.uuid4()),
        "vehicule_id": vehicules[3]["id"],
        "vehicule_plaque": vehicules[3]["plaque"],
        "mouvement_id": mouvements[3]["id"],
        "type_alerte": "depassement_delai",
        "message": f"Le véhicule {vehicules[3]['plaque']} dépasse le délai légal de 90 jours",
        "statut": "active",
        "date_creation": datetime.now(timezone.utc).isoformat(),
        "date_traitement": None,
        "traite_par_id": None,
        "traite_par_nom": None
    }
    await db.alertes.insert_one(alerte2)
    
    # Create sample documents
    docs = [
        {"id": str(uuid.uuid4()), "mouvement_id": mouvements[0]["id"], "type_doc": "pv_saisie", "nom_fichier": "PV_Saisie_AB1234CD.pdf", "statut_validation": "valide", "validateur_id": users[1]["id"], "validateur_nom": users[1]["nom"], "date_creation": vehicules[0]["date_creation"], "date_validation": datetime.now(timezone.utc).isoformat(), "createur_id": agent["id"], "createur_nom": agent["nom"]},
        {"id": str(uuid.uuid4()), "mouvement_id": mouvements[1]["id"], "type_doc": "certificat_conformite", "nom_fichier": "Certificat_EF5678GH.pdf", "statut_validation": "en_attente", "validateur_id": None, "validateur_nom": None, "date_creation": vehicules[1]["date_creation"], "date_validation": None, "createur_id": agent["id"], "createur_nom": agent["nom"]},
        {"id": str(uuid.uuid4()), "mouvement_id": mouvements[3]["id"], "type_doc": "quittance", "nom_fichier": "Quittance_MN3456OP.pdf", "statut_validation": "valide", "validateur_id": users[1]["id"], "validateur_nom": users[1]["nom"], "date_creation": vehicules[3]["date_creation"], "date_validation": datetime.now(timezone.utc).isoformat(), "createur_id": agent["id"], "createur_nom": agent["nom"]},
    ]
    await db.documents.insert_many(docs)
    
    logger.info("Seed data created successfully")

@app.on_event("startup")
async def startup():
    await seed_data()

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
