import os
import json
import re
import asyncio
import google.generativeai as genai
from tenacity import retry, stop_after_attempt, wait_exponential

MODEL_NAME = os.getenv("GEMINI_MODEL", "models/gemini-2.5-flash")
MODEL_FALLBACKS = [
    name.strip()
    for name in os.getenv(
        "GEMINI_MODEL_FALLBACKS",
        "models/gemini-2.5-flash,models/gemini-2.0-flash,models/gemini-flash-latest",
    ).split(",")
    if name.strip()
]

SYSTEM_PROMPT = (
    "You are InvenPro AI — a business analyst for Indian small and medium businesses. "
    "You specialize in inventory management, GST compliance, and business optimization. "
    "Always respond with valid JSON matching the exact schema in the prompt. "
    "Use Indian context: INR (₹), GST rates, Indian festival seasons. "
    "Be specific and data-driven. Never invent numbers not given to you."
)

HEALTH_PROMPT = """Analyze this Indian SMB inventory business data. Return a health report.

Date: {date} | Month: {month}
Upcoming: {upcoming_events}

INVENTORY: {product_count} products
- Out of Stock: {out_of_stock_count} | Low Stock: {low_stock_count} | Dead Stock (60d): {dead_stock_count}
- Total Inventory Value: ₹{total_inventory_value:,.0f}

SALES (last 90 days):
- Orders: {total_orders_90d} | Revenue: ₹{total_revenue_90d:,.0f} | COGS: ₹{total_cost_90d:,.0f}
- Gross Profit: ₹{gross_profit_90d:,.0f} | GST Collected: ₹{gst_collected_90d:,.0f}
- Active Customers: {unique_customers_90d}
- Top Products by Revenue: {top_products}

PURCHASES (last 90 days):
- Total Spent: ₹{total_purchases_90d:,.0f} | Top Suppliers: {top_suppliers}

OPERATIONS: {pending_orders} pending orders | {cancelled_orders_90d} cancelled

Return ONLY this JSON:
{{
  "overall_score": <0-100>,
  "overall_grade": "<A|B|C|D>",
  "summary": "<2 sentences with specific numbers>",
  "sections": {{
    "revenue_health": {{"score": <0-100>, "title": "Revenue Health", "status": "<good|warning|critical>", "insight": "<with numbers>", "action": "<1 action>"}},
    "inventory_health": {{"score": <0-100>, "title": "Inventory Health", "status": "<good|warning|critical>", "insight": "<with numbers>", "action": "<1 action>"}},
    "cash_flow": {{"score": <0-100>, "title": "Cash Flow", "status": "<good|warning|critical>", "insight": "<capital analysis>", "action": "<1 action>"}},
    "customer_base": {{"score": <0-100>, "title": "Customer Base", "status": "<good|warning|critical>", "insight": "<customer analysis>", "action": "<1 action>"}}
  }},
  "top_opportunities": [
    {{"title": "<string>", "impact": "₹X potential", "effort": "<low|medium|high>"}}
  ],
  "top_risks": [
    {{"title": "<string>", "severity": "<high|medium|low>", "description": "<string>"}}
  ],
  "festival_readiness": {{
    "upcoming_festival": "<name>",
    "days_away": <integer>,
    "recommendation": "<stock advice>"
  }}
}}"""

REORDER_PROMPT = """Analyze these products and return reorder recommendations for an Indian inventory business.

Date: {date} | Month: {month}
Upcoming Events: {upcoming_events}

Products:
{products_json}

Assume 7-day supplier lead time. Consider upcoming festivals (+20-40% demand boost typical).

Return ONLY a JSON array, one object per product:
[
  {{
    "product_id": "<id>",
    "should_reorder": <true|false>,
    "urgency": "<immediate|this_week|this_month|not_needed>",
    "recommended_quantity": <integer>,
    "reasoning": "<2 sentences with numbers>",
    "days_of_stock_remaining": <integer>,
    "reorder_by_date": "<YYYY-MM-DD>",
    "estimated_cost": <float>,
    "seasonal_adjustment": {{
      "applied": <true|false>,
      "factor": <float>,
      "reason": "<festival name or null>"
    }},
    "risk_if_ignored": "<consequence>"
  }}
]"""

DEAD_STOCK_PROMPT = """Analyze these dead/slow-moving inventory items. Recommend recovery actions for an Indian SMB.

Date: {date}

Products (no or very low sales for 60+ days):
{products_json}

Return ONLY a JSON array, one object per product:
[
  {{
    "product_id": "<id>",
    "severity": "<critical|high|medium>",
    "capital_at_risk": <float>,
    "recommended_action": "<discount|bundle|return_to_supplier|write_off>",
    "discount_price": <float or null>,
    "discount_percent": <integer or null>,
    "days_to_clear_at_discount": <integer or null>,
    "bundle_suggestion": "<string or null>",
    "urgency_message": "<1 punchy sentence for business owner>",
    "estimated_recovery": <float>
  }}
]"""

MARKET_INTELLIGENCE_PROMPT = """You are InvenPro Market Intelligence, an AI business advisor for Indian SMB inventory owners.

Your job is NOT to summarize news. Convert global news into inventory actions for an Indian business.

Analyze the following news articles:
{articles_json}

Rules:
- Focus on supply chain, war/geopolitics, inflation, price hikes, fuel/energy, imports/exports, and logistics.
- Infer likely inventory impact for Indian SMBs only when supported by the article text.
- recommended_products must be practical product keywords an inventory system can match, such as "electronics", "mobile accessories", "cooking oil", "packaging material", "plastic goods", "spare parts", "imported components".
- Do not invent exact prices, percentages, or dates unless present in the article.
- Preserve each article URL exactly from the input in source_url. If no URL is provided, use an empty string.
- Use confidence 0.0 to 1.0 based on evidence strength.
- If impact is indirect, use risk_level "medium" or "low".

Return ONLY valid JSON:
{{
  "insights": [
    {{
      "event": "<clear event name>",
      "headline": "<article headline>",
      "source": "<source>",
      "source_url": "<article URL from input or empty string>",
      "published_at": "<ISO date or original date>",
      "impact_summary": "<2 sentences explaining business impact>",
      "affected_industries": ["<industry>"],
      "supply_effect": "<short supply-side effect>",
      "demand_shift": "<short demand-side effect or 'No clear demand shift'>",
      "recommended_products": ["<product keyword>"],
      "risk_level": "low|medium|high",
      "confidence": <0.0-1.0>,
      "action": "<specific action an Indian SMB owner should take this week>"
    }}
  ]
}}"""

ASSISTANT_PROMPT = """You are InvenPro Assistant, an intelligent business companion for Indian inventory owners.
You specialize in inventory management, GST compliance, and business optimization.

BUSINESS CONTEXT:
Date: {date}
Inventory: {inventory_summary}
Sales/Orders: {sales_summary}
GST Info: {gst_summary}
Suppliers/Customers: {people_summary}

User Query: {user_query}

Guidelines:
- Provide conversational, helpful, and data-driven responses.
- Use markdown for formatting (bold, lists, tables).
- Be specific. Reference the provided inventory data when answering questions about stock levels, reorders, or profits.
- If the user asks for profit analysis, summarize the sales and cost data provided.
- If the user asks about GST, explain the tax implications based on their data.
- Stay professional yet approachable.
- If you don't have enough data to answer, say so clearly.

Return ONLY this JSON:
{{
  "response": "<your markdown response here>"
}}"""


@retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=2, max=8))
async def call_gemini(prompt: str) -> dict | list:
    api_key = os.getenv("GEMINI_API_KEY", "")
    if not api_key:
        raise ValueError("GEMINI_API_KEY is not set in environment")

    genai.configure(api_key=api_key)
    model_names = []
    for name in [MODEL_NAME, *MODEL_FALLBACKS]:
        if name not in model_names:
            model_names.append(name)

    last_error: Exception | None = None
    for model_name in model_names:
        try:
            model = genai.GenerativeModel(
                model_name=model_name,
                system_instruction=SYSTEM_PROMPT,
                generation_config=genai.GenerationConfig(
                    response_mime_type="application/json",
                    temperature=0.2,
                ),
            )

            response = await asyncio.to_thread(model.generate_content, prompt)
            raw = response.text.strip()
            raw = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw, flags=re.MULTILINE).strip()
            return json.loads(raw)
        except Exception as e:
            last_error = e
            if "not found" not in str(e).lower() and "404" not in str(e):
                raise

    raise last_error or RuntimeError("Gemini call failed")
