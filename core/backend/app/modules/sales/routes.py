import uuid
from datetime import UTC, datetime, timedelta
from typing import Any
import jdatetime
from fastapi import APIRouter, BackgroundTasks, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlmodel import Session, select

from app.api.deps import CurrentUser
from app.core.config import settings
from app.core.db import engine
from app.models import User
from app.modules.bot.routes import send_bale_message
from app.modules.sales.models import (
    SalesActivity,
    SalesContact,
    SalesContract,
    SalesCustomer,
    SalesDeal,
)
from app.modules.tasks.models import TaskRecord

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
    last_purchase_date: str | None = None
    reorder_cycle_days: int | None = Field(default=None, ge=1, le=3650)
    next_reorder_date: str | None = None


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
    last_purchase_date: str | None = None
    reorder_cycle_days: int | None = Field(default=None, ge=1, le=3650)
    next_reorder_date: str | None = None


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


class ContactCreateRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=255)
    job_title: str = ""
    phone: str = ""
    email: str = ""
    is_primary: bool = False


class ActivityCreateRequest(BaseModel):
    activity_type: str = Field(default="call")
    summary: str = Field(min_length=2)
    next_followup_date: str = ""


class ContractCreateRequest(BaseModel):
    contract_number: str = ""
    title: str = Field(min_length=2, max_length=255)
    customer_id: str = ""
    customer_name: str = ""
    deal_id: str = ""
    amount: float = Field(default=0.0, ge=0)
    status: str = Field(default="draft")
    start_date: str = Field(default="۱۴۰۵/۰۴/۰۱")
    end_date: str = Field(default="۱۴۰۶/۰۴/۰۱")
    owner_id: str = ""
    owner_name: str = ""
    notes: str = ""


class ContractUpdateRequest(BaseModel):
    title: str | None = None
    status: str | None = None
    amount: float | None = Field(default=None, ge=0)
    start_date: str | None = None
    end_date: str | None = None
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


def _normalize_digits(s: str) -> str:
    return (s or "").translate(str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789"))


def _compute_next_reorder_date(last_purchase_date: str | None, cycle_days: int | None) -> str | None:
    if not last_purchase_date or not cycle_days or cycle_days <= 0:
        return None
    try:
        clean = _normalize_digits(last_purchase_date).strip().replace("-", "/")
        parts = [int(p) for p in clean.split("/") if p.isdigit()]
        if len(parts) == 3:
            jd = jdatetime.date(parts[0], parts[1], parts[2]) + timedelta(days=int(cycle_days))
            return f"{jd.year:04d}/{jd.month:02d}/{jd.day:02d}"
    except Exception:
        pass
    return None


async def _notify_reorder_alarm(
    customer_name: str,
    company: str,
    last_date: str | None,
    cycle_days: int | None,
    next_date: str | None,
    creator_id: str | None,
    assigned_to_id: str | None,
    is_due_now: bool = False,
):
    """Send reorder schedule/due alarm via Bale to BOTH the creator/assigned user AND managers."""
    bale_token = getattr(settings, "BALE_BOT_TOKEN", None)
    if not bale_token or not next_date:
        return

    header = "🔔 *آلارم نیاز به خرید مجدد مشتری فرا رسید!*" if is_due_now else "🗓 *زمان‌بندی خرید مجدد مشتری ثبت شد*"
    msg = (
        f"{header}\n\n"
        f"• مشتری: *{company or customer_name}*\n"
        f"• تاریخ آخرین خرید: `{last_date or '—'}`\n"
        f"• دوره مصرف: `{cycle_days or '—'} روز`\n"
        f"• تاریخ خرید مجدد: `{next_date}`\n\n"
        f"لطفاً جهت پیگیری و ثبت سفارش جدید با مشتری تماس بگیرید."
    )

    notified_chats: set[str] = set()
    try:
        with Session(engine) as session:
            # 1. Notify creator & assigned sales rep
            for uid in {creator_id, assigned_to_id}:
                if not uid:
                    continue
                try:
                    u = session.get(User, uuid.UUID(str(uid)))
                    if u and u.is_active and u.bale_chat_id and u.bale_chat_id not in notified_chats:
                        notified_chats.add(u.bale_chat_id)
                        await send_bale_message(bale_token, u.bale_chat_id, msg)
                except Exception:
                    pass

            # 2. Notify Managers / Admins
            managers = session.exec(
                select(User).where(
                    (User.is_active == True) & (
                        (User.is_superuser == True) |
                        (User.role.in_(["admin", "ceo", "managing_director", "office_manager", "sales_manager", "manager"]))
                    )
                )
            ).all()
            for mgr in managers:
                if mgr.bale_chat_id and mgr.bale_chat_id not in notified_chats:
                    notified_chats.add(mgr.bale_chat_id)
                    await send_bale_message(bale_token, mgr.bale_chat_id, msg)
    except Exception:
        pass


@router.post("/customers", status_code=status.HTTP_201_CREATED)
async def create_customer(
    req: CustomerCreateRequest,
    current_user: CurrentUser,
    background_tasks: BackgroundTasks,
) -> dict[str, Any]:
    _ensure_sales_access(current_user)
    now = datetime.now(UTC).isoformat()
    next_reorder = req.next_reorder_date or _compute_next_reorder_date(
        req.last_purchase_date, req.reorder_cycle_days
    )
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
        last_purchase_date=req.last_purchase_date,
        reorder_cycle_days=req.reorder_cycle_days,
        next_reorder_date=next_reorder,
        reorder_reminder_sent=False,
        created_by_id=str(current_user.id),
        created_by_name=current_user.full_name or current_user.email,
        created_at=now,
        updated_at=now,
    )
    with Session(engine) as session:
        session.add(cust)
        session.commit()
        session.refresh(cust)
        data = cust.to_dict()

    if next_reorder:
        background_tasks.add_task(
            _notify_reorder_alarm,
            cust.name,
            cust.company,
            cust.last_purchase_date,
            cust.reorder_cycle_days,
            next_reorder,
            cust.created_by_id,
            cust.assigned_to_id,
            False,
        )
    return data


@router.patch("/customers/{customer_id}")
async def update_customer(
    customer_id: str,
    req: CustomerUpdateRequest,
    current_user: CurrentUser,
    background_tasks: BackgroundTasks,
) -> dict[str, Any]:
    _ensure_sales_access(current_user)
    with Session(engine) as session:
        cust = session.get(SalesCustomer, customer_id)
        if not cust:
            raise HTTPException(status_code=404, detail="مشتری مورد نظر یافت نشد.")
        prev_next = cust.next_reorder_date
        updates = {k: v for k, v in req.model_dump().items() if v is not None}
        for k, v in updates.items():
            setattr(cust, k, v)

        if ("last_purchase_date" in updates or "reorder_cycle_days" in updates) and "next_reorder_date" not in updates:
            computed = _compute_next_reorder_date(cust.last_purchase_date, cust.reorder_cycle_days)
            if computed:
                cust.next_reorder_date = computed
        if cust.next_reorder_date and cust.next_reorder_date != prev_next:
            cust.reorder_reminder_sent = False

        cust.updated_at = datetime.now(UTC).isoformat()
        session.add(cust)
        session.commit()
        session.refresh(cust)
        data = cust.to_dict()

    if cust.next_reorder_date and cust.next_reorder_date != prev_next:
        background_tasks.add_task(
            _notify_reorder_alarm,
            cust.name,
            cust.company,
            cust.last_purchase_date,
            cust.reorder_cycle_days,
            cust.next_reorder_date,
            cust.created_by_id or str(current_user.id),
            cust.assigned_to_id,
            False,
        )
    return data


@router.post("/reorder-reminders/check")
async def check_and_send_reorder_reminders(
    current_user: CurrentUser,
    background_tasks: BackgroundTasks,
) -> dict[str, Any]:
    """Scan customers whose next_reorder_date is due today or overdue and send alarms to creator + managers."""
    _ensure_sales_access(current_user)
    today_jd = jdatetime.date.today()
    today_str = f"{today_jd.year:04d}/{today_jd.month:02d}/{today_jd.day:02d}"
    due_customers: list[dict[str, Any]] = []

    with Session(engine) as session:
        customers = session.exec(select(SalesCustomer)).all()
        for c in customers:
            if not c.next_reorder_date or c.reorder_reminder_sent:
                continue
            norm_next = _normalize_digits(c.next_reorder_date).strip().replace("-", "/")
            if norm_next <= today_str:
                c.reorder_reminder_sent = True
                session.add(c)
                due_customers.append(c.to_dict())
                background_tasks.add_task(
                    _notify_reorder_alarm,
                    c.name,
                    c.company,
                    c.last_purchase_date,
                    c.reorder_cycle_days,
                    c.next_reorder_date,
                    c.created_by_id or str(current_user.id),
                    c.assigned_to_id,
                    True,
                )
        session.commit()

    return {
        "checked_date": today_str,
        "alarms_triggered": len(due_customers),
        "customers": due_customers,
    }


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

        # If deal transitions to won, reflect order value on customer and create fulfillment task
        if prev_stage != "won" and deal.stage == "won":
            if deal.customer_id:
                cust = session.get(SalesCustomer, deal.customer_id)
                if cust:
                    cust.total_orders_value = (cust.total_orders_value or 0.0) + (deal.amount or 0.0)
                    if cust.status == "lead":
                        cust.status = "active"
                    cust.updated_at = datetime.now(UTC).isoformat()
                    session.add(cust)

            # Auto-create delivery/fulfillment task in tasks module
            fulfillment_task = TaskRecord(
                id=f"task-{uuid.uuid4().hex[:6]}",
                title=f"تحویل سفارش فروش: {deal.title}",
                description=f"مشتری: {deal.customer_name or 'نامشخص'} | مبلغ: {deal.amount:,.0f} ریال",
                state="todo",
                priority="urgent",
                assignee_name=deal.owner_name or current_user.full_name or current_user.email,
                assignee_id=deal.owner_id or str(current_user.id),
                location=deal.location or "central_office",
                due_date=deal.expected_close_date or "۱۴۰۵/۰۴/۱۵",
                created_at=datetime.now(UTC).isoformat(),
            )
            session.add(fulfillment_task)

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


# --------------------------------------------------------------------------
# Customer Contacts (Multi-contact per B2B customer)
# --------------------------------------------------------------------------
@router.get("/customers/{customer_id}/contacts")
async def list_customer_contacts(customer_id: str, current_user: CurrentUser) -> list[dict[str, Any]]:
    _ensure_sales_access(current_user)
    with Session(engine) as session:
        rows = session.exec(select(SalesContact).where(SalesContact.customer_id == customer_id)).all()
        return [r.to_dict() for r in rows]


@router.post("/customers/{customer_id}/contacts", status_code=status.HTTP_201_CREATED)
async def create_customer_contact(
    customer_id: str, req: ContactCreateRequest, current_user: CurrentUser
) -> dict[str, Any]:
    _ensure_sales_access(current_user)
    contact = SalesContact(
        id=f"cnt-{uuid.uuid4().hex[:8]}",
        customer_id=customer_id,
        full_name=req.full_name.strip(),
        job_title=req.job_title.strip(),
        phone=req.phone.strip(),
        email=req.email.strip(),
        is_primary=req.is_primary,
        created_at=datetime.now(UTC).isoformat(),
    )
    with Session(engine) as session:
        session.add(contact)
        session.commit()
        session.refresh(contact)
        return contact.to_dict()


@router.delete("/contacts/{contact_id}")
async def delete_contact(contact_id: str, current_user: CurrentUser) -> dict[str, Any]:
    _ensure_sales_access(current_user)
    with Session(engine) as session:
        c = session.get(SalesContact, contact_id)
        if not c:
            raise HTTPException(status_code=404, detail="مخاطب یافت نشد.")
        session.delete(c)
        session.commit()
        return {"status": "deleted", "id": contact_id}


# --------------------------------------------------------------------------
# Customer Activity / Follow-up Timeline
# --------------------------------------------------------------------------
@router.get("/customers/{customer_id}/activities")
async def list_customer_activities(customer_id: str, current_user: CurrentUser) -> list[dict[str, Any]]:
    _ensure_sales_access(current_user)
    with Session(engine) as session:
        rows = session.exec(select(SalesActivity).where(SalesActivity.customer_id == customer_id)).all()
        items = [r.to_dict() for r in rows]
        items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
        return items


@router.post("/customers/{customer_id}/activities", status_code=status.HTTP_201_CREATED)
async def create_customer_activity(
    customer_id: str, req: ActivityCreateRequest, current_user: CurrentUser
) -> dict[str, Any]:
    _ensure_sales_access(current_user)
    act = SalesActivity(
        id=f"act-{uuid.uuid4().hex[:8]}",
        customer_id=customer_id,
        activity_type=req.activity_type,
        summary=req.summary.strip(),
        next_followup_date=req.next_followup_date.strip(),
        created_by_name=current_user.full_name or current_user.email,
        created_at=datetime.now(UTC).isoformat(),
    )
    with Session(engine) as session:
        session.add(act)
        session.commit()
        session.refresh(act)
        return act.to_dict()


# --------------------------------------------------------------------------
# Sales Contracts & Proforma Management (مدیریت قراردادها)
# --------------------------------------------------------------------------
@router.get("/contracts")
async def list_contracts(
    current_user: CurrentUser,
    status_filter: str | None = Query(None, alias="status"),
) -> list[dict[str, Any]]:
    _ensure_sales_access(current_user)
    with Session(engine) as session:
        rows = session.exec(select(SalesContract)).all()
        items = [r.to_dict() for r in rows]
        if status_filter and status_filter != "all":
            items = [i for i in items if i.get("status") == status_filter]
        items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
        return items


@router.post("/contracts", status_code=status.HTTP_201_CREATED)
async def create_contract(req: ContractCreateRequest, current_user: CurrentUser) -> dict[str, Any]:
    _ensure_sales_access(current_user)
    now = datetime.now(UTC).isoformat()
    cust_name = req.customer_name.strip()
    with Session(engine) as session:
        if req.customer_id and not cust_name:
            c = session.get(SalesCustomer, req.customer_id)
            if c:
                cust_name = c.company or c.name

        contract_num = req.contract_number.strip() or f"MOK-CON-{uuid.uuid4().hex[:5].upper()}"
        contract = SalesContract(
            id=f"con-{uuid.uuid4().hex[:8]}",
            contract_number=contract_num,
            title=req.title.strip(),
            customer_id=req.customer_id,
            customer_name=cust_name,
            deal_id=req.deal_id,
            amount=req.amount,
            status=req.status,
            start_date=req.start_date,
            end_date=req.end_date,
            owner_id=req.owner_id or str(current_user.id),
            owner_name=req.owner_name or current_user.full_name or current_user.email,
            notes=req.notes.strip(),
            created_at=now,
            updated_at=now,
        )
        session.add(contract)
        session.commit()
        session.refresh(contract)
        return contract.to_dict()


@router.patch("/contracts/{contract_id}")
async def update_contract(
    contract_id: str, req: ContractUpdateRequest, current_user: CurrentUser
) -> dict[str, Any]:
    _ensure_sales_access(current_user)
    with Session(engine) as session:
        contract = session.get(SalesContract, contract_id)
        if not contract:
            raise HTTPException(status_code=404, detail="قرارداد مورد نظر یافت نشد.")
        updates = {k: v for k, v in req.model_dump().items() if v is not None}
        for k, v in updates.items():
            setattr(contract, k, v)
        contract.updated_at = datetime.now(UTC).isoformat()
        session.add(contract)
        session.commit()
        session.refresh(contract)
        return contract.to_dict()


@router.delete("/contracts/{contract_id}")
async def delete_contract(contract_id: str, current_user: CurrentUser) -> dict[str, Any]:
    _ensure_sales_access(current_user)
    with Session(engine) as session:
        contract = session.get(SalesContract, contract_id)
        if not contract:
            raise HTTPException(status_code=404, detail="قرارداد مورد نظر یافت نشد.")
        session.delete(contract)
        session.commit()
        return {"status": "deleted", "id": contract_id}


@router.get("/stats/kpi")
async def get_sales_kpis(current_user: CurrentUser) -> dict[str, Any]:
    _ensure_sales_access(current_user)
    with Session(engine) as session:
        customers = session.exec(select(SalesCustomer)).all()
        deals = session.exec(select(SalesDeal)).all()
        contracts = session.exec(select(SalesContract)).all()

    total_customers = len(customers)
    active_leads = sum(1 for c in customers if c.status == "lead")
    vip_customers = sum(1 for c in customers if c.status == "vip")
    open_deals = [d for d in deals if d.stage not in ("won", "lost")]
    won_deals = [d for d in deals if d.stage == "won"]
    open_pipeline_value = sum(d.amount for d in open_deals)
    won_value = sum(d.amount for d in won_deals)
    conversion_rate = round((len(won_deals) / len(deals)) * 100, 1) if deals else 0.0
    active_contracts = [c for c in contracts if c.status in ("signed", "active")]

    return {
        "total_customers": total_customers,
        "active_leads": active_leads,
        "vip_customers": vip_customers,
        "open_deals_count": len(open_deals),
        "open_pipeline_value": open_pipeline_value,
        "won_deals_count": len(won_deals),
        "won_value": won_value,
        "conversion_rate": conversion_rate,
        "total_contracts": len(contracts),
        "active_contracts_count": len(active_contracts),
        "active_contracts_value": sum(c.amount for c in active_contracts),
    }
