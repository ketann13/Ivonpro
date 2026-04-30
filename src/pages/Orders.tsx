import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, ShoppingCart, ArrowRight, Receipt } from 'lucide-react';
import { useInventory } from '@/context/InventoryContext';
import { OrderItem } from '@/types/inventory';
import { formatINR } from '@/lib/currency';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';

export default function Orders() {
  const { products, orders, createOrder, updateOrderStatus, suppliers, customers, calcGST } = useInventory();
  const [orderType, setOrderType] = useState<'sales' | 'purchase'>('sales');
  const [items, setItems] = useState<OrderItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState('');
  const [isInterState, setIsInterState] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [selectedSupplier, setSelectedSupplier] = useState('');

  const addItem = () => {
    const p = products.find(x => x.id === selectedProduct);
    if (!p) return;
    if (items.find(i => i.productId === p.id)) { toast.error('Product already added'); return; }
    setItems([...items, {
      productId: p.id, productName: p.name, quantity: qty,
      unitPrice: orderType === 'purchase' ? p.costPrice : p.price,
      costPrice: p.costPrice, gstRate: p.gstRate, hsnCode: p.hsnCode,
    }]);
    setSelectedProduct(''); setQty(1);
  };

  const removeItem = (pid: string) => setItems(items.filter(i => i.productId !== pid));
  const gst = calcGST(items, isInterState);

  const submitOrder = () => {
    if (items.length === 0) { toast.error('Add at least one product'); return; }
    const customer = customers.find(c => c.id === selectedCustomer);
    const supplier = suppliers.find(s => s.id === selectedSupplier);
    createOrder({
      type: orderType, status: 'pending', items, notes, isInterState, gstBreakdown: gst,
      customerId: customer?.id, customerName: customer?.name,
      supplierId: supplier?.id, supplierName: supplier?.name,
    });
    setItems([]); setNotes(''); setSelectedCustomer(''); setSelectedSupplier('');
    toast.success('Order created successfully! 🎉');
  };

  const pendingOrders = orders.filter(o => o.status === 'pending');

  return (
    <div className="space-y-8 max-w-7xl pb-10">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center shadow-inner relative group overflow-hidden">
            <div className="absolute inset-0 bg-primary/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
            <ShoppingCart className="h-7 w-7 text-primary relative z-10" />
          </div>
          <div>
            <h1 className="page-title text-4xl">Order Flow</h1>
            <p className="page-subtitle">Execute sales and procurement with precision GST mapping.</p>
          </div>
        </div>
        <div className="flex bg-white/5 p-1.5 rounded-2xl border border-white/10 glass-card">
          <button onClick={() => setOrderType('sales')} className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-black transition-all duration-500 ${orderType === 'sales' ? 'bg-primary text-primary-foreground shadow-lg' : 'text-muted-foreground hover:bg-white/5'}`}>
            <ArrowRight className={`h-4 w-4 transition-transform duration-500 ${orderType === 'sales' ? 'rotate-0' : 'rotate-180'}`} />
            Sales
          </button>
          <button onClick={() => setOrderType('purchase')} className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-black transition-all duration-500 ${orderType === 'purchase' ? 'bg-primary text-primary-foreground shadow-lg' : 'text-muted-foreground hover:bg-white/5'}`}>
            <ArrowRight className={`h-4 w-4 transition-transform duration-500 ${orderType === 'purchase' ? 'rotate-180' : 'rotate-0'}`} />
            Purchase
          </button>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <motion.div className="lg:col-span-2 space-y-6" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
          <div className="stat-card p-8 space-y-8 border-white/5 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-5">
              <Receipt className="h-32 w-32" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">
                  {orderType === 'sales' ? 'Recipient Entity' : 'Source Entity'}
                </Label>
                {orderType === 'sales' ? (
                  <Select value={selectedCustomer} onValueChange={setSelectedCustomer}>
                    <SelectTrigger className="h-14 rounded-2xl bg-white/5 border-white/10 font-bold text-base focus:ring-primary/20">
                      <SelectValue placeholder="Select Customer" />
                    </SelectTrigger>
                    <SelectContent className="glass-card border-white/10 rounded-2xl">
                      {customers.map(c => (
                        <SelectItem key={c.id} value={c.id} className="py-3 px-4 focus:bg-primary/10">
                          <div className="flex flex-col">
                            <span className="font-bold">{c.name}</span>
                            <span className="text-[10px] opacity-60 uppercase tracking-tighter">GSTIN: {c.gstin || 'UNREGISTERED'}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Select value={selectedSupplier} onValueChange={setSelectedSupplier}>
                    <SelectTrigger className="h-14 rounded-2xl bg-white/5 border-white/10 font-bold text-base">
                      <SelectValue placeholder="Select Supplier" />
                    </SelectTrigger>
                    <SelectContent className="glass-card border-white/10 rounded-2xl">
                      {suppliers.map(s => <SelectItem key={s.id} value={s.id} className="py-3 px-4 font-bold">{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
              </div>

              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Tax Configuration</Label>
                <div className="flex items-center justify-between h-14 px-6 rounded-2xl bg-white/5 border border-white/10">
                  <span className="text-sm font-bold">{isInterState ? 'IGST (Inter-State)' : 'CGST + SGST (Local)'}</span>
                  <Switch checked={isInterState} onCheckedChange={setIsInterState} className="data-[state=checked]:bg-primary" />
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-6 border-t border-white/5">
              <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Asset Line Items</Label>
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                    <SelectTrigger className="h-14 rounded-2xl bg-white/5 border-white/10 font-bold">
                      <SelectValue placeholder="Identify Inventory Asset" />
                    </SelectTrigger>
                    <SelectContent className="glass-card border-white/10 rounded-2xl">
                      {products.map(p => (
                        <SelectItem key={p.id} value={p.id} className="py-3 px-4 focus:bg-primary/10">
                          <div className="flex justify-between items-center w-full min-w-[300px]">
                            <span className="font-bold">{p.name}</span>
                            <Badge variant="secondary" className="text-[10px] bg-white/10">{p.quantity} In Stock</Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="w-full md:w-32">
                  <Input type="number" min={1} value={qty} onChange={e => setQty(+e.target.value)} className="h-14 rounded-2xl bg-white/5 border-white/10 text-center font-black text-lg" />
                </div>
                <Button onClick={addItem} className="h-14 w-14 rounded-2xl bg-primary text-primary-foreground shadow-lg hover:scale-105 transition-all shrink-0">
                  <Plus className="h-6 w-6" />
                </Button>
              </div>
            </div>

            <AnimatePresence mode="popLayout">
              {items.length > 0 && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} className="pt-6">
                  <div className="rounded-2xl border border-white/5 overflow-hidden">
                    <Table>
                      <TableHeader className="bg-white/2">
                        <TableRow className="border-b border-white/5 hover:bg-white/2">
                          <TableHead className="py-4 font-black text-[10px] uppercase tracking-widest px-6">Description</TableHead>
                          <TableHead className="py-4 font-black text-[10px] uppercase tracking-widest text-right">Qty</TableHead>
                          <TableHead className="py-4 font-black text-[10px] uppercase tracking-widest text-right">Unit Price</TableHead>
                          <TableHead className="py-4 font-black text-[10px] uppercase tracking-widest text-center">GST</TableHead>
                          <TableHead className="py-4 font-black text-[10px] uppercase tracking-widest text-right px-6">Subtotal</TableHead>
                          <TableHead className="w-10"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {items.map((i, idx) => (
                          <motion.tr key={i.productId} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.05 }} className="group border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                            <TableCell className="py-5 px-6 font-bold">{i.productName}</TableCell>
                            <TableCell className="text-right tabular-nums font-medium">{i.quantity}</TableCell>
                            <TableCell className="text-right tabular-nums font-medium">{formatINR(i.unitPrice)}</TableCell>
                            <TableCell className="text-center">
                              <Badge variant="outline" className="text-[10px] font-black border-primary/20 bg-primary/5 text-primary">
                                {i.gstRate}%
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right font-black px-6 tabular-nums">{formatINR(i.quantity * i.unitPrice)}</TableCell>
                            <TableCell className="pr-6">
                              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl hover:bg-destructive/10 hover:text-destructive transition-colors opacity-0 group-hover:opacity-100" onClick={() => removeItem(i.productId)}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </TableCell>
                          </motion.tr>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="pt-6 space-y-4">
              <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Internal Documentation</Label>
              <Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} placeholder="Append professional remarks or audit trail notes..." className="h-24 rounded-2xl bg-white/5 border-white/10 resize-none p-4 font-medium" />
            </div>
          </div>
        </motion.div>

        <motion.div className="space-y-6" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
          <div className="stat-card p-8 border-white/5 space-y-8 bg-gradient-to-b from-card to-card/80">
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <Receipt className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-black tracking-tight">Summary Details</h3>
              </div>
              <div className="space-y-3 p-6 rounded-2xl bg-white/5 border border-white/10">
                <div className="flex justify-between text-xs font-medium text-muted-foreground">
                  <span>Taxable Value</span>
                  <span className="font-bold text-foreground tabular-nums">{formatINR(gst.taxableAmount)}</span>
                </div>
                {!isInterState ? (
                  <>
                    <div className="flex justify-between text-xs font-medium text-muted-foreground">
                      <span>CGST (Central)</span>
                      <span className="font-bold text-foreground tabular-nums">{formatINR(gst.cgst)}</span>
                    </div>
                    <div className="flex justify-between text-xs font-medium text-muted-foreground">
                      <span>SGST (State)</span>
                      <span className="font-bold text-foreground tabular-nums">{formatINR(gst.sgst)}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between text-xs font-medium text-muted-foreground">
                    <span>IGST (Integrated)</span>
                    <span className="font-bold text-foreground tabular-nums">{formatINR(gst.igst)}</span>
                  </div>
                )}
                <div className="pt-3 mt-3 border-t border-white/10 flex justify-between">
                  <span className="text-xs font-black uppercase tracking-widest text-primary">Total Tax</span>
                  <span className="text-sm font-black text-primary tabular-nums">{formatINR(gst.totalTax)}</span>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex flex-col items-center p-8 rounded-[32px] bg-primary/10 border border-primary/20 relative overflow-hidden group">
                <div className="absolute inset-0 bg-primary/5 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity" />
                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary/70 mb-2 relative z-10">Payable Total</span>
                <motion.div key={gst.totalWithTax} initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="text-4xl font-black tracking-tighter relative z-10">
                  {formatINR(gst.totalWithTax)}
                </motion.div>
              </div>
              <Button onClick={submitOrder} disabled={items.length === 0} className="w-full h-16 rounded-2xl bg-primary text-primary-foreground font-black text-lg tracking-tight shadow-[0_15px_40px_hsl(var(--primary)/0.3)] hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:scale-100">
                Generate Order <ArrowRight className="ml-3 h-6 w-6" />
              </Button>
            </div>
          </div>

          <div className="stat-card p-8 border-white/5 space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-muted-foreground" />
                <h3 className="text-sm font-black uppercase tracking-widest">Awaiting Fulfillment</h3>
              </div>
              <Badge variant="secondary" className="h-6 px-2.5 rounded-full bg-white/5 font-black text-[10px]">
                {pendingOrders.length}
              </Badge>
            </div>

            {pendingOrders.length === 0 && (
              <div className="text-center py-12 border-2 border-dashed border-white/5 rounded-3xl">
                <ShoppingCart className="h-10 w-10 mx-auto text-muted-foreground/20 mb-3" />
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">No Pending Signals</p>
              </div>
            )}

            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              <AnimatePresence mode="popLayout">
                {pendingOrders.map((o, i) => (
                  <motion.div key={o.id} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, x: 20 }} className="p-5 rounded-2xl border border-white/5 bg-white/[0.02] space-y-4 hover:border-primary/20 transition-all group">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black tracking-widest text-muted-foreground uppercase">{o.id.split('-')[0]}...</span>
                      <Badge className={`text-[9px] uppercase font-black tracking-widest px-2 py-0.5 rounded-full ${o.type === 'sales' ? 'bg-accent/10 text-accent border-accent/20' : 'bg-primary/10 text-primary border-primary/20'}`}>
                        {o.type}
                      </Badge>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-bold truncate">{o.customerName || o.supplierName || 'Anonymous Entity'}</p>
                      <p className="text-[11px] text-muted-foreground font-black tabular-nums tracking-tight">
                        {o.items.length} items · {formatINR(o.totalAmount)}
                      </p>
                    </div>
                    <div className="flex gap-2 pt-2">
                      <Button size="sm" variant="default" className="flex-1 h-9 rounded-xl text-[11px] font-black uppercase tracking-wider bg-primary hover:bg-primary/90" onClick={() => { updateOrderStatus(o.id, 'completed'); toast.success('Signal Fulfilled'); }}>Complete</Button>
                      <Button size="sm" variant="outline" className="flex-1 h-9 rounded-xl text-[11px] font-black uppercase tracking-wider border-white/10 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/20" onClick={() => { updateOrderStatus(o.id, 'cancelled'); toast.error('Signal Expunged'); }}>Cancel</Button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
