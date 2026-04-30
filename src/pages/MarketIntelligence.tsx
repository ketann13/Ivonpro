import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, BellRing, ExternalLink, Globe2, Loader2, PackageSearch, RefreshCw, Send } from 'lucide-react';
import { toast } from 'sonner';
import { useInventory } from '@/context/InventoryContext';
import { callAI } from '@/lib/api';
import { buildMarketAlertMessage, getMatchedProducts, isHighPriorityMarketAlert } from '@/lib/marketIntelligence';
import type { MarketInsight, MarketIntelligenceResponse } from '@/types/ai';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const RISK_STYLE = {
  low: 'bg-success/10 text-success border-success/20',
  medium: 'bg-warning/10 text-warning border-warning/20',
  high: 'bg-destructive/10 text-destructive border-destructive/20',
};

function MarketInsightCard({ insight }: { insight: MarketInsight }) {
  const { products } = useInventory();
  const matched = getMatchedProducts(insight, products);
  const highPriority = isHighPriorityMarketAlert(insight, products);

  const copyAlert = async () => {
    const message = buildMarketAlertMessage(insight, products);
    await navigator.clipboard.writeText(message);
    toast.success('Signal Transmitted to Buffer');
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`stat-card p-8 space-y-8 relative overflow-hidden transition-all duration-500 border-white/5 ${highPriority ? 'ring-1 ring-destructive/30 shadow-[0_20px_50px_hsl(var(--destructive)/0.1)]' : 'hover:border-primary/20'}`}
    >
      {highPriority && (
        <div className="absolute top-0 right-0 p-8 opacity-10 animate-pulse">
          <AlertTriangle className="h-24 w-24 text-destructive" />
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 relative z-10">
        <div className="space-y-4 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <Badge className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full ${highPriority ? 'bg-destructive text-destructive-foreground' : RISK_STYLE[insight.risk_level]}`}>
              {highPriority ? 'High Disruptive Potential' : `Risk Profile: ${insight.risk_level}`}
            </Badge>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10">
              <div className="h-1.5 w-1.5 rounded-full bg-primary" />
              <span className="text-[10px] font-black uppercase tracking-tighter opacity-60">{Math.round(insight.confidence * 100)}% Confidence Pattern</span>
            </div>
          </div>
          
          <h3 className="text-2xl font-black tracking-tight leading-[1.1] group-hover:text-primary transition-colors">
            {insight.headline || insight.event}
          </h3>
          
          <div className="flex items-center gap-3 text-[10px] font-bold text-muted-foreground uppercase tracking-widest opacity-60">
            <Globe2 className="h-3 w-3" />
            <span>Source: {insight.source}</span>
            <span>•</span>
            <span>{insight.published_at ? new Date(insight.published_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Real-time Signal'}</span>
          </div>
        </div>

        <div className="flex gap-3 shrink-0">
          {insight.source_url && (
            <Button variant="outline" className="h-12 px-6 rounded-2xl glass-card border-white/10 hover:bg-white/5 font-black text-xs uppercase tracking-widest" asChild>
              <a href={insight.source_url} target="_blank" rel="noreferrer">
                <ExternalLink className="h-4 w-4 mr-2" /> Details
              </a>
            </Button>
          )}
          {highPriority && (
            <Button onClick={copyAlert} className="h-12 px-6 rounded-2xl bg-destructive text-destructive-foreground shadow-lg shadow-destructive/20 font-black text-xs uppercase tracking-widest hover:scale-105 transition-transform">
              <Send className="h-4 w-4 mr-2" /> Alert Team
            </Button>
          )}
        </div>
      </div>

      <div className="relative p-6 rounded-3xl bg-white/[0.03] border border-white/5 group">
        <p className="text-base font-medium leading-relaxed italic text-foreground/90">
          "{insight.impact_summary}"
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-white/2 border border-white/5 space-y-2 group hover:bg-white/5 transition-colors">
          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-60">Logistics Vector</p>
          <p className="text-sm font-bold leading-relaxed">{insight.supply_effect}</p>
        </div>
        <div className="p-6 rounded-2xl bg-white/2 border border-white/5 space-y-2 group hover:bg-white/5 transition-colors">
          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-60">Demand Trajectory</p>
          <p className="text-sm font-bold leading-relaxed">{insight.demand_shift}</p>
        </div>
      </div>

      <div className="p-6 rounded-[2rem] bg-primary/10 border border-primary/20 relative overflow-hidden">
        <div className="absolute -right-4 -bottom-4 opacity-5">
          <RefreshCw className="h-24 w-24" />
        </div>
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary mb-2">Prescriptive Strategy</p>
        <p className="text-lg font-black tracking-tight relative z-10">{insight.action}</p>
      </div>

      {matched.length > 0 && (
        <div className="pt-6 border-t border-white/5 space-y-4">
          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-60">Exposed Assets ({matched.length})</p>
          <div className="flex flex-wrap gap-2">
            {matched.map(product => (
              <div key={product.id} className={`px-4 py-2 rounded-xl border text-[11px] font-black tracking-tight ${highPriority ? 'bg-destructive/10 border-destructive/20 text-destructive' : 'bg-primary/5 border-primary/10 text-primary'}`}>
                {product.name} <span className="opacity-50 mx-1">•</span> Qty: {product.quantity}
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}

export default function MarketIntelligence() {
  const { products } = useInventory();
  const [data, setData] = useState<MarketIntelligenceResponse | null>(null);
  const [status, setStatus] = useState<'loading' | 'done' | 'error'>('loading');
  const [error, setError] = useState('');

  const load = async () => {
    setStatus('loading');
    setError('');
    try {
      const result = await callAI<MarketIntelligenceResponse>('ai/market-intelligence', {}, 'GET');
      setData(result);
      setStatus('done');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load market intelligence');
      setData(null);
      setStatus('error');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const highPriorityCount = useMemo(() => {
    return data?.insights.filter(insight => isHighPriorityMarketAlert(insight, products)).length ?? 0;
  }, [data, products]);

  return (
    <div className="space-y-6 max-w-5xl">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center shadow-inner relative group overflow-hidden">
            <div className="absolute inset-0 bg-primary/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
            <Globe2 className="h-7 w-7 text-primary relative z-10" />
          </div>
          <div>
            <h1 className="page-title text-4xl">Market Intel</h1>
            <p className="page-subtitle">Global economic signals mapped to inventory impact.</p>
          </div>
        </div>
        <Button variant="outline" onClick={load} disabled={status === 'loading'} className="gap-2 h-12 px-6 rounded-2xl glass-card border-primary/20 hover:bg-primary/5">
          {status === 'loading' ? <Loader2 className="h-5 w-5 animate-spin text-primary" /> : <RefreshCw className="h-5 w-5 text-primary" />}
          <span className="font-bold">Sync Signals</span>
        </Button>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {[
          { label: 'Signals Analyzed', value: data?.insights.length ?? 0, color: 'text-primary' },
          { label: 'High Priority', value: highPriorityCount, color: 'text-destructive' },
          { label: 'Intelligence TTL', value: `${data?.cache_ttl_hours ?? 6}h`, color: 'text-accent' },
        ].map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 + i * 0.1 }} className="stat-card border-white/5">
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">{stat.label}</p>
            <p className={`text-3xl font-black mt-2 tracking-tighter ${stat.color}`}>{stat.value}</p>
          </motion.div>
        ))}
      </div>

      {status === 'loading' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="stat-card flex flex-col items-center justify-center py-24 gap-6 border-primary/10">
          <div className="relative">
            <div className="absolute inset-0 bg-primary/20 rounded-full blur-2xl animate-pulse" />
            <Loader2 className="h-12 w-12 animate-spin text-primary relative z-10" />
          </div>
          <div className="text-center space-y-2">
            <p className="text-lg font-bold tracking-tight">Deciphering Global Markets</p>
            <p className="text-sm text-muted-foreground max-w-xs mx-auto">Mapping international news events to your specific inventory profiles...</p>
          </div>
        </motion.div>
      )}

      {status === 'error' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="stat-card flex items-start gap-4 text-destructive border-destructive/20 bg-destructive/5">
          <div className="h-10 w-10 rounded-xl bg-destructive/10 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <p className="font-bold text-lg leading-none">Intelligence Link Offline</p>
            <p className="text-sm mt-2 text-muted-foreground leading-relaxed">{error}</p>
            <div className="flex gap-4 mt-4">
              <code className="text-[10px] px-2 py-1 bg-background/50 rounded border border-destructive/10">NEWSAPI_AI_KEY check</code>
              <code className="text-[10px] px-2 py-1 bg-background/50 rounded border border-destructive/10">FastAPI Restart</code>
            </div>
          </div>
        </motion.div>
      )}

      {status === 'done' && data?.insights.length === 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="stat-card text-center py-20 border-white/5">
          <div className="h-16 w-16 bg-muted/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <PackageSearch className="h-8 w-8 text-muted-foreground/40" />
          </div>
          <p className="text-xl font-bold">Stable Market Conditions</p>
          <p className="text-sm text-muted-foreground mt-2 max-w-sm mx-auto">No significant disruptive signals detected for your current inventory categories.</p>
        </motion.div>
      )}

      <div className="space-y-6">
        {data?.insights.map((insight, index) => (
          <MarketInsightCard key={`${insight.event}-${index}`} insight={insight} />
        ))}
      </div>
    </div>
  );
}
