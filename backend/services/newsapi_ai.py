import os
from datetime import datetime, timedelta, timezone

import httpx

NEWSAPI_ENDPOINT = "https://eventregistry.org/api/v1/article/getArticles"

MARKET_NEWS_KEYWORDS = [
    "supply chain disruption India",
    "Indian logistics delay",
    "Indian manufacturing shortage",
    "trade restriction India",
    "fuel price hike India",
    "shipping delay Indian ports",
    "GST rate changes",
    "India commodity market",
    "Indian FMCG trends",
    "Pune logistics news",
    "Pune manufacturing sector",
    "Pune business disruption",
]

MOCK_ARTICLES = [
    {
        "title": "Pune logistics hub faces temporary slowdown due to regional transport shifts",
        "description": "Logistics managers in the Chakan and Talegaon industrial belts are reporting minor delays in component deliveries.",
        "source": "Pune Business Daily",
        "published_at": datetime.now(timezone.utc).isoformat(),
        "url": "",
    },
    {
        "title": "Indian retail sentiment positive as festival stock building begins in Pune",
        "description": "Local distributors in Pune's major wholesale markets are increasing inventory levels for electronics and apparel.",
        "source": "Maharashtra Trade Report",
        "published_at": datetime.now(timezone.utc).isoformat(),
        "url": "",
    },
    {
        "title": "Export controls tighten supply of semiconductor parts",
        "description": "New trade restrictions could affect availability of chips, circuit boards, consumer electronics, and repair spares.",
        "source": "Mock Global Trade",
        "published_at": datetime.now(timezone.utc).isoformat(),
        "url": "",
    },
]


def _normalize_article(article: dict) -> dict:
    source = article.get("source") or {}
    return {
        "title": article.get("title") or "",
        "description": article.get("body") or article.get("description") or article.get("summary") or "",
        "source": source.get("title") if isinstance(source, dict) else str(source),
        "published_at": article.get("dateTime") or article.get("date") or "",
        "url": article.get("url") or article.get("uri") or "",
    }


async def fetch_market_news(limit: int = 5) -> list[dict]:
    api_key = os.getenv("NEWSAPI_AI_KEY", "")
    if not api_key:
        raise RuntimeError("NEWSAPI_AI_KEY is not set in backend environment")

    since = (datetime.now(timezone.utc) - timedelta(days=7)).date().isoformat()
    params = {
        "resultType": "articles",
        "keyword": MARKET_NEWS_KEYWORDS,
        "keywordOper": "or",
        "lang": "eng",
        "dateStart": since,
        "articlesSortBy": "date",
        "articlesCount": limit * 3,  # Fetch more to ensure we get a mix
        "includeArticleCategories": "true",
        "includeArticleConcepts": "true",
        "apiKey": api_key,
    }

    async with httpx.AsyncClient(timeout=12) as client:
        res = await client.get(NEWSAPI_ENDPOINT, params=params)
        res.raise_for_status()
        data = res.json()

    articles = data.get("articles", {}).get("results", [])
    normalized = [_normalize_article(article) for article in articles]
    return [article for article in normalized if article["title"]][:limit] or MOCK_ARTICLES[:limit]
