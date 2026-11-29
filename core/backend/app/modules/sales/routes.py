import uuid
from datetime import UTC, datetime
from typing import Any
from fastapi import APIRouter, BackgroundTasks, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlmodel import Session, select

from app.api.deps import CurrentUser
from app.core.config import settings
from app.core.db import engine
from app.models import User
from app.modules.bot.routes import send_bale_message
from app.modules.sales.models import SalesCustomer, SalesDeal

router = APIRouter(prefix="/sales", tags=["Sales & CRM"])


class CustomerCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=255)
    company: str = ""
    phone: str = ""
    email: str = ""
    city: str = ""
    customer_type: str = Field(default="B2B")
    status: str = Field(default="lead")
    assigned_to_id: str = ""
    assigned_to_name: str = ""
    location: str = Field(default="central_office")
    notes: str = ""


class CustomerUpdateRequest(BaseModel):
    name: str | None = None
    company: str | None = None
    phone: str | None = None
    email: str | None = None
    city: str | None = None
    customer_type: str | None = None
    status: str | None = None
    assigned_to_id: str | None = None
    assigned_to_name: str | None = None
    location: str | None = None
    notes: str | None = None


class DealCreateRequest(BaseModel):
    title: str = Field(min_length=2, max_length=255)
    customer_id: str = ""
    customer_name: str = ""
    amount: float = Field(default=0.0, ge=0)
    stage: str = Field(default="new_lead")
    probability: int = Field(default=20, ge=0, le=100)
    expected_close_date: str = Field(default="۱۴۰۵/۰۴/۰۱")
    owner_id: str = ""
    owner_name: str = ""
    location: str = Field(default="central_office")
    notes: str = ""


class DealUpdateRequest(BaseModel):
    title: str | None = None
    customer_id: str | None = None
    customer_name: str | None = None
    amount: float | None = Field(default=None, ge=0)
    stage: str | None = None
    probability: int | None = Field(default=None, ge=0, le=100)
    expected_close_date: str | None = None
    owner_id: str | None = None
    owner_name: str | None = None
    location: str | None = None
    notes: str | None = None


def _can_access_sales(user: User) -> bool:
    if user.is_superuser:
        return True
    if user.role in ("admin", "ceo", "managing_director", "office_manager", "manager", "sales_manager", "sales_expert"):
        return True
    try:
        import json
        perms = json.loads(user.permissions) if isinstance(user.permissions, str) else (user.permissions or [])
        return "sales:view" in perms or "sales:manage" in perms
    except Exception:
        return False


def _ensure_sales_access(user: User) -> None:
    if not _can_access_sales(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="شما دسترسی لازم برای مشاهده یا مدیریت بخش فروش و مشتریان را ندارید.",
        )


async def _notify_deal_owner(owner_id: str | None, owner_name: str | None, title: str, customer_name: str, amount: float):
    bale_token = getattr(settings, "BALE_BOT_TOKEN", None)
    if not bale_token or not owner_id:
        return
    try:
        with Session(engine) as session:
            owner = None
            try:
                owner = session.get(User, uuid.UUID(str(owner_id)))
            except Exception:
                if owner_name:
                    owner = session.exec(select(User).where(User.full_name == owner_name)).first()
            if owner and owner.bale_chat_id:
                msg = (
                    f"💼 *فرصت فروش جدید به شما محول شد:*\n\n"
                    f"• عنوان: *{title}*\n"
                    f"• مشتری: *{customer_name or 'نامشخص'}*\n"
                    f"• ارزش برآوردی: `{amount:,.0f}` ریال"
                )
                await send_bale_message(bale_token, owner.bale_chat_id, msg)
    except Exception:
        pass


@router.get("/customers")
async def list_customers(
    current_user: CurrentUser,
    search: str | None = Query(None),
    status_filter: str | None = Query(None, alias="status"),
) -> list[dict[str, Any]]:
    _ensure_sales_access(current_user)
    with Session(engine) as session:
        records = session.exec(select(SalesCustomer)).all()
        items = [r.to_dict() for r in records]
        if status_filter and status_filter != "all":
            items = [i for i in items if i.get("status") == status_filter]
        if search:
            s = search.lower()
            items = [
                i for i in items
                if s in i.get("name", "").lower()
                or s in i.get("company", "").lower()
                or s in i.get("phone", "").lower()
                or s in i.get("city", "").lower()
            ]
        items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
        return items


@router.post("/customers", status_code=status.HTTP_201_CREATED)
async def create_customer(req: CustomerCreateRequest, current_user: CurrentUser) -> dict[str, Any]:
    _ensure_sales_access(current_user)
    now = datetime.now(UTC).isoformat()
    cust = SalesCustomer(
        id=f"cust-{uuid.uuid4().hex[:8]}",
        name=req.name.strip(),
        company=req.company.strip(),
        phone=req.phone.strip(),
        email=req.email.strip(),
        city=req.city.strip(),
        customer_type=req.customer_type,
        status=req.status,
        assigned_to_id=req.assigned_to_id or str(current_user.id),
        assigned_to_name=req.assigned_to_name or current_user.full_name or current_user.email,
        location=req.location,
        notes=req.notes.strip(),
        created_at=now,
        updated_at=now,
    )
    with Session(engine) as session:
        session.add(cust)
        session.commit()
        session.refresh(cust)
        return cust.to_dict()


@router.patch("/customers/{customer_id}")
async def update_customer(customer_id: str, req: CustomerUpdateRequest, current_user: CurrentUser) -> dict[str, Any]:
    _ensure_sales_access(current_user)
    with Session(engine) as session:
        cust = session.get(SalesCustomer, customer_id)
        if not cust:
            raise HTTPException(status_code=404, detail="مشتری مورد نظر یافت نشد.")
        updates = {k: v for k, v in req.model_dump().items() if v is not None}
        for k, v in updates.items():
            setattr(cust, k, v)
        cust.updated_at = datetime.now(UTC).isoformat()
        session.add(cust)
        session.commit()
        session.refresh(cust)
        return cust.to_dict()


@router.delete("/customers/{customer_id}")
async def delete_customer(customer_id: str, current_user: CurrentUser) -> dict[str, Any]:
    _ensure_sales_access(current_user)
    with Session(engine) as session:
        cust = session.get(SalesCustomer, customer_id)
        if not cust:
            raise HTTPException(status_code=404, detail="مشتری مورد نظر یافت نشد.")
        session.delete(cust)
        session.commit()
        return {"status": "deleted", "id": customer_id}


@router.get("/deals")
async def list_deals(
    current_user: CurrentUser,
    stage: str | None = Query(None),
) -> list[dict[str, Any]]:
    _ensure_sales_access(current_user)
    with Session(engine) as session:
        records = session.exec(select(SalesDeal)).all()
        items = [r.to_dict() for r in records]
        if stage and stage != "all":
            items = [i for i in items if i.get("stage") == stage]
        items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
        return items


@router.post("/deals", status_code=status.HTTP_201_CREATED)
async def create_deal(
    req: DealCreateRequest,
    current_user: CurrentUser,
    background_tasks: BackgroundTasks,
) -> dict[str, Any]:
    _ensure_sales_access(current_user)
    now = datetime.now(UTC).isoformat()
    owner_id = req.owner_id or str(current_user.id)
    owner_name = req.owner_name or current_user.full_name or current_user.email
    cust_name = req.customer_name.strip()

    with Session(engine) as session:
        if req.customer_id and not cust_name:
            c = session.get(SalesCustomer, req.customer_id)
            if c:
                cust_name = c.company or c.name

        deal = SalesDeal(
            id=f"deal-{uuid.uuid4().hex[:8]}",
            title=req.title.strip(),
            customer_id=req.customer_id,
            customer_name=cust_name,
            amount=req.amount,
            stage=req.stage,
            probability=req.probability,
            expected_close_date=req.expected_close_date,
            owner_id=owner_id,
            owner_name=owner_name,
            location=req.location,
            notes=req.notes.strip(),
            created_at=now,
            updated_at=now,
        )
        session.add(deal)
        session.commit()
        session.refresh(deal)
        data = deal.to_dict()

    background_tasks.add_task(_notify_deal_owner, owner_id, owner_name, deal.title, cust_name, deal.amount)
    return data


@router.patch("/deals/{deal_id}")
async def update_deal(deal_id: str, req: DealUpdateRequest, current_user: CurrentUser) -> dict[str, Any]:
    _ensure_sales_access(current_user)
    with Session(engine) as session:
        deal = session.get(SalesDeal, deal_id)
        if not deal:
            raise HTTPException(status_code=404, detail="معامله مورد نظر یافت نشد.")
        prev_stage = deal.stage
        updates = {k: v for k, v in req.model_dump().items() if v is not None}
        for k, v in updates.items():
            setattr(deal, k, v)
        deal.updated_at = datetime.now(UTC).isoformat()
        session.add(deal)

        # If deal transitions to won, reflect order value on customer
        if prev_stage != "won" and deal.stage == "won" and deal.customer_id:
            cust = session.get(SalesCustomer, deal.customer_id)
            if cust:
                cust.total_orders_value = (cust.total_orders_value or 0.0) + (deal.amount or 0.0)
                if cust.status == "lead":
                    cust.status = "active"
                cust.updated_at = datetime.now(UTC).isoformat()
                session.add(cust)

        session.commit()
        session.refresh(deal)
        return deal.to_dict()


@router.delete("/deals/{deal_id}")
async def delete_deal(deal_id: str, current_user: CurrentUser) -> dict[str, Any]:
    _ensure_sales_access(current_user)
    with Session(engine) as session:
        deal = session.get(SalesDeal, deal_id)
        if not deal:
            raise HTTPException(status_code=404, detail="معامله مورد نظر یافت نشد.")
        session.delete(deal)
        session.commit()
        return {"status": "deleted", "id": deal_id}


@router.get("/stats/kpi")
async def get_sales_kpis(current_user: CurrentUser) -> dict[str, Any]:
    _ensure_sales_access(current_user)
    with Session(engine) as session:
        customers = session.exec(select(SalesCustomer)).all()
        deals = session.exec(select(SalesDeal)).all()

    total_customers = len(customers)
    active_leads = sum(1 for c in customers if c.status == "lead")
    vip_customers = sum(1 for c in customers if c.status == "vip")
    open_deals = [d for d in deals if d.stage not in ("won", "lost")]
    won_deals = [d for d in deals if d.stage == "won"]
    open_pipeline_value = sum(d.amount for d in open_deals)
    won_value = sum(d.amount for d in won_deals)
    conversion_rate = round((len(won_deals) / len(deals)) * 100, 1) if deals else 0.0

    return {
        "total_customers": total_customers,
        "active_leads": active_leads,
        "vip_customers": vip_customers,
        "open_deals_count": len(open_deals),
        "open_pipeline_value": open_pipeline_value,
        "won_deals_count": len(won_deals),
        "won_value": won_value,
        "conversion_rate": conversion_rate,
    }
