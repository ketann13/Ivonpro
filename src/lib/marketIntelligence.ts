import { Product } from '@/types/inventory';
import { MarketInsight } from '@/types/ai';

export function getMatchedProducts(insight: MarketInsight, products: Product[]) {
  const keywords = insight.recommended_products.map(p => p.toLowerCase().trim()).filter(Boolean);
  return products.filter(product => {
    const haystack = [
      product.name,
      product.category,
      product.sku,
      product.supplier,
      product.hsnCode ?? '',
    ].join(' ').toLowerCase();
    return keywords.some(keyword => haystack.includes(keyword) || keyword.includes(product.category.toLowerCase()));
  });
}

export function isHighPriorityMarketAlert(insight: MarketInsight, products: Product[]) {
  return insight.risk_level === 'high' && getMatchedProducts(insight, products).length > 0;
}

export function buildMarketAlertMessage(insight: MarketInsight, products: Product[]) {
  const matched = getMatchedProducts(insight, products);
  const productText = matched.map(p => `${p.name} (${p.quantity} units)`).join(', ');

  return [
    `InvenPro Market Alert: ${insight.event}`,
    `Risk: ${insight.risk_level.toUpperCase()} | Confidence: ${Math.round(insight.confidence * 100)}%`,
    `Impact: ${insight.impact_summary}`,
    `Matched inventory: ${productText || 'No direct product match'}`,
    `Action: ${insight.action}`,
    insight.source_url ? `Source: ${insight.source_url}` : '',
  ].filter(Boolean).join('\n');
}
