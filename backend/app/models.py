from __future__ import annotations
from datetime import date, datetime
from enum import Enum
from typing import Optional
from sqlmodel import SQLModel, Field

class PolicyPriority(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"

class PolicyStatus(str, Enum):
    upcoming = "upcoming"
    renewal_window = "renewal_window"
    expired_lost = "expired_lost"
    renewed = "renewed"

class ActionType(str, Enum):
    contact = "contact"
    note = "note"
    managed = "managed"
    renewed = "renewed"
    task = "task"

class Client(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    full_name: str
    email: str
    phone: str
    city: str = "Cali"
    segment: str = "PYME"
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Policy(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    client_id: int = Field(foreign_key="client.id")
    policy_number: str = Field(index=True, unique=True)
    insurer: str = Field(index=True)
    product_type: str = "Auto"
    vehicle: str
    premium: float
    start_date: date
    end_date: date
    status: PolicyStatus = Field(default=PolicyStatus.upcoming)
    priority: PolicyPriority = Field(default=PolicyPriority.medium)
    is_managed: bool = False
    managed_at: Optional[datetime] = None
    last_contact_at: Optional[datetime] = None
    notes: str = ""
    renewal_eligible_until: Optional[date] = None
    renewed_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class ManagementAction(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    policy_id: int = Field(foreign_key="policy.id", index=True)
    type: ActionType
    channel: str = "system"
    note: str
    performed_by: str = "María"
    created_at: datetime = Field(default_factory=datetime.utcnow)

class PolicyUpdate(SQLModel):
    status: Optional[PolicyStatus] = None
    priority: Optional[PolicyPriority] = None
    isManaged: Optional[bool] = None
    notes: Optional[str] = None

class ActionCreate(SQLModel):
    type: ActionType
    channel: str
    note: str
    performedBy: str = "María"

class RenewalCreate(SQLModel):
    renewalDate: date
    newEndDate: date
    note: str = "Renovación registrada"
