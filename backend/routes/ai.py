import json
import os
import time
from datetime import date
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.gemini import call_gemini, HEALTH_PROMPT, REORDER_PROMPT, DEAD_STOCK_PROMPT, MARKET_INTELLIGENCE_PROMPT, ASSISTANT_PROMPT
from services.newsapi_ai import fetch_market_news

router = APIRouter(prefix="/ai", tags=["AI"])
CACHE_TTL_SECONDS = 6 * 60 * 60
_market_cache: dict = {"ts": 0, "data": None}


# ─── Request models ──────────────────────────────────────────────────────────

class HealthSnapshotRequest(BaseModel):
    product_count: int
    out_of_stock_count: int
    low_stock_count: int
    dead_stock_count: int
    total_inventory_value: float
    total_orders_90d: int
    total_revenue_90d: float
    total_cost_90d: float
    gross_profit_90d: float
    total_purchases_90d: float
    gst_collected_90d: float
    top_products: list[dict]
    top_suppliers: list[dict]
    unique_customers_90d: int
    pending_orders: int
    cancelled_orders_90d: int


class ReorderRequest(BaseModel):
    products: list[dict]


class DeadStockRequest(BaseModel):
    products: list[dict]


class AssistantRequest(BaseModel):
    query: str
    inventory_summary: str
    sales_summary: str
    gst_summary: str
    people_summary: str


# ─── Festival calendar ────────────────────────────────────────────────────────

FESTIVALS = [
    ("2026-04-30", "Akshaya Tritiya"),
    ("2026-05-23", "Buddha Purnima"),
    ("2026-06-27", "Eid ul-Fitr"),
    ("2026-07-10", "Eid ul-Adha"),
    ("2026-08-09", "Raksha Bandhan"),
    ("2026-08-19", "Janmashtami"),
    ("2026-10-02", "Navratri begins"),
    ("2026-10-20", "Dussehra"),
    ("2026-11-08", "Diwali"),
    ("2026-12-25", "Christmas"),
    ("2027-01-14", "Makar Sankranti"),
    ("2027-03-01", "Holi"),
]


def get_upcoming_festivals(today: date) -> list[str]:
    result = []
    for date_str, name in FESTIVALS:
        fest = date.fromisoformat(date_str)
        days = (fest - today).days
        if 0 <= days <= 45:
            result.append(f"{name} ({days} days away)")
    return result


# ─── Endpoints ────────────────────────────────────────────────────────────────

@router.post("/health-snapshot")
async def health_snapshot(req: HealthSnapshotRequest):
    today = date.today()
    upcoming = get_upcoming_festivals(today)

    prompt = HEALTH_PROMPT.format(
        date=today.isoformat(),
        month=today.strftime("%B %Y"),
        upcoming_events=", ".join(upcoming) or "No major festivals in the next 45 days",
        **req.model_dump(),
        top_products=json.dumps(req.top_products),
        top_suppliers=json.dumps(req.top_suppliers),
    )

    try:
        return await call_gemini(prompt)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/reorder-suggestions")
async def reorder_suggestions(req: ReorderRequest):
    if not req.products:
        return []

    today = date.today()
    upcoming = get_upcoming_festivals(today)

    prompt = REORDER_PROMPT.format(
        date=today.isoformat(),
        month=today.strftime("%B"),
        upcoming_events=", ".join(upcoming) or "No major festivals soon",
        products_json=json.dumps(req.products, ensure_ascii=False),
    )

    try:
        result = await call_gemini(prompt)
        return result if isinstance(result, list) else result.get("suggestions", [])
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/dead-stock")
async def dead_stock_analysis(req: DeadStockRequest):
    if not req.products:
        return []

    today = date.today()

    prompt = DEAD_STOCK_PROMPT.format(
        date=today.isoformat(),
        products_json=json.dumps(req.products, ensure_ascii=False),
    )

    try:
        result = await call_gemini(prompt)
        return result if isinstance(result, list) else result.get("analysis", [])
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/market-intelligence")
async def market_intelligence():
    now = time.time()
    if _market_cache["data"] and now - _market_cache["ts"] < CACHE_TTL_SECONDS:
        return _market_cache["data"]

    try:
        articles = await fetch_market_news(limit=5)
        prompt = MARKET_INTELLIGENCE_PROMPT.format(
            articles_json=json.dumps(articles, ensure_ascii=False)
        )
        result = await call_gemini(prompt)
        insights = result.get("insights", result if isinstance(result, list) else [])
        article_urls = {article.get("title", ""): article.get("url", "") for article in articles}
        for insight in insights:
            if isinstance(insight, dict) and not insight.get("source_url"):
                insight["source_url"] = article_urls.get(insight.get("headline", ""), "")
        payload = {
            "generated_at": date.today().isoformat(),
            "cache_ttl_hours": 6,
            "articles": articles,
            "insights": insights[:5],
        }
        _market_cache["ts"] = now
        _market_cache["data"] = payload
        return payload
    except Exception as e:
        if os.getenv("MARKET_INTELLIGENCE_ALLOW_FALLBACK", "").lower() not in {"1", "true", "yes"}:
            raise HTTPException(status_code=502, detail=f"Market intelligence failed: {e}")

        fallback = {
            "generated_at": date.today().isoformat(),
            "cache_ttl_hours": 6,
            "articles": [],
            "insights": [
                {
                    "event": "Global logistics and fuel-cost pressure",
                    "headline": "Fallback insight: monitor imported and transport-heavy stock",
                    "source": "InvenPro fallback",
                    "source_url": "",
                    "published_at": date.today().isoformat(),
                    "impact_summary": "News intelligence is temporarily unavailable. For demo safety, review imported products, packaging material, fuel-sensitive categories, and fast-moving essentials for possible cost or availability pressure.",
                    "affected_industries": ["Retail", "FMCG", "Electronics", "Packaging"],
                    "supply_effect": "Possible supplier delays or higher landed cost.",
                    "demand_shift": "Demand may move toward available substitutes if prices rise.",
                    "recommended_products": ["electronics", "packaging", "plastic", "spare parts", "FMCG"],
                    "risk_level": "medium",
                    "confidence": 0.55,
                    "action": "Check stock cover for imported and fast-moving items, confirm supplier lead times, and avoid waiting until reorder levels are breached.",
                }
            ],
        }
        _market_cache["ts"] = now
        _market_cache["data"] = fallback
        return fallback


@router.post("/assistant")
async def assistant(req: AssistantRequest):
    today = date.today()
    prompt = ASSISTANT_PROMPT.format(
        date=today.isoformat(),
        user_query=req.query,
        inventory_summary=req.inventory_summary,
        sales_summary=req.sales_summary,
        gst_summary=req.gst_summary,
        people_summary=req.people_summary,
    )

    try:
        result = await call_gemini(prompt)
        return result if isinstance(result, dict) else {"response": str(result)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
