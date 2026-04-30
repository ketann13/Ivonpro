import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, Loader2, AlertCircle, Clock, Calendar, ShoppingCart, Sparkles, X } from 'lucide-react';
import { useInventory } from '@/context/InventoryContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { callAI } from '@/lib/api';
import { prepareReorderData } from '@/lib/aiData';
import type { ReorderSuggestion } from '@/types/ai';
import { formatINR } from '@/lib/currency';
import { toast } from 'sonner';

const URGENCY_STYLE: Record<string, { badge: string; label: string }> = {
  immediate: { badge: 'bg-destructive/15 text-destructive border-destructive/30', label: 'Immediate' },
  this_week: { badge: 'bg-warning/15 text-warning border-warning/30', label: 'This Week' },
  this_month: { badge: 'bg-primary/15 text-primary border-primary/30', label: 'This Month' },
  not_needed: { badge: 'bg-success/15 text-success border-success/30', label: 'Not Needed' },
};

export default function ReorderEngine() {
  const { products, orders, createOrder, calcGST } = useInventory();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [suggestions, setSuggestions] = useState<ReorderSuggestion[]>([]);
  const [error, setError] = useState('');

  const analyze = useCallback(async () => {
    setStatus('loading');
    setError('');
    const payload = prepareReorderData(products, orders);
    if (!payload.length) {
      setSuggestions([]);
      setStatus('done');
      return;
    }
    try {
      const result = await callAI<ReorderSuggestion[]>('ai/reorder-suggestions', { products: payload });
      setSuggestions(result.filter(s => s.should_reorder));
      setStatus('done');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'AI service unreachable');
      setStatus('error');
    }
  }, [products, orders]);

  const handleOpen = () => {
    setOpen(true);
    if (status === 'idle') analyze();
  };

  const createPO = (s: ReorderSuggestion) => {
    const product = products.find(p => p.id === s.product_id);
    if (!product) return;
    const items = [{ productId: product.id, productName: product.name, quantity: s.recommended_quantity, unitPrice: product.costPrice, costPrice: product.costPrice, gstRate: product.gstRate, hsnCode: product.hsnCode }];
    const gst = calcGST(items, false);
    createOrder({
      type: 'purchase', status: 'pending', isInterState: false,
      items, gstBreakdown: gst,
      supplierName: product.supplier,
      notes: `AI Reorder: ${s.reasoning}`,
    });
    toast.success(`Purchase order created for ${s.recommended_quantity} × ${product.name}`);
    setSuggestions(prev => prev.filter(x => x.product_id !== s.product_id));
  };

  const urgencyOrder = { immediate: 0, this_week: 1, this_month: 2, not_needed: 3 };
  const sorted = [...suggestions].sort((a, b) => (urgencyOrder[a.urgency] ?? 3) - (urgencyOrder[b.urgency] ?? 3));

  return (
    <>
      <Button variant="outline" onClick={handleOpen} className="gap-2 h-10">
        <Brain className="h-4 w-4 text-primary" />
        Smart Reorder
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" />
              AI Reorder Suggestions
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1 mt-2">
            {/* Loading */}
            {status === 'loading' && (
              <div className="flex flex-col items-center py-12 gap-3">
                <div className="relative">
                  <Loader2 className="h-10 w-10 animate-spin text-primary/20" />
                  <Brain className="h-4 w-4 text-primary absolute inset-0 m-auto" />
                </div>
                <p className="text-sm text-muted-foreground">Analyzing stock levels and sales velocity…</p>
              </div>
            )}

            {/* Error */}
            {status === 'error' && (
              <div className="flex items-start gap-2 text-sm text-destructive bg-destructive/10 px-3 py-3 rounded-lg">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium">Could not reach AI service</p>
                  <p className="text-xs mt-0.5 opacity-80">{error}</p>
                  <Button size="sm" variant="outline" className="mt-2 h-7 text-xs" onClick={analyze}>Retry</Button>
                </div>
              </div>
            )}

            {/* No results */}
            {status === 'done' && sorted.length === 0 && (
              <div className="text-center py-12">
                <ShoppingCart className="h-10 w-10 mx-auto mb-3 text-muted-foreground/20" />
                <p className="font-medium text-sm">All stocked up!</p>
                <p className="text-xs text-muted-foreground mt-1">No products need reordering right now.</p>
              </div>
            )}

            {/* Summary banner */}
            {status === 'done' && sorted.length > 0 && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-2">
                <Brain className="h-3.5 w-3.5 text-primary shrink-0" />
                AI found <strong className="text-foreground">{sorted.length} product{sorted.length > 1 ? 's' : ''}</strong> needing reorder from {prepareReorderData(products, orders).length} low-stock items analyzed.
              </div>
            )}

            {/* Suggestion cards */}
            <AnimatePresence>
              {sorted.map((s, i) => {
                const product = products.find(p => p.id === s.product_id);
                if (!product) return null;
                const urgency = URGENCY_STYLE[s.urgency] ?? URGENCY_STYLE.this_month;
                return (
                  <motion.div
                    key={s.product_id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20, height: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="border rounded-xl p-4 space-y-3 bg-card"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm">{product.name}</span>
                          <Badge className={`text-[10px] px-2 py-0 border ${urgency.badge}`}>{urgency.label}</Badge>
                          {s.seasonal_adjustment?.applied && (
                            <Badge variant="secondary" className="text-[10px] px-2 py-0">🎉 {s.seasonal_adjustment.reason}</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {product.sku} · {product.supplier}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="bg-muted/50 rounded-lg px-2.5 py-2">
                        <p className="text-muted-foreground">Current Stock</p>
                        <p className="font-bold text-sm mt-0.5">{product.quantity} <span className="font-normal text-muted-foreground">units</span></p>
                      </div>
                      <div className="bg-muted/50 rounded-lg px-2.5 py-2">
                        <p className="text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" /> Days Left</p>
                        <p className={`font-bold text-sm mt-0.5 ${s.days_of_stock_remaining <= 7 ? 'text-destructive' : 'text-foreground'}`}>{s.days_of_stock_remaining}</p>
                      </div>
                      <div className="bg-muted/50 rounded-lg px-2.5 py-2">
                        <p className="text-muted-foreground">Recommend</p>
                        <p className="font-bold text-sm mt-0.5">{s.recommended_quantity} <span className="font-normal text-muted-foreground">units</span></p>
                      </div>
                    </div>

                    <p className="text-xs text-muted-foreground leading-relaxed">{s.reasoning}</p>

                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground">{formatINR(s.estimated_cost)}</span>
                        <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> by {s.reorder_by_date}</span>
                      </div>
                      <Button size="sm" onClick={() => createPO(s)} className="h-8 text-xs gap-1.5">
                        <ShoppingCart className="h-3.5 w-3.5" /> Create PO
                      </Button>
                    </div>

                    {s.risk_if_ignored && (
                      <p className="text-[10px] text-destructive/70 bg-destructive/5 rounded-lg px-2.5 py-1.5">
                        ⚠ {s.risk_if_ignored}
                      </p>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
