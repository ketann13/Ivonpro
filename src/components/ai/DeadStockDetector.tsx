import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingDown, Loader2, AlertCircle, Tag, Package, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import { useInventory } from '@/context/InventoryContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { callAI } from '@/lib/api';
import { prepareDeadStockData } from '@/lib/aiData';
import type { DeadStockAnalysis } from '@/types/ai';
import { formatINR } from '@/lib/currency';
import { toast } from 'sonner';

const SEVERITY_STYLE = {
  critical: 'text-destructive bg-destructive/10 border-destructive/30',
  high: 'text-warning bg-warning/10 border-warning/30',
  medium: 'text-primary bg-primary/10 border-primary/30',
};

const ACTION_LABEL: Record<string, string> = {
  discount: 'Apply Discount',
  bundle: 'Bundle Deal',
  return_to_supplier: 'Return to Supplier',
  write_off: 'Write Off',
};

export default function DeadStockDetector() {
  const { products, orders, updateProduct } = useInventory();
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [analyses, setAnalyses] = useState<(DeadStockAnalysis & { productName: string; currentPrice: number })[]>([]);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(true);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const deadItems = prepareDeadStockData(products, orders, 60);
  const totalRisk = deadItems.reduce((s, p) => s + p.total_stock_value, 0);

  const analyze = useCallback(async () => {
    if (!deadItems.length) return;
    setStatus('loading');
    setError('');
    try {
      const result = await callAI<DeadStockAnalysis[]>('ai/dead-stock', { products: deadItems });
      const enriched = result.map(a => {
        const p = products.find(x => x.id === a.product_id);
        return { ...a, productName: p?.name ?? a.product_id, currentPrice: p?.price ?? 0 };
      });
      setAnalyses(enriched);
      setStatus('done');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'AI service unreachable');
      setStatus('error');
    }
  }, [products, orders]);

  // Auto-analyze when dead stock exists
  useEffect(() => {
    if (deadItems.length > 0 && status === 'idle') analyze();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (deadItems.length === 0) return null;

  const applyDiscount = (a: typeof analyses[0]) => {
    if (!a.discount_price) return;
    updateProduct(a.product_id, { price: a.discount_price });
    toast.success(`Price updated to ${formatINR(a.discount_price)} for ${a.productName}`);
    setDismissed(prev => new Set([...prev, a.product_id]));
  };

  const dismiss = (id: string) => setDismissed(prev => new Set([...prev, id]));

  const visible = analyses.filter(a => !dismissed.has(a.product_id));

  return (
    <motion.div className="stat-card overflow-hidden border-warning/20" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="icon-box bg-warning/10">
            <TrendingDown className="h-4 w-4 text-warning" />
          </div>
          <div>
            <h3 className="text-sm font-semibold flex items-center gap-2">
              AI Dead Stock Detector
              <Badge className="text-[10px] bg-destructive/10 text-destructive border-destructive/20">{deadItems.length} products</Badge>
            </h3>
            <p className="text-[11px] text-muted-foreground">{formatINR(totalRisk)} capital at risk</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {status === 'done' && (
            <button onClick={() => setExpanded(e => !e)} className="text-muted-foreground hover:text-foreground transition-colors p-1">
              {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          )}
          <Button size="sm" variant="outline" onClick={analyze} disabled={status === 'loading'} className="gap-1.5 h-8 text-xs">
            {status === 'loading' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-primary" />}
            {status === 'loading' ? 'Analyzing…' : 'Re-analyze'}
          </Button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {status === 'loading' && (
          <motion.div key="loading" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-5 flex flex-col items-center py-8 gap-3">
            <div className="relative">
              <Loader2 className="h-9 w-9 animate-spin text-warning/20" />
              <TrendingDown className="h-4 w-4 text-warning absolute inset-0 m-auto" />
            </div>
            <p className="text-sm text-muted-foreground">Analyzing {deadItems.length} dead stock items…</p>
          </motion.div>
        )}

        {status === 'error' && (
          <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 flex items-start gap-2 text-sm text-destructive bg-destructive/10 px-3 py-2.5 rounded-lg">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <div>
              <p>{error}</p>
              <Button size="sm" variant="outline" className="mt-2 h-7 text-xs" onClick={analyze}>Retry</Button>
            </div>
          </motion.div>
        )}

        {status === 'done' && expanded && (
          <motion.div key="results" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-5 space-y-3 overflow-hidden">
            {visible.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">All dead stock items addressed!</p>
            )}

            <AnimatePresence>
              {visible.map((a, i) => (
                <motion.div
                  key={a.product_id}
                  layout
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20, height: 0 }}
                  transition={{ delay: i * 0.06 }}
                  className="border rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-xl bg-warning/10 flex items-center justify-center shrink-0">
                        <Package className="h-3.5 w-3.5 text-warning" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{a.productName}</p>
                        <p className="text-[11px] text-muted-foreground">{formatINR(a.capital_at_risk)} locked · {ACTION_LABEL[a.recommended_action]}</p>
                      </div>
                    </div>
                    <Badge className={`text-[10px] px-2 border shrink-0 ${SEVERITY_STYLE[a.severity]}`}>
                      {a.severity.charAt(0).toUpperCase() + a.severity.slice(1)}
                    </Badge>
                  </div>

                  <p className="text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-2 italic">"{a.urgency_message}"</p>

                  {a.recommended_action === 'discount' && a.discount_price && (
                    <div className="flex items-center justify-between bg-success/5 border border-success/20 rounded-lg px-3 py-2">
                      <div className="text-xs space-y-0.5">
                        <p className="font-medium text-success flex items-center gap-1.5">
                          <Tag className="h-3.5 w-3.5" />
                          Discount to {formatINR(a.discount_price)} ({a.discount_percent}% off)
                        </p>
                        <p className="text-muted-foreground">Clear in ~{a.days_to_clear_at_discount} days · Recover {formatINR(a.estimated_recovery)}</p>
                      </div>
                      <Button size="sm" onClick={() => applyDiscount(a)} className="h-7 text-xs gap-1 bg-success hover:bg-success/90 shrink-0 ml-3">
                        <Tag className="h-3 w-3" /> Apply
                      </Button>
                    </div>
                  )}

                  {a.recommended_action === 'bundle' && a.bundle_suggestion && (
                    <div className="text-xs bg-primary/5 border border-primary/20 rounded-lg px-3 py-2 text-primary">
                      💡 {a.bundle_suggestion}
                    </div>
                  )}

                  {(a.recommended_action === 'return_to_supplier' || a.recommended_action === 'write_off') && (
                    <div className="text-xs bg-muted/50 rounded-lg px-3 py-2 text-muted-foreground">
                      {a.recommended_action === 'return_to_supplier' ? '🔄 Contact supplier about return/credit note' : '📋 Mark for write-off in books'}
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button onClick={() => dismiss(a.product_id)} className="text-[11px] text-muted-foreground hover:text-foreground transition-colors">
                      Dismiss
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
