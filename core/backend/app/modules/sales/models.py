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
