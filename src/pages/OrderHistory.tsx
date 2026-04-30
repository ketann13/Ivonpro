import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, FileText, FileDown } from 'lucide-react';
import { useInventory } from '@/context/InventoryContext';
import { formatINR } from '@/lib/currency';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function OrderHistory() {
  const { orders } = useInventory();
  const [typeFilter, setTypeFilter] = useState<'all' | 'sales' | 'purchase'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed' | 'cancelled'>('all');
  const [search, setSearch] = useState('');

  const filtered = orders.filter(o => {
    if (typeFilter !== 'all' && o.type !== typeFilter) return false;
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (search && !o.id.toLowerCase().includes(search.toLowerCase()) && !o.items.some(i => i.productName.toLowerCase().includes(search.toLowerCase()))) return false;
    return true;
  });

  const statusColor = (s: string) => {
    if (s === 'completed') return 'bg-success/15 text-success border-success/20';
    if (s === 'cancelled') return 'bg-destructive/15 text-destructive border-destructive/20';
    return 'bg-warning/15 text-warning border-warning/20';
  };

  const exportCSV = () => {
    const headers = ['Order ID', 'Type', 'Status', 'Items', 'Taxable', 'GST', 'Total', 'Customer/Supplier', 'Date'];
    const rows = filtered.map(o => [
      o.id, o.type, o.status,
      o.items.map(i => `${i.productName}(x${i.quantity})`).join('; '),
      o.gstBreakdown.taxableAmount, o.gstBreakdown.totalTax, o.totalAmount,
      o.customerName || o.supplierName || '-', o.createdAt,
    ]);
    const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'order-history.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 max-w-7xl pb-10">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center shadow-inner relative group overflow-hidden">
            <div className="absolute inset-0 bg-primary/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
            <FileText className="h-7 w-7 text-primary relative z-10" />
          </div>
          <div>
            <h1 className="page-title text-4xl">Order Archives</h1>
            <p className="page-subtitle">Historical audit trail of all business transactions.</p>
          </div>
        </div>
        <Button variant="outline" onClick={exportCSV} className="gap-2 h-12 px-6 rounded-2xl glass-card border-white/10 hover:bg-white/5 group">
          <FileDown className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
          <span className="font-bold text-muted-foreground group-hover:text-primary transition-colors">Export Report</span>
        </Button>
      </motion.div>

      <motion.div className="flex flex-col lg:flex-row gap-4 p-4 rounded-3xl glass-card border-white/5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
        <div className="relative flex-1 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <Input placeholder="Search signals, IDs, or assets..." value={search} onChange={e => setSearch(e.target.value)} className="pl-11 h-12 bg-white/5 border-white/10 rounded-2xl focus:ring-primary/20 text-sm font-medium" />
          {search && <button onClick={() => setSearch('')} className="absolute right-4 top-1/2 -translate-y-1/2 hover:bg-white/10 rounded-full p-1"><X className="h-3.5 w-3.5 text-muted-foreground" /></button>}
        </div>
        <div className="flex flex-wrap gap-3">
          <Select value={typeFilter} onValueChange={v => setTypeFilter(v as any)}>
            <SelectTrigger className="w-44 h-12 bg-white/5 border-white/10 rounded-2xl font-bold text-xs"><SelectValue /></SelectTrigger>
            <SelectContent className="glass-card border-white/10 rounded-2xl">
              <SelectItem value="all" className="font-bold">All Types</SelectItem>
              <SelectItem value="sales" className="font-bold">📤 Sales</SelectItem>
              <SelectItem value="purchase" className="font-bold">📥 Purchase</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={v => setStatusFilter(v as any)}>
            <SelectTrigger className="w-44 h-12 bg-white/5 border-white/10 rounded-2xl font-bold text-xs"><SelectValue /></SelectTrigger>
            <SelectContent className="glass-card border-white/10 rounded-2xl">
              <SelectItem value="all" className="font-bold">All Status</SelectItem>
              <SelectItem value="pending" className="font-bold">⌛ Pending</SelectItem>
              <SelectItem value="completed" className="font-bold">✅ Completed</SelectItem>
              <SelectItem value="cancelled" className="font-bold">❌ Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </motion.div>

      <motion.div className="stat-card overflow-hidden border-white/5" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-white/5 bg-white/2">
                <TableHead className="py-5 font-black text-[10px] uppercase tracking-widest px-6">Signal ID</TableHead>
                <TableHead className="py-5 font-black text-[10px] uppercase tracking-widest">Classification</TableHead>
                <TableHead className="py-5 font-black text-[10px] uppercase tracking-widest">Entity</TableHead>
                <TableHead className="py-5 font-black text-[10px] uppercase tracking-widest text-right">Taxable</TableHead>
                <TableHead className="py-5 font-black text-[10px] uppercase tracking-widest text-right">GST Total</TableHead>
                <TableHead className="py-5 font-black text-[10px] uppercase tracking-widest text-right">Grand Total</TableHead>
                <TableHead className="py-5 font-black text-[10px] uppercase tracking-widest text-center">Status</TableHead>
                <TableHead className="py-5 font-black text-[10px] uppercase tracking-widest px-6 text-right">Timestamp</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence mode="popLayout">
                {filtered.map((o, i) => (
                  <motion.tr key={o.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }} className="group border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                    <TableCell className="py-5 px-6">
                      <span className="font-black text-[11px] tracking-widest text-muted-foreground bg-white/5 px-2 py-1 rounded border border-white/5 group-hover:border-primary/20 transition-colors">
                        {o.id.split('-')[0]}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-[9px] uppercase font-black tracking-widest ${o.type === 'sales' ? 'border-accent/30 text-accent bg-accent/5' : 'border-primary/30 text-primary bg-primary/5'}`}>
                        {o.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm font-bold truncate max-w-[150px]">{o.customerName || o.supplierName || 'Anonymous'}</p>
                    </TableCell>
                    <TableCell className="text-right tabular-nums font-medium text-sm">{formatINR(o.gstBreakdown.taxableAmount)}</TableCell>
                    <TableCell className="text-right">
                      <p className="text-sm font-bold tabular-nums">{formatINR(o.gstBreakdown.totalTax)}</p>
                      <p className="text-[9px] font-black text-muted-foreground opacity-50 uppercase tracking-tighter">{o.isInterState ? 'IGST 100%' : 'CGST/SGST 50/50'}</p>
                    </TableCell>
                    <TableCell className="text-right px-4">
                      <span className="font-black text-sm tracking-tight">{formatINR(o.totalAmount)}</span>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className={`text-[9px] font-black uppercase tracking-widest ${statusColor(o.status)}`}>
                        {o.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-5 px-6 text-right">
                      <p className="text-xs font-bold">{o.createdAt.split(' ')[0]}</p>
                      <p className="text-[10px] text-muted-foreground opacity-60 font-medium">{o.createdAt.split(' ')[1]}</p>
                    </TableCell>
                  </motion.tr>
                ))}
              </AnimatePresence>
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="py-24 text-center">
                    <div className="flex flex-col items-center">
                      <div className="h-20 w-20 rounded-full bg-muted/20 flex items-center justify-center mb-6">
                        <FileText className="h-10 w-10 text-muted-foreground/30" />
                      </div>
                      <p className="text-xl font-bold tracking-tight">Archives empty</p>
                      <p className="text-sm text-muted-foreground mt-2 max-w-xs mx-auto">Try broadening your filter parameters to see more records.</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </motion.div>
    </div>
  );
}
