export interface HealthSection {
  score: number;
  title: string;
  status: 'good' | 'warning' | 'critical';
  insight: string;
  action: string;
}

export interface HealthSnapshot {
  overall_score: number;
  overall_grade: 'A' | 'B' | 'C' | 'D';
  summary: string;
  sections: {
    revenue_health: HealthSection;
    inventory_health: HealthSection;
    cash_flow: HealthSection;
    customer_base: HealthSection;
  };
  top_opportunities: { title: string; impact: string; effort: 'low' | 'medium' | 'high' }[];
  top_risks: { title: string; severity: 'high' | 'medium' | 'low'; description: string }[];
  festival_readiness: {
    upcoming_festival: string;
    days_away: number;
    recommendation: string;
  };
}

export interface ReorderSuggestion {
  product_id: string;
  should_reorder: boolean;
  urgency: 'immediate' | 'this_week' | 'this_month' | 'not_needed';
  recommended_quantity: number;
  reasoning: string;
  days_of_stock_remaining: number;
  reorder_by_date: string;
  estimated_cost: number;
  seasonal_adjustment: {
    applied: boolean;
    factor: number;
    reason: string;
  };
  risk_if_ignored: string;
}

export interface DeadStockAnalysis {
  product_id: string;
  severity: 'critical' | 'high' | 'medium';
  capital_at_risk: number;
  recommended_action: 'discount' | 'bundle' | 'return_to_supplier' | 'write_off';
  discount_price: number | null;
  discount_percent: number | null;
  days_to_clear_at_discount: number | null;
  bundle_suggestion: string | null;
  urgency_message: string;
  estimated_recovery: number;
}

export interface MarketArticle {
  title: string;
  description: string;
  source: string;
  published_at: string;
  url: string;
}

export interface MarketInsight {
  event: string;
  headline: string;
  source: string;
  source_url: string;
  published_at: string;
  impact_summary: string;
  affected_industries: string[];
  supply_effect: string;
  demand_shift: string;
  recommended_products: string[];
  risk_level: 'low' | 'medium' | 'high';
  confidence: number;
  action: string;
}

export interface MarketIntelligenceResponse {
  generated_at: string;
  cache_ttl_hours: number;
  articles: MarketArticle[];
  insights: MarketInsight[];
}
