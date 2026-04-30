import { motion } from 'framer-motion';
import { Package, ShoppingCart, AlertTriangle, TrendingDown, IndianRupee, Boxes, TrendingUp, Receipt } from 'lucide-react';
import { useInventory } from '@/context/InventoryContext';
import { formatINR } from '@/lib/currency';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Badge } from '@/components/ui/badge';
import HealthSnapshot from '@/components/ai/HealthSnapshot';

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 20, scale: 0.95 }, show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring" as const, stiffness: 300, damping: 24 } } };

export default function Dashboard() {
  const { products, orders, alerts } = useInventory();

  const totalValue = products.reduce((s, p) => s + p.price * p.quantity, 0);
  const totalItems = products.reduce((s, p) => s + p.quantity, 0);
  const pendingOrders = orders.filter(o => o.status === 'pending').length;
  const activeAlerts = alerts.filter(a => !a.dismissed).length;
  
  const salesOrders = orders.filter(o => o.type === 'sales');
  const totalRevenue = salesOrders.reduce((s, o) => s + o.gstBreakdown.taxableAmount, 0);
  const totalCost = salesOrders.flatMap(o => o.items).reduce((s, i) => s + i.costPrice * i.quantity, 0);
  const totalProfit = totalRevenue - totalCost;
  const totalGST = orders.reduce((s, o) => s + o.gstBreakdown.totalTax, 0);

  const categoryData = products.reduce((acc, p) => {
    const existing = acc.find(c => c.name === p.category);
    if (existing) { existing.value += p.quantity; } else { acc.push({ name: p.category, value: p.quantity }); }
    return acc;
  }, [] as { name: string; value: number }[]);

  const topProducts = [...products].sort((a, b) => b.quantity * b.price - a.quantity * a.price).slice(0, 5).map(p => ({
    name: p.name.length > 12 ? p.name.slice(0, 12) + '…' : p.name,
    value: Math.round(p.quantity * p.price),
  }));

  const COLORS = ['hsl(221,83%,53%)', 'hsl(162,63%,41%)', 'hsl(38,92%,50%)', 'hsl(0,72%,51%)', 'hsl(250,75%,60%)'];

  const stats = [
    { label: 'Total Products', value: String(products.length), icon: Package, color: 'hsl(var(--primary))', bg: 'bg-primary/10' },
    { label: 'Inventory Value', value: formatINR(totalValue), icon: IndianRupee, color: 'hsl(190, 90%, 50%)', bg: 'bg-accent/10' },
    { label: 'Total Profit', value: formatINR(totalProfit), icon: TrendingUp, color: 'hsl(142, 76%, 36%)', bg: 'bg-success/10' },
    { label: 'GST Collected', value: formatINR(totalGST), icon: Receipt, color: 'hsl(35, 92%, 50%)', bg: 'bg-warning/10' },
    { label: 'Active Alerts', value: String(activeAlerts), icon: AlertTriangle, color: 'hsl(0, 84%, 60%)', bg: 'bg-destructive/10' },
  ];

  const lowStockProducts = products.filter(p => p.quantity <= p.reorderLevel).slice(0, 5);

  const tooltipStyle = { 
    borderRadius: '16px', 
    border: '1px solid hsla(var(--border), 0.1)', 
    boxShadow: '0 20px 40px -10px rgba(0,0,0,0.3)', 
    backgroundColor: 'hsla(var(--card), 0.7)',
    backdropFilter: 'blur(20px)',
    padding: '12px'
  };

  return (
    <div className="space-y-10 max-w-7xl mx-auto pb-10">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: "easeOut" }}>
        <h1 className="page-title text-4xl lg:text-5xl">Dashboard</h1>
        <p className="page-subtitle text-base mt-2 opacity-70">Strategic overview of your intelligent inventory ecosystem.</p>
      </motion.div>

      <HealthSnapshot />

      <motion.div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5" variants={container} initial="hidden" animate="show">
        {stats.map((s, idx) => (
          <motion.div key={s.label} className="stat-card group p-6 border-white/5" variants={item}>
            <div className="absolute -right-4 -top-4 p-3 opacity-[0.03] group-hover:opacity-[0.08] transition-all duration-700 group-hover:scale-125 group-hover:rotate-12">
              <s.icon className="h-32 w-32" />
            </div>
            
            <div className="flex items-center justify-between mb-6 relative z-10">
              <div className={`h-12 w-12 rounded-2xl ${s.bg} flex items-center justify-center shadow-inner transition-all duration-500 group-hover:scale-110 group-hover:shadow-[0_0_20px_hsl(var(--primary)/0.2)]`} style={{ color: s.color }}>
                <s.icon className="h-6 w-6" />
              </div>
              <Badge variant="outline" className="text-[9px] font-black uppercase tracking-widest border-primary/10 bg-primary/5 text-primary/80">LIVE</Badge>
            </div>
            
            <div className="space-y-1 relative z-10">
              <span className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] opacity-60 group-hover:opacity-100 transition-opacity">{s.label}</span>
              <motion.div 
                className="text-2xl font-black tracking-tighter text-foreground" 
                initial={{ opacity: 0, x: -10 }} 
                animate={{ opacity: 1, x: 0 }} 
                transition={{ delay: 0.5 + idx * 0.1 }}
              >
                {s.value}
              </motion.div>
            </div>
            
            <div className="mt-6 h-1 w-full bg-foreground/5 rounded-full overflow-hidden relative z-10">
              <motion.div 
                className="h-full rounded-full" 
                style={{ backgroundColor: s.color }}
                initial={{ width: 0 }} 
                animate={{ width: `${60 + Math.random() * 30}%` }} 
                transition={{ duration: 1.5, delay: 0.8 + idx * 0.1, ease: "circOut" }}
              />
            </div>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <motion.div className="stat-card border-white/5" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4, duration: 0.7 }}>
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-lg font-bold tracking-tight">Top Performance</h3>
              <p className="text-xs text-muted-foreground">Product valuation analysis</p>
            </div>
            <Badge variant="secondary" className="px-3 py-1 bg-muted/50 text-[10px] font-black uppercase tracking-widest">INR Units</Badge>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={topProducts} barCategoryGap="25%">
              <XAxis dataKey="name" tick={{ fontSize: 10, fontWeight: 700, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fontWeight: 700, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <Tooltip 
                cursor={{ fill: 'hsl(var(--primary)/0.05)', radius: 12 }}
                formatter={(v: number) => [formatINR(v), 'Valuation']} 
                contentStyle={tooltipStyle} 
              />
              <defs>
                <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--primary))" />
                  <stop offset="100%" stopColor="hsl(190, 90%, 50%)" />
                </linearGradient>
              </defs>
              <Bar dataKey="value" fill="url(#barGradient)" radius={[10, 10, 10, 10]} animationDuration={2000} animationEasing="ease-out" />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div className="stat-card border-white/5" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5, duration: 0.7 }}>
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-lg font-bold tracking-tight">Category Distribution</h3>
              <p className="text-xs text-muted-foreground">Global stock split</p>
            </div>
            <Badge variant="secondary" className="px-3 py-1 bg-muted/50 text-[10px] font-black uppercase tracking-widest">Units</Badge>
          </div>
          <div className="flex flex-col md:flex-row items-center justify-around gap-6">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="50%" innerRadius={65} outerRadius={95} paddingAngle={8} dataKey="value" stroke="none">
                  {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} className="outline-none hover:opacity-80 transition-opacity" />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-col gap-3 min-w-[160px]">
              {categoryData.map((c, i) => (
                <motion.div key={c.name} className="flex items-center gap-3 text-xs font-bold p-2 rounded-xl hover:bg-white/5 transition-colors" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.8 + i * 0.1 }}>
                  <div className="h-3 w-3 rounded-full shadow-lg shadow-black/20" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                  <div className="flex-1">
                    <span className="opacity-70">{c.name}</span>
                    <span className="float-right font-black">{c.value}</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {lowStockProducts.length > 0 && (
        <motion.div className="stat-card border-destructive/10" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.8 }}>
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-destructive/10 flex items-center justify-center animate-float">
                <TrendingDown className="h-6 w-6 text-destructive" />
              </div>
              <div>
                <h3 className="text-lg font-bold tracking-tight">Critical Stock Alerts</h3>
                <p className="text-xs text-muted-foreground">Immediate action required for these items</p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {lowStockProducts.map((p, i) => (
              <motion.div key={p.id} className="group flex items-center justify-between p-4 rounded-2xl bg-muted/30 border border-white/5 hover:border-destructive/30 transition-all duration-300" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.8 + i * 0.08 }}>
                <div className="flex items-center gap-4">
                  <div className={`h-3 w-3 rounded-full ${p.quantity === 0 ? 'bg-destructive animate-ping' : 'bg-warning shadow-[0_0_10px_hsl(var(--warning)/0.5)]'}`} />
                  <div>
                    <span className="text-sm font-bold block leading-none">{p.name}</span>
                    <span className="text-[10px] text-muted-foreground font-black uppercase tracking-widest mt-1 block opacity-50">{p.sku}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-3">
                    <span className={`text-xl font-black ${p.quantity === 0 ? 'text-destructive' : 'text-warning'}`}>
                      {p.quantity}
                    </span>
                    <span className="text-[10px] font-bold opacity-40">/ {p.reorderLevel}</span>
                  </div>
                  <div className="w-24 h-1 rounded-full bg-foreground/5 mt-2 overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full ${p.quantity === 0 ? 'bg-destructive' : 'bg-warning'}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((p.quantity / p.reorderLevel) * 100, 100)}%` }}
                      transition={{ delay: 1 + i * 0.1, duration: 1, ease: "circOut" }}
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
