import { Product, Order } from '@/types/inventory';

export function getSalesUnits(productId: string, orders: Order[], days: number): number {
  const cutoff = Date.now() - days * 86400000;
  return orders
    .filter(o => o.type === 'sales' && new Date(o.createdAt).getTime() >= cutoff)
    .flatMap(o => o.items)
    .filter(i => i.productId === productId)
    .reduce((s, i) => s + i.quantity, 0);
}

export function getDaysSinceLastSale(productId: string, orders: Order[]): number {
  const last = orders
    .filter(o => o.type === 'sales' && o.items.some(i => i.productId === productId))
    .map(o => new Date(o.createdAt).getTime())
    .sort((a, b) => b - a)[0];
  if (!last) return 999;
  return Math.floor((Date.now() - last) / 86400000);
}

export function prepareReorderData(products: Product[], orders: Order[]) {
  return products
    .filter(p => p.quantity <= p.reorderLevel)
    .map(p => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      quantity: p.quantity,
      reorder_level: p.reorderLevel,
      cost_price: p.costPrice,
      supplier: p.supplier,
      sales_30d: getSalesUnits(p.id, orders, 30),
      sales_90d: getSalesUnits(p.id, orders, 90),
    }));
}

export function prepareDeadStockData(products: Product[], orders: Order[], thresholdDays = 60) {
  return products
    .filter(p => p.quantity > 0)
    .map(p => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      quantity: p.quantity,
      cost_price: p.costPrice,
      price: p.price,
      category: p.category,
      supplier: p.supplier,
      days_since_last_sale: getDaysSinceLastSale(p.id, orders),
      total_stock_value: p.quantity * p.costPrice,
    }))
    .filter(p => p.days_since_last_sale >= thresholdDays);
}

export function prepareHealthSnapshotData(products: Product[], orders: Order[]) {
  const cutoff90 = Date.now() - 90 * 86400000;
  const recent = orders.filter(o => new Date(o.createdAt).getTime() >= cutoff90);
  const sales90 = recent.filter(o => o.type === 'sales');
  const purchases90 = recent.filter(o => o.type === 'purchase');

  const revenue90 = sales90.reduce((s, o) => s + o.totalAmount, 0);
  const cost90 = sales90.flatMap(o => o.items).reduce((s, i) => s + (i.costPrice ?? 0) * i.quantity, 0);
  const purchases90Total = purchases90.reduce((s, o) => s + o.totalAmount, 0);
  const gstCollected = sales90.reduce((s, o) => s + o.gstBreakdown.totalTax, 0);

  const productRevenue: Record<string, number> = {};
  sales90.flatMap(o => o.items).forEach(i => {
    productRevenue[i.productName] = (productRevenue[i.productName] || 0) + i.quantity * i.unitPrice;
  });
  const topProducts = Object.entries(productRevenue)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, revenue]) => ({ name, revenue: Math.round(revenue) }));

  const supplierSpend: Record<string, number> = {};
  purchases90.forEach(o => {
    if (o.supplierName) supplierSpend[o.supplierName] = (supplierSpend[o.supplierName] || 0) + o.totalAmount;
  });
  const topSuppliers = Object.entries(supplierSpend)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name, amount]) => ({ name, amount: Math.round(amount) }));

  const inventoryValue = products.reduce((s, p) => s + p.costPrice * p.quantity, 0);
  const uniqueCustomers = new Set(sales90.map(o => o.customerId).filter(Boolean)).size;

  return {
    product_count: products.length,
    out_of_stock_count: products.filter(p => p.quantity === 0).length,
    low_stock_count: products.filter(p => p.quantity > 0 && p.quantity <= p.reorderLevel).length,
    dead_stock_count: products.filter(p => getDaysSinceLastSale(p.id, orders) >= 60).length,
    total_inventory_value: Math.round(inventoryValue),
    total_orders_90d: sales90.length,
    total_revenue_90d: Math.round(revenue90),
    total_cost_90d: Math.round(cost90),
    gross_profit_90d: Math.round(revenue90 - cost90),
    total_purchases_90d: Math.round(purchases90Total),
    gst_collected_90d: Math.round(gstCollected),
    top_products: topProducts,
    top_suppliers: topSuppliers,
    unique_customers_90d: uniqueCustomers,
    pending_orders: orders.filter(o => o.status === 'pending').length,
    cancelled_orders_90d: recent.filter(o => o.status === 'cancelled').length,
  };
}
