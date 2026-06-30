from datetime import date, timedelta
from fastapi.testclient import TestClient
from sqlmodel import Session, SQLModel, create_engine, delete
from sqlalchemy.pool import StaticPool
from backend.app.main import app
from backend.app.db import get_session
from backend.app.models import Client, Policy, PolicyPriority, ManagementAction
from backend.app.services import normalize_policy

engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
SQLModel.metadata.create_all(engine)

def override_get_session():
    with Session(engine) as session:
        yield session

app.dependency_overrides[get_session] = override_get_session
client = TestClient(app)

def seed_policy(end_date: date, today: date = date.today()):
    with Session(engine) as session:
        session.exec(delete(ManagementAction))
        session.exec(delete(Policy))
        session.exec(delete(Client))
        session.commit()
        c = Client(full_name="Test User", email="test@mail.com", phone="300", city="Cali", segment="PYME")
        session.add(c)
        session.commit()
        session.refresh(c)
        p = Policy(
            client_id=c.id,
            policy_number=f"TEST-{end_date}",
            insurer="Sura",
            vehicle="Mazda 3",
            premium=1000,
            start_date=end_date - timedelta(days=365),
            end_date=end_date,
            priority=PolicyPriority.high,
        )
        normalize_policy(p, today)
        session.add(p)
        session.commit()
        session.refresh(p)
        return p.id

def test_policy_within_30_day_window_can_renew():
    end_date = date.today() - timedelta(days=20)
    policy_id = seed_policy(end_date)
    r = client.post(
        f"/api/policies/{policy_id}/renew",
        json={
            "renewalDate": date.today().isoformat(),
            "newEndDate": (date.today() + timedelta(days=365)).isoformat(),
            "note": "ok",
        },
    )
    assert r.status_code == 200
    assert r.json()["ok"] is True

def test_policy_after_30_days_cannot_keep_continuity():
    end_date = date.today() - timedelta(days=40)
    policy_id = seed_policy(end_date)
    r = client.post(
        f"/api/policies/{policy_id}/renew",
        json={
            "renewalDate": date.today().isoformat(),
            "newEndDate": (date.today() + timedelta(days=365)).isoformat(),
            "note": "late",
        },
    )
    assert r.status_code == 400
    assert "30 días" in r.text or "30 días" in r.json().get("detail", "")

def test_dashboard_classifies_window_correctly():
    end_date = date.today() - timedelta(days=24)
    policy_id = seed_policy(end_date)
    r = client.get(f"/api/policies/{policy_id}")
    assert r.status_code == 200
    assert r.json()["status"] == "renewal_window"

def test_mark_policy_managed_adds_action():
    end_date = date.today() + timedelta(days=10)
    policy_id = seed_policy(end_date)
    r = client.patch(f"/api/policies/{policy_id}", json={"isManaged": True})
    assert r.status_code == 200
    assert r.json()["ok"] is True
    details = client.get(f"/api/policies/{policy_id}").json()
    assert details["isManaged"] is True
    assert any(action["type"] == "managed" for action in details["actions"])
