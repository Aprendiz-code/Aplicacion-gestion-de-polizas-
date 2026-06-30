from __future__ import annotations
from datetime import date, datetime, timedelta, time
from sqlmodel import Session, select
from .models import Client, Policy, ManagementAction, PolicyPriority, ActionType
from .services import normalize_policy

clients_seed = [
    ("Laura Martínez", "laura.martinez@mail.com", "+57 3001112201", "Cali", "PYME"),
    ("Carlos Gómez", "carlos.gomez@mail.com", "+57 3001112202", "Cali", "Independiente"),
    ("Andrea Rojas", "andrea.rojas@mail.com", "+57 3001112203", "Palmira", "PYME"),
    ("Julián Torres", "julian.torres@mail.com", "+57 3001112204", "Jamundí", "Corporativo"),
    ("Natalia Vélez", "natalia.velez@mail.com", "+57 3001112205", "Cali", "Familiar"),
    ("Felipe Ramírez", "felipe.ramirez@mail.com", "+57 3001112206", "Cali", "PYME"),
    ("Diana Castaño", "diana.castano@mail.com", "+57 3001112207", "Yumbo", "PYME"),
    ("Camilo Herrera", "camilo.herrera@mail.com", "+57 3001112208", "Cali", "Independiente"),
    ("Paola Molina", "paola.molina@mail.com", "+57 3001112209", "Cali", "Familiar"),
    ("Sebastián Cruz", "sebastian.cruz@mail.com", "+57 3001112210", "Palmira", "PYME"),
    ("Mónica Patiño", "monica.patino@mail.com", "+57 3001112211", "Cali", "Corporativo"),
    ("Ricardo Salazar", "ricardo.salazar@mail.com", "+57 3001112212", "Cali", "Independiente"),
    ("Valentina Luna", "valentina.luna@mail.com", "+57 3001112213", "Cali", "Familiar"),
    ("Óscar Benítez", "oscar.benitez@mail.com", "+57 3001112214", "Jamundí", "PYME"),
    ("Sofía Mejía", "sofia.mejia@mail.com", "+57 3001112220", "Cali", "PYME"),
    ("Mateo Quintero", "mateo.quintero@mail.com", "+57 3001112216", "Cali", "Independiente"),
    ("Carolina Espinosa", "carolina.espinosa@mail.com", "+57 3001112217", "Palmira", "Corporativo"),
    ("Diego Navarro", "diego.navarro@mail.com", "+57 3001112218", "Cali", "PYME"),
    ("Ana María Rincón", "ana.rincon@mail.com", "+57 3001112219", "Yumbo", "Familiar"),
    ("Tomás Lozano", "tomas.lozano@mail.com", "+57 3001112220", "Cali", "Independiente"),
]

insurers = ["Sura", "Allianz", "Bolívar", "Mapfre", "Axa Colpatria"]
vehicles = [
    "Mazda 3 2021", "Renault Duster 2020", "Kia Picanto 2022", "Toyota Corolla 2019", "Chevrolet Tracker 2023",
    "Nissan Versa 2021", "Hyundai Tucson 2020", "Suzuki Swift 2022", "Ford Escape 2018", "Volkswagen T-Cross 2024"
]

def seed_if_needed(session: Session, today: date | None = None):
    today = today or date.today()
    if session.exec(select(Client)).first():
        return
    clients = []
    for c in clients_seed:
        client = Client(full_name=c[0], email=c[1], phone=c[2], city=c[3], segment=c[4])
        session.add(client)
        clients.append(client)
    session.commit()
    for c in clients:
        session.refresh(c)
    policy_idx = 1
    for idx, client in enumerate(clients):
        total = 1 if idx % 3 else 2
        for j in range(total):
            offset = ((idx * 7 + j * 11) % 70) - 35
            end_date = today + timedelta(days=offset)
            start_date = end_date - timedelta(days=365)
            policy = Policy(
                client_id=client.id,
                policy_number=f"AUTO-{2026000 + policy_idx}",
                insurer=insurers[(idx + j) % len(insurers)],
                vehicle=vehicles[(idx + j) % len(vehicles)],
                premium=1450000 + (idx * 85000) + (j * 120000),
                start_date=start_date,
                end_date=end_date,
                priority=[PolicyPriority.low, PolicyPriority.medium, PolicyPriority.high, PolicyPriority.critical][(idx + j) % 4],
                notes="Cliente con historial de contacto activo." if idx % 2 == 0 else "Pendiente validar oferta competitiva.",
            )
            normalize_policy(policy, today)
            if idx % 5 == 0:
                policy.is_managed = True
                policy.managed_at = datetime.combine(today - timedelta(days=idx % 10), time(9 + (idx % 6), 15))
                policy.last_contact_at = policy.managed_at
            session.add(policy)
            session.commit()
            session.refresh(policy)
            base_action = ManagementAction(
                policy_id=policy.id,
                type=ActionType.note,
                channel="crm",
                note="Seed inicial con contexto comercial y última observación.",
                performed_by="María",
                created_at=datetime.combine(today - timedelta(days=(idx % 12)), time(10, 30))
            )
            session.add(base_action)
            if policy.is_managed:
                session.add(ManagementAction(
                    policy_id=policy.id,
                    type=ActionType.contact,
                    channel="whatsapp",
                    note="Cliente contactado para revisar renovación.",
                    performed_by="María",
                    created_at=policy.managed_at,
                ))
            if idx % 4 == 0:
                session.add(ManagementAction(
                    policy_id=policy.id,
                    type=ActionType.task,
                    channel="phone",
                    note="Llamar para confirmar documentos y placa.",
                    performed_by="María",
                    created_at=datetime.combine(today - timedelta(days=1), time(16, (idx * 3) % 59)),
                ))
            session.commit()
            policy_idx += 1
