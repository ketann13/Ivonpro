import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Loader2, TrendingUp, Package, Wallet, Users, Gift, AlertCircle, Lightbulb, RefreshCw, ChevronUp, ChevronDown } from 'lucide-react';
import { useInventory } from '@/context/InventoryContext';
import { Button } from '@/components/ui/button';
import { callAI } from '@/lib/api';
import { prepareHealthSnapshotData } from '@/lib/aiData';
import type { HealthSnapshot as HealthSnapshotType, HealthSection } from '@/types/ai';

const CACHE_KEY = 'invenpro_health_v1';
const CACHE_TTL = 6 * 60 * 60 * 1000;

function getCached(): HealthSnapshotType | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const { data, ts } = JSON.parse(raw);
    if (Date.now() - ts > CACHE_TTL) { localStorage.removeItem(CACHE_KEY); return null; }
    return data;
  } catch { return null; }
}
function setCache(data: HealthSnapshotType) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ data, ts: Date.now() })); } catch { /* ignore */ }
}

const STATUS_STYLE = {
  good: 'text-success bg-success/10 border-success/20',
  warning: 'text-warning bg-warning/10 border-warning/20',
  critical: 'text-destructive bg-destructive/10 border-destructive/20',
};

const SECTION_ICONS = { revenue_health: TrendingUp, inventory_health: Package, cash_flow: Wallet, customer_base: Users };
const GRADE_GRADIENT = { A: 'from-success to-[hsl(160,60%,50%)]', B: 'from-primary to-[hsl(250,75%,60%)]', C: 'from-warning to-[hsl(25,95%,53%)]', D: 'from-destructive to-[hsl(350,80%,55%)]' };

function ScoreRing({ score }: { score: number }) {
  const r = 36;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  return (
    <div className="relative w-[90px] h-[90px] shrink-0">
      <svg width="90" height="90" className="-rotate-90">
        <circle cx="45" cy="45" r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth="7" />
        <circle cx="45" cy="45" r={r} fill="none" stroke="hsl(221,83%,53%)" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${dash} ${circ}`} className="transition-all duration-1000" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold">{score}</span>
      </div>
    </div>
  );
}

function SectionCard({ k, section }: { k: string; section: HealthSection }) {
  const Icon = SECTION_ICONS[k as keyof typeof SECTION_ICONS] || Package;
  return (
    <div className={`rounded-xl border p-3 space-y-1.5 ${STATUS_STYLE[section.status]}`}>
      <div className="flex items-center justify-between">
        <Icon className="h-3.5 w-3.5" />
        <span className="text-lg font-bold leading-none">{section.score}</span>
      </div>
      <p className="text-[11px] font-semibold leading-tight">{section.title}</p>
      <p className="text-[10px] leading-tight opacity-75 line-clamp-2">{section.insight}</p>
      <p className="text-[10px] leading-tight font-medium opacity-90 border-t border-current/10 pt-1.5 mt-1">{section.action}</p>
    </div>
  );
}

export default function HealthSnapshot() {
  const { products, orders } = useInventory();
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>(() => getCached() ? 'done' : 'idle');
  const [data, setData] = useState<HealthSnapshotType | null>(() => getCached());
  const [expanded, setExpanded] = useState(true);
  const [error, setError] = useState('');

  const analyze = useCallback(async () => {
    setStatus('loading');
    setError('');
    try {
      const payload = prepareHealthSnapshotData(products, orders);
      const result = await callAI<HealthSnapshotType>('ai/health-snapshot', payload);
      setData(result);
      setCache(result);
      setStatus('done');
      setExpanded(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'AI service unreachable. Start the backend with: cd backend && uvicorn main:app --reload');
      setStatus('error');
    }
  }, [products, orders]);

  return (
    <motion.div className="stat-card overflow-hidden" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, duration: 0.5 }}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="icon-box bg-primary/10">
            <Sparkles className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">AI Business Health</h3>
            <p className="text-[11px] text-muted-foreground">Powered by Gemini</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {data && status !== 'loading' && (
            <button onClick={() => setExpanded(e => !e)} className="text-muted-foreground hover:text-foreground transition-colors p-1">
              {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          )}
          <Button size="sm" onClick={analyze} disabled={status === 'loading'} className="gap-1.5 h-8 text-xs shadow-sm">
            {status === 'loading'
              ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
              : data ? <RefreshCw className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
            {status === 'loading' ? 'Analyzing…' : data ? 'Refresh' : 'Analyze Business'}
          </Button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* Loading */}
        {status === 'loading' && (
          <motion.div key="loading" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-6 flex flex-col items-center py-10 gap-3">
            <div className="relative">
              <Loader2 className="h-10 w-10 animate-spin text-primary/20" />
              <Sparkles className="h-4 w-4 text-primary absolute inset-0 m-auto" />
            </div>
            <p className="text-sm text-muted-foreground">Gemini is analyzing your business…</p>
          </motion.div>
        )}

        {/* Error */}
        {status === 'error' && (
          <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 flex items-start gap-2 text-sm text-destructive bg-destructive/10 px-3 py-2.5 rounded-lg">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </motion.div>
        )}

        {/* Results */}
        {data && expanded && status !== 'loading' && (
          <motion.div key="result" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-6 space-y-5 overflow-hidden">

            {/* Score + Summary */}
            <div className="flex items-start gap-5">
              <div className="flex flex-col items-center gap-1 shrink-0">
                <ScoreRing score={data.overall_score} />
                <span className={`text-xs font-bold bg-gradient-to-r ${GRADE_GRADIENT[data.overall_grade] ?? GRADE_GRADIENT.B} bg-clip-text text-transparent`}>
                  Grade {data.overall_grade}
                </span>
              </div>
              <div className="flex-1 min-w-0 space-y-3">
                <p className="text-sm leading-relaxed text-foreground">{data.summary}</p>
                {data.festival_readiness?.days_away != null && data.festival_readiness.days_away <= 45 && (
                  <div className="flex items-start gap-2 text-xs bg-warning/10 text-warning border border-warning/20 rounded-lg px-3 py-2">
                    <Gift className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                    <span><strong>{data.festival_readiness.upcoming_festival}</strong> in {data.festival_readiness.days_away} days — {data.festival_readiness.recommendation}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Section Scores */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {Object.entries(data.sections).map(([k, section]) => (
                <SectionCard key={k} k={k} section={section} />
              ))}
            </div>

            {/* Opportunities + Risks */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {(data.top_opportunities?.length ?? 0) > 0 && (
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Lightbulb className="h-3.5 w-3.5 text-warning" /> Opportunities
                  </p>
                  <div className="space-y-1.5">
                    {data.top_opportunities.map((o, i) => (
                      <div key={i} className="flex items-center justify-between text-xs bg-muted/50 rounded-lg px-3 py-2">
                        <span className="font-medium">{o.title}</span>
                        <span className="text-success font-semibold shrink-0 ml-2">{o.impact}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {(data.top_risks?.length ?? 0) > 0 && (
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <AlertCircle className="h-3.5 w-3.5 text-destructive" /> Risks
                  </p>
                  <div className="space-y-1.5">
                    {data.top_risks.map((r, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs bg-muted/50 rounded-lg px-3 py-2">
                        <span className={`mt-1 h-2 w-2 rounded-full shrink-0 ${r.severity === 'high' ? 'bg-destructive' : r.severity === 'medium' ? 'bg-warning' : 'bg-muted-foreground'}`} />
                        <div>
                          <span className="font-medium block">{r.title}</span>
                          <span className="text-muted-foreground">{r.description}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
