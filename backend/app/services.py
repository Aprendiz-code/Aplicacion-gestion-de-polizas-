from __future__ import annotations
from datetime import date, datetime, timedelta
from collections import Counter, defaultdict
from sqlmodel import Session, select
from .models import Client, Policy, ManagementAction, PolicyStatus, ActionType


def get_today() -> date:
    return date.today()


def normalize_policy(policy: Policy, today: date | None = None) -> Policy:
    today = today or get_today()
    policy.renewal_eligible_until = policy.end_date + timedelta(days=30)
    if policy.renewed_at:
        policy.status = PolicyStatus.renewed
    elif policy.end_date < today and (today - policy.end_date).days <= 30:
        policy.status = PolicyStatus.renewal_window
    elif policy.end_date < today and (today - policy.end_date).days > 30:
        policy.status = PolicyStatus.expired_lost
    else:
        policy.status = PolicyStatus.upcoming
    policy.updated_at = datetime.utcnow()
    return policy


def policy_to_dict(policy: Policy, client: Client, actions: list[ManagementAction], today: date | None = None):
    today = today or get_today()
    normalize_policy(policy, today)
    days_to_due = (policy.end_date - today).days
    return {
        "id": policy.id,
        "clientId": client.id,
        "clientName": client.full_name,
        "email": client.email,
        "phone": client.phone,
        "city": client.city,
        "policyNumber": policy.policy_number,
        "insurer": policy.insurer,
        "productType": policy.product_type,
        "vehicle": policy.vehicle,
        "premium": policy.premium,
        "startDate": str(policy.start_date),
        "endDate": str(policy.end_date),
        "status": policy.status.value,
        "priority": policy.priority.value,
        "isManaged": policy.is_managed,
        "managedAt": policy.managed_at.isoformat() if policy.managed_at else None,
        "lastContactAt": policy.last_contact_at.isoformat() if policy.last_contact_at else None,
        "notes": policy.notes,
        "renewalEligibleUntil": str(policy.renewal_eligible_until),
        "daysToDue": days_to_due,
        "windowDaysLeft": (policy.renewal_eligible_until - today).days if policy.renewal_eligible_until else None,
        "actions": [
            {
                "id": a.id,
                "type": a.type.value,
                "channel": a.channel,
                "note": a.note,
                "performedBy": a.performed_by,
                "createdAt": a.created_at.isoformat(),
            }
            for a in sorted(actions, key=lambda x: x.created_at, reverse=True)
        ],
    }


def get_dashboard(session: Session, today: date | None = None):
    today = today or get_today()
    clients = {c.id: c for c in session.exec(select(Client)).all()}
    policies = session.exec(select(Policy)).all()
    actions = session.exec(select(ManagementAction)).all()
    actions_by_policy = defaultdict(list)
    for action in actions:
        actions_by_policy[action.policy_id].append(action)
    hydrated = [policy_to_dict(p, clients[p.client_id], actions_by_policy[p.id], today) for p in policies]
    state_counts = Counter(p["status"] for p in hydrated)
    insurer_counts = Counter(p["insurer"] for p in hydrated)
    trend = Counter(a.created_at.strftime("%Y-%m-%d") for a in actions if (today - a.created_at.date()).days <= 6)
    timeline = sorted([
        {
            "policyId": a.policy_id,
            "type": a.type.value,
            "note": a.note,
            "channel": a.channel,
            "performedBy": a.performed_by,
            "createdAt": a.created_at.isoformat(),
        } for a in actions
    ], key=lambda x: x["createdAt"], reverse=True)[:12]
    tasks_today = [p for p in hydrated if p["status"] in {"upcoming", "renewal_window"} and not p["isManaged"]][:8]
    kpis = {
        "upcoming": state_counts.get("upcoming", 0),
        "renewalWindow": state_counts.get("renewal_window", 0),
        "expiredLost": state_counts.get("expired_lost", 0),
        "managedToday": sum(1 for p in hydrated if p["managedAt"] and p["managedAt"].startswith(str(today))),
        "clientsToManage": len({p["clientId"] for p in tasks_today}),
        "totalPolicies": len(hydrated),
    }
    spark = []
    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        spark.append({"date": d.isoformat(), "count": trend.get(d.isoformat(), 0)})
    return {
        "today": today.isoformat(),
        "kpis": kpis,
        "charts": {
            "statusDonut": [{"name": k, "value": v} for k, v in state_counts.items()],
            "insurerBar": [{"name": k, "value": v} for k, v in insurer_counts.items()],
            "activityLine": spark,
            "managedSparkline": spark,
        },
        "policies": hydrated,
        "recentActivity": timeline,
        "tasksToday": tasks_today,
    }
