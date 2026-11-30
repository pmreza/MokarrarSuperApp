from datetime import UTC, datetime
from typing import Any
from sqlmodel import Field, SQLModel


class SalesCustomer(SQLModel, table=True):
    __tablename__ = "sales_customers"

    id: str = Field(primary_key=True)
    name: str = Field(max_length=255)
    company: str = Field(default="", max_length=255)
    phone: str = Field(default="", max_length=50)
    email: str = Field(default="", max_length=255)
    city: str = Field(default="", max_length=100)
    customer_type: str = Field(default="B2B", max_length=50)  # B2B, B2C, distributor
    status: str = Field(default="lead", max_length=50)  # lead, active, vip, inactive
    assigned_to_id: str = Field(default="", max_length=100)
    assigned_to_name: str = Field(default="تخصیص‌نیافته", max_length=255)
    location: str = Field(default="central_office", max_length=100)
    notes: str = Field(default="")
    total_orders_value: float = Field(default=0.0)
    last_purchase_date: str | None = Field(default=None, max_length=50)
    reorder_cycle_days: int | None = Field(default=None)
    next_reorder_date: str | None = Field(default=None, max_length=50)
    reorder_reminder_sent: bool = Field(default=False)
    created_by_id: str = Field(default="", max_length=100)
    created_by_name: str = Field(default="", max_length=255)
    created_at: str = Field(default="")
    updated_at: str = Field(default="")

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "company": self.company,
            "phone": self.phone,
            "email": self.email,
            "city": self.city,
            "customer_type": self.customer_type,
            "status": self.status,
            "assigned_to_id": self.assigned_to_id,
            "assigned_to_name": self.assigned_to_name,
            "location": self.location,
            "notes": self.notes,
            "total_orders_value": self.total_orders_value,
            "last_purchase_date": self.last_purchase_date,
            "reorder_cycle_days": self.reorder_cycle_days,
            "next_reorder_date": self.next_reorder_date,
            "reorder_reminder_sent": bool(getattr(self, "reorder_reminder_sent", False)),
            "created_by_id": getattr(self, "created_by_id", "") or "",
            "created_by_name": getattr(self, "created_by_name", "") or "",
            "created_at": self.created_at or datetime.now(UTC).isoformat(),
            "updated_at": self.updated_at or self.created_at or datetime.now(UTC).isoformat(),
        }


class SalesDeal(SQLModel, table=True):
    __tablename__ = "sales_deals"

    id: str = Field(primary_key=True)
    title: str = Field(max_length=255)
    customer_id: str = Field(default="", max_length=100)
    customer_name: str = Field(default="", max_length=255)
    amount: float = Field(default=0.0)
    stage: str = Field(default="new_lead", max_length=50)  # new_lead, contacted, proposal, negotiation, won, lost
    probability: int = Field(default=20)
    expected_close_date: str = Field(default="۱۴۰۵/۰۴/۰۱", max_length=50)
    owner_id: str = Field(default="", max_length=100)
    owner_name: str = Field(default="", max_length=255)
    location: str = Field(default="central_office", max_length=100)
    notes: str = Field(default="")
    created_at: str = Field(default="")
    updated_at: str = Field(default="")

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "title": self.title,
            "customer_id": self.customer_id,
            "customer_name": self.customer_name,
            "amount": self.amount,
            "stage": self.stage,
            "probability": self.probability,
            "expected_close_date": self.expected_close_date,
            "owner_id": self.owner_id,
            "owner_name": self.owner_name,
            "location": self.location,
            "notes": self.notes,
            "created_at": self.created_at or datetime.now(UTC).isoformat(),
            "updated_at": self.updated_at or self.created_at or datetime.now(UTC).isoformat(),
        }


class SalesContact(SQLModel, table=True):
    __tablename__ = "sales_contacts"

    id: str = Field(primary_key=True)
    customer_id: str = Field(index=True, max_length=100)
    full_name: str = Field(max_length=255)
    job_title: str = Field(default="", max_length=150)
    phone: str = Field(default="", max_length=50)
    email: str = Field(default="", max_length=255)
    is_primary: bool = Field(default=False)
    created_at: str = Field(default="")

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "customer_id": self.customer_id,
            "full_name": self.full_name,
            "job_title": self.job_title,
            "phone": self.phone,
            "email": self.email,
            "is_primary": self.is_primary,
            "created_at": self.created_at or datetime.now(UTC).isoformat(),
        }


class SalesActivity(SQLModel, table=True):
    __tablename__ = "sales_activities"

    id: str = Field(primary_key=True)
    customer_id: str = Field(index=True, max_length=100)
    activity_type: str = Field(default="call", max_length=50)  # call, meeting, note, followup, quote
    summary: str = Field(default="")
    next_followup_date: str = Field(default="", max_length=50)
    created_by_name: str = Field(default="", max_length=255)
    created_at: str = Field(default="")

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "customer_id": self.customer_id,
            "activity_type": self.activity_type,
            "summary": self.summary,
            "next_followup_date": self.next_followup_date,
            "created_by_name": self.created_by_name,
            "created_at": self.created_at or datetime.now(UTC).isoformat(),
        }


class SalesContract(SQLModel, table=True):
    __tablename__ = "sales_contracts"

    id: str = Field(primary_key=True)
    contract_number: str = Field(index=True, max_length=100)
    title: str = Field(max_length=255)
    customer_id: str = Field(index=True, max_length=100)
    customer_name: str = Field(default="", max_length=255)
    deal_id: str = Field(default="", max_length=100)
    amount: float = Field(default=0.0)
    status: str = Field(default="draft", max_length=50)  # draft, sent, signed, active, expired, cancelled
    start_date: str = Field(default="۱۴۰۵/۰۴/۰۱", max_length=50)
    end_date: str = Field(default="۱۴۰۶/۰۴/۰۱", max_length=50)
    owner_id: str = Field(default="", max_length=100)
    owner_name: str = Field(default="", max_length=255)
    notes: str = Field(default="")
    created_at: str = Field(default="")
    updated_at: str = Field(default="")

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "contract_number": self.contract_number,
            "title": self.title,
            "customer_id": self.customer_id,
            "customer_name": self.customer_name,
            "deal_id": self.deal_id,
            "amount": self.amount,
            "status": self.status,
            "start_date": self.start_date,
            "end_date": self.end_date,
            "owner_id": self.owner_id,
            "owner_name": self.owner_name,
            "notes": self.notes,
            "created_at": self.created_at or datetime.now(UTC).isoformat(),
            "updated_at": self.updated_at or self.created_at or datetime.now(UTC).isoformat(),
        }
