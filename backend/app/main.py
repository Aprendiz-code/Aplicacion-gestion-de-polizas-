from contextlib import asynccontextmanager
from datetime import datetime
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session, select
from .db import get_session, init_db
from .models import Policy, Client, ManagementAction, PolicyUpdate, ActionCreate, RenewalCreate, ActionType, PolicyStatus
from .seed import seed_if_needed
from .services import get_dashboard, normalize_policy, policy_to_dict, get_today

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    from .db import engine
    with Session(engine) as session:
        seed_if_needed(session)
    yield

app = FastAPI(title="Agentemotor Renewals Desk", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:5174", "http://127.0.0.1:5174", "http://localhost:5180", "http://127.0.0.1:5180"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/health")
def health():
    return {"ok": True, "today": get_today().isoformat()}

@app.get("/api/meta")
def meta():
    return {
        "states": [s.value for s in PolicyStatus],
        "insurers": ["Sura", "Allianz", "Bolívar", "Mapfre", "Axa Colpatria"],
        "priorities": ["low", "medium", "high", "critical"],
    }

@app.get("/api/dashboard")
def dashboard(session: Session = Depends(get_session)):
    return get_dashboard(session)

@app.get("/api/policies")
def list_policies(session: Session = Depends(get_session)):
    return get_dashboard(session)["policies"]

@app.get("/api/policies/{policy_id}")
def get_policy(policy_id: int, session: Session = Depends(get_session)):
    policy = session.get(Policy, policy_id)
    if not policy:
        raise HTTPException(404, "Policy not found")
    client = session.get(Client, policy.client_id)
    actions = session.exec(select(ManagementAction).where(ManagementAction.policy_id == policy_id)).all()
    return policy_to_dict(policy, client, actions)

@app.patch("/api/policies/{policy_id}")
def update_policy(policy_id: int, payload: PolicyUpdate, session: Session = Depends(get_session)):
    policy = session.get(Policy, policy_id)
    if not policy:
        raise HTTPException(404, "Policy not found")
    if payload.status:
        policy.status = payload.status
    if payload.priority:
        policy.priority = payload.priority
    if payload.notes is not None:
        policy.notes = payload.notes[:500]
    if payload.isManaged is not None:
        policy.is_managed = payload.isManaged
        policy.managed_at = datetime.utcnow() if payload.isManaged else None
        if payload.isManaged:
            session.add(ManagementAction(policy_id=policy.id, type=ActionType.managed, channel="dashboard", note="Marcada como gestionada", performed_by="María"))
    normalize_policy(policy)
    session.add(policy)
    session.commit()
    return {"ok": True}

@app.post("/api/policies/{policy_id}/actions")
def add_action(policy_id: int, payload: ActionCreate, session: Session = Depends(get_session)):
    policy = session.get(Policy, policy_id)
    if not policy:
        raise HTTPException(404, "Policy not found")
    action = ManagementAction(policy_id=policy_id, type=payload.type, channel=payload.channel[:60], note=payload.note[:500], performed_by=payload.performedBy[:80])
    policy.last_contact_at = datetime.utcnow()
    if payload.type == ActionType.managed:
        policy.is_managed = True
        policy.managed_at = datetime.utcnow()
    session.add(action)
    session.add(policy)
    session.commit()
    return {"ok": True}

@app.post("/api/policies/{policy_id}/renew")
def renew_policy(policy_id: int, payload: RenewalCreate, session: Session = Depends(get_session)):
    policy = session.get(Policy, policy_id)
    if not policy:
        raise HTTPException(404, "Policy not found")
    days_after = (payload.renewalDate - policy.end_date).days
    if days_after > 30:
        policy.status = PolicyStatus.expired_lost
        session.add(ManagementAction(policy_id=policy_id, type=ActionType.note, channel="system", note="Fuera de ventana de continuidad; compite como nueva contratación.", performed_by="Sistema"))
        session.add(policy)
        session.commit()
        raise HTTPException(status_code=400, detail="Renovación fuera de ventana de 30 días")
    policy.start_date = payload.renewalDate
    policy.end_date = payload.newEndDate
    policy.renewed_at = datetime.utcnow()
    policy.is_managed = True
    policy.managed_at = datetime.utcnow()
    policy.status = PolicyStatus.renewed
    normalize_policy(policy)
    session.add(ManagementAction(policy_id=policy_id, type=ActionType.renewed, channel="dashboard", note=payload.note[:500], performed_by="María"))
    session.add(policy)
    session.commit()
    return {"ok": True}
