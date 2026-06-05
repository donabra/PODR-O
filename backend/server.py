"""Faith & Match - Christian Dating App Backend"""
import os
import uuid
import logging
import asyncio
import base64
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import List, Optional, Dict

import bcrypt
import jwt
import httpx
from fastapi import FastAPI, APIRouter, HTTPException, Header, Depends, WebSocket, WebSocketDisconnect, Query
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

# ---------- Config ----------
MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALGO = "HS256"
JWT_EXPIRE_DAYS = 30
EMERGENT_SESSION_API = "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data"

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="Faith & Match")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger = logging.getLogger("faith-match")

# ---------- Bible verses (Portuguese, Almeida) ----------
VERSES = [
    {"ref": "Jeremias 29:11", "text": "Porque eu bem sei os pensamentos que penso de vós, diz o Senhor; pensamentos de paz, e não de mal, para vos dar o fim que esperais."},
    {"ref": "Provérbios 3:5-6", "text": "Confia no Senhor de todo o teu coração, e não te estribes no teu próprio entendimento."},
    {"ref": "Filipenses 4:13", "text": "Posso todas as coisas naquele que me fortalece."},
    {"ref": "Salmos 23:1", "text": "O Senhor é o meu pastor, nada me faltará."},
    {"ref": "1 Coríntios 13:4", "text": "O amor é paciente, o amor é bondoso. Não inveja, não se vangloria, não se orgulha."},
    {"ref": "Isaías 41:10", "text": "Não temas, porque eu sou contigo; não te assombres, porque eu sou teu Deus."},
    {"ref": "Romanos 8:28", "text": "Sabemos que todas as coisas cooperam para o bem daqueles que amam a Deus."},
    {"ref": "Mateus 6:33", "text": "Buscai primeiro o reino de Deus e a sua justiça, e todas estas coisas vos serão acrescentadas."},
    {"ref": "Salmos 37:4", "text": "Deleita-te também no Senhor, e ele te concederá o que deseja o teu coração."},
    {"ref": "João 3:16", "text": "Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito."},
    {"ref": "Eclesiastes 4:9", "text": "Melhor é serem dois do que um, porque têm melhor paga do seu trabalho."},
    {"ref": "Gênesis 2:24", "text": "Por isso deixará o homem o seu pai e a sua mãe, e apegar-se-á à sua mulher, e serão uma só carne."},
    {"ref": "1 João 4:7", "text": "Amados, amemo-nos uns aos outros; porque o amor é de Deus."},
    {"ref": "Salmos 46:10", "text": "Aquietai-vos, e sabei que eu sou Deus."},
    {"ref": "2 Timóteo 1:7", "text": "Porque Deus não nos deu o espírito de temor, mas de fortaleza, e de amor, e de moderação."},
    {"ref": "Provérbios 31:30", "text": "A mulher que teme ao Senhor, essa será louvada."},
    {"ref": "Cantares 8:7", "text": "As muitas águas não poderiam apagar o amor, nem os rios afogá-lo."},
    {"ref": "Salmos 91:1", "text": "Aquele que habita no esconderijo do Altíssimo, à sombra do Onipotente descansará."},
    {"ref": "Hebreus 11:1", "text": "Ora, a fé é o firme fundamento das coisas que se esperam, e a prova das coisas que se não veem."},
    {"ref": "Mateus 11:28", "text": "Vinde a mim, todos os que estais cansados e oprimidos, e eu vos aliviarei."},
]

DENOMINATIONS = ["Católica", "Evangélica", "Batista", "Presbiteriana", "Metodista", "Pentecostal", "Adventista", "Luterana", "Anglicana", "Ortodoxa", "Não Denominacional"]

# ---------- Pydantic Models ----------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class SessionIn(BaseModel):
    session_token: str

class UserOut(BaseModel):
    user_id: str
    email: str
    name: str
    age: Optional[int] = None
    gender: Optional[str] = None
    looking_for: Optional[str] = None
    denomination: Optional[str] = None
    faith_level: Optional[str] = None
    bio: Optional[str] = None
    favorite_verse: Optional[str] = None
    favorite_verse_ref: Optional[str] = None
    photos: List[str] = []
    city: Optional[str] = None
    country: Optional[str] = None
    onboarded: bool = False

class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    looking_for: Optional[str] = None
    denomination: Optional[str] = None
    faith_level: Optional[str] = None
    bio: Optional[str] = None
    favorite_verse: Optional[str] = None
    favorite_verse_ref: Optional[str] = None
    photos: Optional[List[str]] = None
    city: Optional[str] = None
    country: Optional[str] = None
    onboarded: Optional[bool] = None

class SwipeIn(BaseModel):
    target_user_id: str
    action: str  # "like" or "pass"

class MessageIn(BaseModel):
    text: str

class DiscoverFilter(BaseModel):
    min_age: Optional[int] = None
    max_age: Optional[int] = None
    denomination: Optional[str] = None
    gender: Optional[str] = None

# ---------- Helpers ----------
def _now():
    return datetime.now(timezone.utc)

def _hash(p: str) -> str:
    return bcrypt.hashpw(p.encode(), bcrypt.gensalt()).decode()

def _verify(p: str, h: str) -> bool:
    try:
        return bcrypt.checkpw(p.encode(), h.encode())
    except Exception:
        return False

def _make_jwt(user_id: str) -> str:
    payload = {"sub": user_id, "exp": _now() + timedelta(days=JWT_EXPIRE_DAYS), "iat": _now()}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)

def _user_to_out(u: dict) -> dict:
    return {k: u.get(k) for k in UserOut.model_fields.keys()}

async def get_current_user(authorization: Optional[str] = Header(None)) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing token")
    token = authorization[7:]
    # Try JWT first
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
        user_id = payload.get("sub")
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if user:
            return user
    except Exception:
        pass
    # Try session_token (Emergent OAuth)
    session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if session:
        exp = session.get("expires_at")
        if isinstance(exp, datetime):
            if exp.tzinfo is None:
                exp = exp.replace(tzinfo=timezone.utc)
            if exp > _now():
                user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
                if user:
                    return user
    raise HTTPException(status_code=401, detail="Invalid token")

# ---------- Auth ----------
@api.post("/auth/register")
async def register(body: RegisterIn):
    existing = await db.users.find_one({"email": body.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    user = {
        "user_id": user_id,
        "email": body.email.lower(),
        "name": body.name,
        "password_hash": _hash(body.password),
        "auth_provider": "email",
        "photos": [],
        "onboarded": False,
        "created_at": _now(),
    }
    await db.users.insert_one(user)
    token = _make_jwt(user_id)
    user.pop("_id", None)
    user.pop("password_hash", None)
    return {"token": token, "user": _user_to_out(user)}

@api.post("/auth/login")
async def login(body: LoginIn):
    user = await db.users.find_one({"email": body.email.lower()}, {"_id": 0})
    if not user or not user.get("password_hash") or not _verify(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Email ou senha incorretos")
    token = _make_jwt(user["user_id"])
    return {"token": token, "user": _user_to_out(user)}

@api.post("/auth/session")
async def session_login(body: SessionIn):
    """Emergent Google OAuth: exchange session_token for user."""
    async with httpx.AsyncClient(timeout=15) as cli:
        r = await cli.get(EMERGENT_SESSION_API, headers={"X-Session-ID": body.session_token})
        if r.status_code != 200:
            raise HTTPException(status_code=401, detail="Sessão inválida")
        data = r.json()
    email = (data.get("email") or "").lower()
    name = data.get("name") or "Usuário"
    picture = data.get("picture")
    session_token = data.get("session_token") or body.session_token
    if not email:
        raise HTTPException(status_code=400, detail="Email não retornado pelo provedor")
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        user = {
            "user_id": user_id,
            "email": email,
            "name": name,
            "auth_provider": "google",
            "photos": [picture] if picture else [],
            "onboarded": False,
            "created_at": _now(),
        }
        await db.users.insert_one(user)
        user.pop("_id", None)
    expires_at = _now() + timedelta(days=7)
    await db.user_sessions.update_one(
        {"session_token": session_token},
        {"$set": {"session_token": session_token, "user_id": user["user_id"], "expires_at": expires_at, "created_at": _now()}},
        upsert=True,
    )
    return {"token": session_token, "user": _user_to_out(user)}

@api.get("/auth/me", response_model=UserOut)
async def me(user: dict = Depends(get_current_user)):
    return _user_to_out(user)

@api.post("/auth/logout")
async def logout(authorization: Optional[str] = Header(None)):
    if authorization and authorization.startswith("Bearer "):
        token = authorization[7:]
        await db.user_sessions.delete_one({"session_token": token})
    return {"ok": True}

# ---------- Profile ----------
@api.put("/profile", response_model=UserOut)
async def update_profile(body: ProfileUpdate, user: dict = Depends(get_current_user)):
    update = {k: v for k, v in body.model_dump().items() if v is not None}
    if update:
        await db.users.update_one({"user_id": user["user_id"]}, {"$set": update})
    updated = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0})
    return _user_to_out(updated)

# ---------- Discover ----------
@api.get("/discover")
async def discover(
    user: dict = Depends(get_current_user),
    min_age: Optional[int] = Query(None),
    max_age: Optional[int] = Query(None),
    denomination: Optional[str] = Query(None),
    gender: Optional[str] = Query(None),
):
    # Already swiped target ids
    swiped = await db.swipes.find({"user_id": user["user_id"]}, {"_id": 0, "target_user_id": 1}).to_list(10000)
    swiped_ids = {s["target_user_id"] for s in swiped}
    swiped_ids.add(user["user_id"])
    q: Dict = {"user_id": {"$nin": list(swiped_ids)}, "onboarded": True}
    if min_age is not None:
        q.setdefault("age", {})["$gte"] = min_age
    if max_age is not None:
        q.setdefault("age", {})["$lte"] = max_age
    if denomination:
        q["denomination"] = denomination
    # If user has a 'looking_for', use that as gender filter unless explicit
    eff_gender = gender or user.get("looking_for")
    if eff_gender and eff_gender != "todos":
        q["gender"] = eff_gender
    docs = await db.users.find(q, {"_id": 0, "password_hash": 0}).limit(30).to_list(30)
    return [_user_to_out(d) for d in docs]

# ---------- Swipe ----------
@api.post("/swipe")
async def swipe(body: SwipeIn, user: dict = Depends(get_current_user)):
    if body.action not in ("like", "pass"):
        raise HTTPException(status_code=400, detail="Ação inválida")
    target = await db.users.find_one({"user_id": body.target_user_id}, {"_id": 0})
    if not target:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    swipe_doc = {
        "swipe_id": f"sw_{uuid.uuid4().hex[:12]}",
        "user_id": user["user_id"],
        "target_user_id": body.target_user_id,
        "action": body.action,
        "created_at": _now(),
    }
    await db.swipes.update_one(
        {"user_id": user["user_id"], "target_user_id": body.target_user_id},
        {"$set": swipe_doc},
        upsert=True,
    )
    matched = False
    match_id = None
    if body.action == "like":
        # Check if target also liked us
        reciprocal = await db.swipes.find_one({
            "user_id": body.target_user_id,
            "target_user_id": user["user_id"],
            "action": "like",
        }, {"_id": 0})
        if reciprocal:
            # Create match (sorted ids for idempotency)
            a, b = sorted([user["user_id"], body.target_user_id])
            existing = await db.matches.find_one({"user_a": a, "user_b": b}, {"_id": 0})
            if existing:
                match_id = existing["match_id"]
            else:
                match_id = f"match_{uuid.uuid4().hex[:12]}"
                await db.matches.insert_one({
                    "match_id": match_id,
                    "user_a": a,
                    "user_b": b,
                    "created_at": _now(),
                })
            matched = True
    return {"matched": matched, "match_id": match_id, "target": _user_to_out(target) if matched else None}

# ---------- Matches ----------
@api.get("/matches")
async def list_matches(user: dict = Depends(get_current_user)):
    uid = user["user_id"]
    matches = await db.matches.find({"$or": [{"user_a": uid}, {"user_b": uid}]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    results = []
    for m in matches:
        other_id = m["user_b"] if m["user_a"] == uid else m["user_a"]
        other = await db.users.find_one({"user_id": other_id}, {"_id": 0, "password_hash": 0})
        if not other:
            continue
        last_msg = await db.messages.find_one({"match_id": m["match_id"]}, {"_id": 0}, sort=[("created_at", -1)])
        results.append({
            "match_id": m["match_id"],
            "user": _user_to_out(other),
            "last_message": last_msg.get("text") if last_msg else None,
            "last_at": (last_msg.get("created_at").isoformat() if last_msg and isinstance(last_msg.get("created_at"), datetime) else None),
            "created_at": m["created_at"].isoformat() if isinstance(m["created_at"], datetime) else m["created_at"],
        })
    return results

# ---------- Messages ----------
async def _ensure_match_member(match_id: str, uid: str) -> dict:
    m = await db.matches.find_one({"match_id": match_id}, {"_id": 0})
    if not m or uid not in (m["user_a"], m["user_b"]):
        raise HTTPException(status_code=404, detail="Match não encontrado")
    return m

@api.get("/messages/{match_id}")
async def get_messages(match_id: str, user: dict = Depends(get_current_user)):
    await _ensure_match_member(match_id, user["user_id"])
    msgs = await db.messages.find({"match_id": match_id}, {"_id": 0}).sort("created_at", 1).to_list(1000)
    for m in msgs:
        if isinstance(m.get("created_at"), datetime):
            m["created_at"] = m["created_at"].isoformat()
    return msgs

@api.post("/messages/{match_id}")
async def send_message(match_id: str, body: MessageIn, user: dict = Depends(get_current_user)):
    await _ensure_match_member(match_id, user["user_id"])
    msg = {
        "message_id": f"msg_{uuid.uuid4().hex[:12]}",
        "match_id": match_id,
        "sender_id": user["user_id"],
        "text": body.text,
        "created_at": _now(),
    }
    await db.messages.insert_one(dict(msg))
    msg["created_at"] = msg["created_at"].isoformat()
    msg.pop("_id", None)
    # Broadcast over WS
    await ws_manager.broadcast(match_id, msg)
    return msg

# ---------- Verse ----------
@api.get("/verse/daily")
async def verse_daily():
    today = datetime.now(timezone.utc).date()
    idx = (today.toordinal()) % len(VERSES)
    v = VERSES[idx]
    return {"date": today.isoformat(), **v}

@api.get("/verses/all")
async def verse_all():
    return VERSES

@api.get("/denominations")
async def denominations():
    return DENOMINATIONS

# ---------- WebSocket ----------
class WSManager:
    def __init__(self):
        self.rooms: Dict[str, List[WebSocket]] = {}
        self._lock = asyncio.Lock()

    async def connect(self, match_id: str, ws: WebSocket):
        await ws.accept()
        async with self._lock:
            self.rooms.setdefault(match_id, []).append(ws)

    async def disconnect(self, match_id: str, ws: WebSocket):
        async with self._lock:
            if match_id in self.rooms and ws in self.rooms[match_id]:
                self.rooms[match_id].remove(ws)

    async def broadcast(self, match_id: str, payload: dict):
        conns = list(self.rooms.get(match_id, []))
        for ws in conns:
            try:
                await ws.send_json(payload)
            except Exception:
                pass

ws_manager = WSManager()

@app.websocket("/api/ws/chat/{match_id}")
async def ws_chat(websocket: WebSocket, match_id: str, token: str = Query(...)):
    # Auth via token query param
    try:
        try:
            payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
            uid = payload.get("sub")
        except Exception:
            session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
            uid = session["user_id"] if session else None
        if not uid:
            await websocket.close(code=4401)
            return
        m = await db.matches.find_one({"match_id": match_id}, {"_id": 0})
        if not m or uid not in (m["user_a"], m["user_b"]):
            await websocket.close(code=4403)
            return
    except Exception:
        await websocket.close(code=4500)
        return
    await ws_manager.connect(match_id, websocket)
    try:
        while True:
            data = await websocket.receive_json()
            text = (data.get("text") or "").strip()
            if not text:
                continue
            msg = {
                "message_id": f"msg_{uuid.uuid4().hex[:12]}",
                "match_id": match_id,
                "sender_id": uid,
                "text": text,
                "created_at": _now(),
            }
            await db.messages.insert_one(dict(msg))
            msg["created_at"] = msg["created_at"].isoformat()
            msg.pop("_id", None)
            await ws_manager.broadcast(match_id, msg)
    except WebSocketDisconnect:
        await ws_manager.disconnect(match_id, websocket)
    except Exception as e:
        logger.warning("ws error: %s", e)
        await ws_manager.disconnect(match_id, websocket)

# ---------- Demo seed ----------
DEMO_PHOTOS_M = [
    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=800",
    "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=800",
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800",
    "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=800",
    "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=800",
]
DEMO_PHOTOS_F = [
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=800",
    "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=800",
    "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=800",
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800",
    "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800",
]

DEMO_USERS = [
    {"name": "Ana Beatriz", "age": 27, "gender": "feminino", "looking_for": "masculino", "denomination": "Católica", "faith_level": "Praticante", "bio": "Apaixonada por Cristo, café e boas conversas. Buscando alguém para caminhar lado a lado.", "favorite_verse": "Confia no Senhor de todo o teu coração.", "favorite_verse_ref": "Provérbios 3:5", "city": "São Paulo", "country": "Brasil"},
    {"name": "Mariana Costa", "age": 25, "gender": "feminino", "looking_for": "masculino", "denomination": "Batista", "faith_level": "Praticante", "bio": "Louvor, leitura e voluntariado. A fé move montanhas.", "favorite_verse": "Posso todas as coisas naquele que me fortalece.", "favorite_verse_ref": "Filipenses 4:13", "city": "Rio de Janeiro", "country": "Brasil"},
    {"name": "Sofia Oliveira", "age": 29, "gender": "feminino", "looking_for": "masculino", "denomination": "Evangélica", "faith_level": "Praticante", "bio": "Professora e líder de jovens. Sonhando com um lar abençoado.", "favorite_verse": "O Senhor é o meu pastor, nada me faltará.", "favorite_verse_ref": "Salmos 23:1", "city": "Lisboa", "country": "Portugal"},
    {"name": "Júlia Almeida", "age": 24, "gender": "feminino", "looking_for": "masculino", "denomination": "Presbiteriana", "faith_level": "Devota", "bio": "Estudante de Teologia. Acredito que o amor verdadeiro vem de Deus.", "favorite_verse": "O amor é paciente, o amor é bondoso.", "favorite_verse_ref": "1 Coríntios 13:4", "city": "Belo Horizonte", "country": "Brasil"},
    {"name": "Camila Souza", "age": 31, "gender": "feminino", "looking_for": "masculino", "denomination": "Pentecostal", "faith_level": "Praticante", "bio": "Adoro acampamentos, missões e churrasco com amigos da igreja.", "favorite_verse": "Buscai primeiro o reino de Deus.", "favorite_verse_ref": "Mateus 6:33", "city": "Porto Alegre", "country": "Brasil"},
    {"name": "Lucas Pereira", "age": 28, "gender": "masculino", "looking_for": "feminino", "denomination": "Católica", "faith_level": "Praticante", "bio": "Engenheiro, amante de trilhas e violão. Buscando uma companheira de fé.", "favorite_verse": "Não temas, porque eu sou contigo.", "favorite_verse_ref": "Isaías 41:10", "city": "Curitiba", "country": "Brasil"},
    {"name": "Daniel Santos", "age": 30, "gender": "masculino", "looking_for": "feminino", "denomination": "Batista", "faith_level": "Devoto", "bio": "Líder de célula, apaixonado por Jesus e pelos pequenos.", "favorite_verse": "Todas as coisas cooperam para o bem.", "favorite_verse_ref": "Romanos 8:28", "city": "Salvador", "country": "Brasil"},
    {"name": "Felipe Rocha", "age": 26, "gender": "masculino", "looking_for": "feminino", "denomination": "Evangélica", "faith_level": "Praticante", "bio": "Músico, designer e cristão. Bora orar e tomar um café?", "favorite_verse": "Deleita-te no Senhor.", "favorite_verse_ref": "Salmos 37:4", "city": "Brasília", "country": "Brasil"},
    {"name": "Gabriel Martins", "age": 32, "gender": "masculino", "looking_for": "feminino", "denomination": "Presbiteriana", "faith_level": "Praticante", "bio": "Pai de pet, advogado e ministro de louvor.", "favorite_verse": "Aquietai-vos, e sabei que eu sou Deus.", "favorite_verse_ref": "Salmos 46:10", "city": "Fortaleza", "country": "Brasil"},
    {"name": "Rafael Lima", "age": 29, "gender": "masculino", "looking_for": "feminino", "denomination": "Adventista", "faith_level": "Devoto", "bio": "Médico em formação, apaixonado pela palavra e pela natureza.", "favorite_verse": "Vinde a mim todos os que estais cansados.", "favorite_verse_ref": "Mateus 11:28", "city": "Maputo", "country": "Moçambique"},
]

DEMO_PASSWORD = "Demo@1234"

async def seed_demo():
    count = await db.users.count_documents({"auth_provider": "demo"})
    if count >= len(DEMO_USERS):
        return
    for i, u in enumerate(DEMO_USERS):
        email = f"demo{i+1}@faithmatch.app"
        if await db.users.find_one({"email": email}):
            continue
        photos_pool = DEMO_PHOTOS_F if u["gender"] == "feminino" else DEMO_PHOTOS_M
        photos = [photos_pool[i % len(photos_pool)], photos_pool[(i+1) % len(photos_pool)]]
        doc = {
            "user_id": f"user_demo_{i+1:02d}",
            "email": email,
            "name": u["name"],
            "password_hash": _hash(DEMO_PASSWORD),
            "auth_provider": "demo",
            "age": u["age"],
            "gender": u["gender"],
            "looking_for": u["looking_for"],
            "denomination": u["denomination"],
            "faith_level": u["faith_level"],
            "bio": u["bio"],
            "favorite_verse": u["favorite_verse"],
            "favorite_verse_ref": u["favorite_verse_ref"],
            "photos": photos,
            "city": u["city"],
            "country": u["country"],
            "onboarded": True,
            "created_at": _now(),
        }
        await db.users.insert_one(doc)
    logger.info("Seeded demo users")

# ---------- Lifecycle ----------
@app.on_event("startup")
async def on_startup():
    await db.users.create_index("email", unique=True)
    await db.users.create_index("user_id", unique=True)
    await db.user_sessions.create_index("session_token", unique=True)
    await db.user_sessions.create_index("expires_at", expireAfterSeconds=0)
    await db.swipes.create_index([("user_id", 1), ("target_user_id", 1)], unique=True)
    await db.matches.create_index([("user_a", 1), ("user_b", 1)], unique=True)
    await db.messages.create_index("match_id")
    await seed_demo()

@app.on_event("shutdown")
async def on_shutdown():
    client.close()

@api.get("/")
async def root():
    return {"message": "Faith & Match API", "version": "1.0"}

app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
