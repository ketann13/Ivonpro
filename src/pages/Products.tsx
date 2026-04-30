import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Pencil, Trash2, Search, X, Package, FileDown, AlertTriangle } from 'lucide-react';
import ReorderEngine from '@/components/ai/ReorderEngine';
import { useInventory } from '@/context/InventoryContext';
import { Product } from '@/types/inventory';
import { formatINR } from '@/lib/currency';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const emptyForm = { name: '', sku: '', category: '', price: 0, costPrice: 0, quantity: 0, reorderLevel: 10, supplier: '', gstRate: 18, hsnCode: '' };

const GST_RATES = [0, 5, 12, 18, 28];

export default function Products() {
  const { products, addProduct, updateProduct, deleteProduct } = useInventory();
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<keyof Product>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const filtered = products
    .filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase()) || p.category.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      const av = a[sortKey], bv = b[sortKey];
      const cmp = typeof av === 'string' ? av.localeCompare(bv as string) : (av as number) - (bv as number);
      return sortDir === 'asc' ? cmp : -cmp;
    });

  const toggleSort = (key: keyof Product) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  const openAdd = () => { setEditId(null); setForm(emptyForm); setDialogOpen(true); };
  const openEdit = (p: Product) => {
    setEditId(p.id);
    setForm({ name: p.name, sku: p.sku, category: p.category, price: p.price, costPrice: p.costPrice, quantity: p.quantity, reorderLevel: p.reorderLevel, supplier: p.supplier, gstRate: p.gstRate, hsnCode: p.hsnCode || '' });
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (!form.name || !form.sku) return;
    if (editId) updateProduct(editId, form);
    else addProduct(form);
    setDialogOpen(false);
  };

  const exportCSV = () => {
    const headers = ['Name', 'SKU', 'Category', 'Price', 'Cost Price', 'Quantity', 'Reorder Level', 'GST Rate', 'HSN Code', 'Supplier'];
    const rows = filtered.map(p => [p.name, p.sku, p.category, p.price, p.costPrice, p.quantity, p.reorderLevel, `${p.gstRate}%`, p.hsnCode || '', p.supplier]);
    const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'products.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const stockBadge = (p: Product) => {
    if (p.quantity === 0) return <Badge variant="destructive" className="text-[10px] px-2.5 py-0.5">Out of Stock</Badge>;
    if (p.quantity <= p.reorderLevel) return <Badge className="bg-warning/15 text-warning border-warning/20 text-[10px] px-2.5 py-0.5">Low Stock</Badge>;
    return <Badge className="bg-success/15 text-success border-success/20 text-[10px] px-2.5 py-0.5">In Stock</Badge>;
  };

  const profitMargin = (p: Product) => {
    if (p.costPrice === 0) return 0;
    return ((p.price - p.costPrice) / p.price * 100);
  };

  const SortIcon = ({ k }: { k: keyof Product }) => sortKey === k ? <span className="ml-1 text-[10px] text-primary">{sortDir === 'asc' ? '▲' : '▼'}</span> : null;

  return (
    <div className="space-y-8 max-w-7xl pb-10">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center shadow-inner relative group overflow-hidden">
            <div className="absolute inset-0 bg-primary/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
            <Package className="h-7 w-7 text-primary relative z-10" />
          </div>
          <div>
            <h1 className="page-title text-4xl">Inventory</h1>
            <p className="page-subtitle">Manage and monitor your product catalog with precision.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <ReorderEngine />
          <Button variant="outline" onClick={exportCSV} className="gap-2 h-12 px-6 rounded-2xl glass-card border-white/10 hover:bg-white/5">
            <FileDown className="h-5 w-5 text-muted-foreground" />
            <span className="font-semibold text-muted-foreground">Export</span>
          </Button>
          <Button onClick={openAdd} className="gap-2 h-12 px-8 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_20px_hsl(var(--primary)/0.3)] transition-all hover:scale-[1.02] active:scale-[0.98]">
            <Plus className="h-5 w-5" />
            <span className="font-bold tracking-tight">Add Product</span>
          </Button>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: 'Total Products', value: products.length, icon: Package, color: 'text-primary', bg: 'bg-primary/10' },
          { label: 'Inventory Value', value: formatINR(products.reduce((s, p) => s + p.price * p.quantity, 0)), icon: Search, color: 'text-accent', bg: 'bg-accent/10' },
          { label: 'Out of Stock', value: products.filter(p => p.quantity === 0).length, icon: X, color: 'text-destructive', bg: 'bg-destructive/10' },
          { label: 'Low Stock', value: products.filter(p => p.quantity > 0 && p.quantity <= p.reorderLevel).length, icon: AlertTriangle, color: 'text-warning', bg: 'bg-warning/10' },
        ].map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 + i * 0.1 }} className="stat-card p-6 flex items-center gap-5 group border-white/5">
            <div className={`h-12 w-12 rounded-2xl ${stat.bg} flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-500`}>
              <stat.icon className={`h-6 w-6 ${stat.color}`} />
            </div>
            <div>
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">{stat.label}</p>
              <p className="text-2xl font-black mt-1 tracking-tighter">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div className="flex flex-col sm:flex-row gap-4 items-center justify-between glass-card p-4 rounded-3xl border-white/5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
        <div className="relative w-full sm:w-96 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <Input placeholder="Filter by name, SKU, or category..." value={search} onChange={e => setSearch(e.target.value)} className="pl-11 h-12 bg-white/5 border-white/10 rounded-2xl focus:ring-primary/20 focus:border-primary/30 transition-all text-sm font-medium" />
          {search && <button onClick={() => setSearch('')} className="absolute right-4 top-1/2 -translate-y-1/2 hover:bg-white/10 rounded-full p-1 transition-colors"><X className="h-3.5 w-3.5 text-muted-foreground" /></button>}
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <span className="text-xs text-muted-foreground font-medium px-2">Showing {filtered.length} items</span>
        </div>
      </motion.div>

      <motion.div className="stat-card overflow-hidden border-white/5" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-white/5 bg-white/2 hover:bg-white/2">
                <TableHead className="py-5 font-black text-[10px] uppercase tracking-widest cursor-pointer hover:text-primary transition-colors" onClick={() => toggleSort('name')}>Product Detail <SortIcon k="name" /></TableHead>
                <TableHead className="py-5 font-black text-[10px] uppercase tracking-widest cursor-pointer hover:text-primary transition-colors" onClick={() => toggleSort('sku')}>SKU <SortIcon k="sku" /></TableHead>
                <TableHead className="py-5 font-black text-[10px] uppercase tracking-widest">Category</TableHead>
                <TableHead className="py-5 font-black text-[10px] uppercase tracking-widest text-right cursor-pointer hover:text-primary transition-colors" onClick={() => toggleSort('price')}>Pricing <SortIcon k="price" /></TableHead>
                <TableHead className="py-5 font-black text-[10px] uppercase tracking-widest text-center">Profitability</TableHead>
                <TableHead className="py-5 font-black text-[10px] uppercase tracking-widest text-right cursor-pointer hover:text-primary transition-colors" onClick={() => toggleSort('quantity')}>Inventory <SortIcon k="quantity" /></TableHead>
                <TableHead className="py-5 font-black text-[10px] uppercase tracking-widest text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence mode="popLayout">
                {filtered.map((p, i) => (
                  <motion.tr key={p.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.3, delay: i * 0.02 }} className="group border-b border-white/5 hover:bg-white/[0.02] transition-colors relative">
                    <TableCell className="py-5">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center group-hover:scale-110 transition-transform shadow-sm">
                          <Package className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-bold text-sm tracking-tight">{p.name}</p>
                          <p className="text-[10px] text-muted-foreground font-black uppercase tracking-wider opacity-60">HSN: {p.hsnCode || 'N/A'}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-[11px] font-black tracking-widest text-muted-foreground px-2 py-1 bg-white/5 rounded-md border border-white/5 group-hover:border-primary/20 transition-colors">
                        {p.sku}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px] font-bold py-0.5 px-2.5 rounded-full border-primary/20 bg-primary/5 text-primary tracking-wide">
                        {p.category}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <p className="font-black text-sm">{formatINR(p.price)}</p>
                      <p className="text-[10px] text-muted-foreground font-medium italic">Cost: {formatINR(p.costPrice)}</p>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-center gap-1.5">
                        <div className="flex items-center gap-2">
                          <span className={`text-[11px] font-black ${profitMargin(p) > 30 ? 'text-success' : profitMargin(p) > 15 ? 'text-warning' : 'text-destructive'}`}>
                            {profitMargin(p).toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-16 h-1 rounded-full bg-white/5 overflow-hidden">
                          <motion.div className={`h-full rounded-full ${profitMargin(p) > 30 ? 'bg-success shadow-[0_0_10px_hsl(var(--success)/0.5)]' : profitMargin(p) > 15 ? 'bg-warning' : 'bg-destructive'}`} initial={{ width: 0 }} animate={{ width: `${Math.min(profitMargin(p), 100)}%` }} transition={{ duration: 1 }} />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-col items-end gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`text-sm font-black ${p.quantity === 0 ? 'text-destructive' : p.quantity <= p.reorderLevel ? 'text-warning' : 'text-primary'}`}>
                            {p.quantity}
                          </span>
                          <span className="text-[10px] text-muted-foreground opacity-50">/ {p.reorderLevel}</span>
                        </div>
                        {stockBadge(p)}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0">
                        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl hover:bg-primary/10 hover:text-primary transition-all shadow-sm" onClick={() => openEdit(p)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl hover:bg-destructive/10 hover:text-destructive transition-all shadow-sm" onClick={() => deleteProduct(p.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </motion.tr>
                ))}
              </AnimatePresence>
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-24 text-center">
                    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center">
                      <div className="h-20 w-20 rounded-full bg-muted/20 flex items-center justify-center mb-6">
                        <Package className="h-10 w-10 text-muted-foreground/30" />
                      </div>
                      <p className="text-xl font-bold tracking-tight">No products found</p>
                      <p className="text-sm text-muted-foreground mt-2 max-w-xs mx-auto">Try adjusting your search criteria or add a new item to your collection.</p>
                      <Button onClick={openAdd} variant="link" className="mt-4 text-primary font-bold">Add your first product</Button>
                    </motion.div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </motion.div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-xl glass-card border-white/10 p-0 overflow-hidden rounded-[32px]">
          <div className="bg-gradient-to-br from-primary/20 via-transparent to-transparent p-8 pb-4">
            <DialogHeader>
              <div className="flex items-center gap-4 mb-2">
                <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <Package className="h-6 w-6 text-primary" />
                </div>
                <DialogTitle className="text-2xl font-black tracking-tight">{editId ? 'Modify Inventory' : 'New Product Signal'}</DialogTitle>
              </div>
              <p className="text-sm text-muted-foreground ml-16">Enter the technical details for this inventory asset.</p>
            </DialogHeader>
          </div>

          <div className="p-8 pt-4 space-y-6">
            <div className="grid grid-cols-2 gap-5">
              <div className="space-y-2.5"><Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Asset Name</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Premium Wireless Mouse" className="h-12 rounded-2xl bg-white/5 border-white/10" /></div>
              <div className="space-y-2.5"><Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Universal SKU</Label><Input value={form.sku} onChange={e => setForm({ ...form, sku: e.target.value })} placeholder="WM-X-900" className="h-12 rounded-2xl bg-white/5 border-white/10 font-mono" /></div>
            </div>

            <div className="grid grid-cols-2 gap-5">
              <div className="space-y-2.5"><Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Classification</Label><Input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="Electronics / Lifestyle" className="h-12 rounded-2xl bg-white/5 border-white/10" /></div>
              <div className="space-y-2.5"><Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Primary Supplier</Label><Input value={form.supplier} onChange={e => setForm({ ...form, supplier: e.target.value })} placeholder="Global Tech Ltd" className="h-12 rounded-2xl bg-white/5 border-white/10" /></div>
            </div>

            <div className="grid grid-cols-3 gap-5">
              <div className="space-y-2.5"><Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Selling Price (₹)</Label><Input type="number" value={form.price} onChange={e => setForm({ ...form, price: +e.target.value })} className="h-12 rounded-2xl bg-white/5 border-white/10 font-bold" /></div>
              <div className="space-y-2.5"><Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Landing Cost (₹)</Label><Input type="number" value={form.costPrice} onChange={e => setForm({ ...form, costPrice: +e.target.value })} className="h-12 rounded-2xl bg-white/5 border-white/10 font-bold" /></div>
              <div className="space-y-2.5">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Tax Regime</Label>
                <Select value={String(form.gstRate)} onValueChange={v => setForm({ ...form, gstRate: +v })}>
                  <SelectTrigger className="h-12 rounded-2xl bg-white/5 border-white/10 font-bold"><SelectValue /></SelectTrigger>
                  <SelectContent className="glass-card border-white/10 rounded-2xl">{GST_RATES.map(r => <SelectItem key={r} value={String(r)}>{r}% GST</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-5">
              <div className="space-y-2.5"><Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Initial Stock</Label><Input type="number" value={form.quantity} onChange={e => setForm({ ...form, quantity: +e.target.value })} className="h-12 rounded-2xl bg-white/5 border-white/10" /></div>
              <div className="space-y-2.5"><Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Reorder Point</Label><Input type="number" value={form.reorderLevel} onChange={e => setForm({ ...form, reorderLevel: +e.target.value })} className="h-12 rounded-2xl bg-white/5 border-white/10" /></div>
              <div className="space-y-2.5"><Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">HSN Code</Label><Input value={form.hsnCode} onChange={e => setForm({ ...form, hsnCode: e.target.value })} placeholder="8471" className="h-12 rounded-2xl bg-white/5 border-white/10 font-mono" /></div>
            </div>

            <Button onClick={handleSave} className="w-full h-14 rounded-2xl bg-primary text-primary-foreground font-black text-lg tracking-tight shadow-[0_10px_30px_hsl(var(--primary)/0.2)] hover:scale-[1.01] active:scale-[0.99] transition-all">
              {editId ? 'Commit Changes' : 'Initialize Asset'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
