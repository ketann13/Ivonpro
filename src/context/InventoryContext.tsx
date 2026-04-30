import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect } from 'react';
import { toast } from 'sonner';
import { Product, Order, OrderItem, ActivityLog, Alert, Supplier, Customer, GSTBreakdown } from '@/types/inventory';
import { supabase, mapProduct, mapSupplier, mapCustomer, mapOrder, mapActivityLog } from '@/lib/supabase';

const calcGST = (items: OrderItem[], isInterState: boolean): GSTBreakdown => {
  const taxableAmount = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const totalTax = items.reduce((s, i) => s + (i.quantity * i.unitPrice * i.gstRate / 100), 0);
  return {
    taxableAmount,
    cgst: isInterState ? 0 : totalTax / 2,
    sgst: isInterState ? 0 : totalTax / 2,
    igst: isInterState ? totalTax : 0,
    totalTax,
    totalWithTax: taxableAmount + totalTax,
    isInterState,
  };
};

interface InventoryContextType {
  products: Product[];
  orders: Order[];
  activityLogs: ActivityLog[];
  alerts: Alert[];
  suppliers: Supplier[];
  customers: Customer[];
  isLoading: boolean;
  addProduct: (p: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateProduct: (id: string, p: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  createOrder: (o: Omit<Order, 'id' | 'createdAt' | 'updatedAt' | 'totalAmount'>) => void;
  updateOrderStatus: (id: string, status: Order['status']) => void;
  dismissAlert: (id: string) => void;
  generateAlerts: () => void;
  addSupplier: (s: Omit<Supplier, 'id' | 'createdAt'>) => void;
  updateSupplier: (id: string, s: Partial<Supplier>) => void;
  deleteSupplier: (id: string) => void;
  addCustomer: (c: Omit<Customer, 'id' | 'createdAt'>) => void;
  updateCustomer: (id: string, c: Partial<Customer>) => void;
  deleteCustomer: (id: string) => void;
  calcGST: (items: OrderItem[], isInterState: boolean) => GSTBreakdown;
}

const InventoryContext = createContext<InventoryContextType | null>(null);

export const useInventory = () => {
  const ctx = useContext(InventoryContext);
  if (!ctx) throw new Error('useInventory must be used within InventoryProvider');
  return ctx;
};

export const InventoryProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [activityLogs, setLogs] = useState<ActivityLog[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [p, s, c, o, l] = await Promise.all([
        supabase.from('products').select('*').order('created_at'),
        supabase.from('suppliers').select('*').order('created_at'),
        supabase.from('customers').select('*').order('created_at'),
        supabase.from('orders').select('*').order('created_at', { ascending: false }),
        supabase.from('activity_logs').select('*').order('timestamp', { ascending: false }).limit(100),
      ]);
      if (p.data) setProducts(p.data.map(mapProduct));
      if (s.data) setSuppliers(s.data.map(mapSupplier));
      if (c.data) setCustomers(c.data.map(mapCustomer));
      if (o.data) setOrders(o.data.map(mapOrder));
      if (l.data) setLogs(l.data.map(mapActivityLog));
      setIsLoading(false);
    })();
  }, []);

  const addLog = useCallback((action: string, details: string, type: ActivityLog['type']) => {
    supabase.from('activity_logs').insert({ action, details, type })
      .select().single()
      .then(({ data }) => { if (data) setLogs(prev => [mapActivityLog(data), ...prev]); });
  }, []);

  const generateAlerts = useCallback(() => {
    setAlerts(products
      .filter(p => p.quantity <= p.reorderLevel)
      .map(p => ({
        id: crypto.randomUUID(),
        productId: p.id,
        productName: p.name,
        type: p.quantity === 0 ? 'out-of-stock' as const : 'low-stock' as const,
        message: p.quantity === 0
          ? `${p.name} is out of stock!`
          : `${p.name} is below reorder level (${p.quantity}/${p.reorderLevel})`,
        currentStock: p.quantity,
        reorderLevel: p.reorderLevel,
        timestamp: new Date().toISOString(),
        dismissed: false,
      })));
  }, [products]);

  useEffect(() => { generateAlerts(); }, [products, generateAlerts]);

  const addProduct = useCallback((p: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => {
    supabase.from('products').insert({
      name: p.name, sku: p.sku, category: p.category,
      price: p.price, cost_price: p.costPrice,
      quantity: p.quantity, reorder_level: p.reorderLevel,
      supplier: p.supplier, hsn_code: p.hsnCode ?? null, gst_rate: p.gstRate,
    }).select().single().then(({ data, error }) => {
      if (error) { toast.error('Failed to add product'); return; }
      if (data) {
        setProducts(prev => [...prev, mapProduct(data)]);
        addLog('Product Added', `${p.name} (${p.sku}) added`, 'product');
      }
    });
  }, [addLog]);

  const updateProduct = useCallback((id: string, updates: Partial<Product>) => {
    const db: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (updates.name !== undefined) db.name = updates.name;
    if (updates.sku !== undefined) db.sku = updates.sku;
    if (updates.category !== undefined) db.category = updates.category;
    if (updates.price !== undefined) db.price = updates.price;
    if (updates.costPrice !== undefined) db.cost_price = updates.costPrice;
    if (updates.quantity !== undefined) db.quantity = updates.quantity;
    if (updates.reorderLevel !== undefined) db.reorder_level = updates.reorderLevel;
    if (updates.supplier !== undefined) db.supplier = updates.supplier;
    if (updates.hsnCode !== undefined) db.hsn_code = updates.hsnCode;
    if (updates.gstRate !== undefined) db.gst_rate = updates.gstRate;

    supabase.from('products').update(db).eq('id', id).select().single()
      .then(({ data, error }) => {
        if (error) { toast.error('Failed to update product'); return; }
        if (data) {
          setProducts(prev => prev.map(p => p.id === id ? mapProduct(data) : p));
          addLog('Product Updated', `Product updated`, 'product');
        }
      });
  }, [addLog]);

  const deleteProduct = useCallback((id: string) => {
    supabase.from('products').delete().eq('id', id).then(({ error }) => {
      if (error) { toast.error('Failed to delete product'); return; }
      setProducts(prev => {
        const p = prev.find(x => x.id === id);
        if (p) addLog('Product Deleted', `${p.name} removed`, 'product');
        return prev.filter(x => x.id !== id);
      });
    });
  }, [addLog]);

  const createOrder = useCallback((o: Omit<Order, 'id' | 'createdAt' | 'updatedAt' | 'totalAmount'>) => {
    const gst = o.gstBreakdown || calcGST(o.items, o.isInterState);
    const total = gst.totalWithTax;

    supabase.from('orders').insert({
      type: o.type, status: o.status,
      items: o.items, total_amount: total,
      gst_breakdown: gst,
      customer_id: o.customerId ?? null,
      customer_name: o.customerName ?? null,
      supplier_id: o.supplierId ?? null,
      supplier_name: o.supplierName ?? null,
      is_inter_state: o.isInterState,
      notes: o.notes ?? null,
    }).select().single().then(({ data, error }) => {
      if (error) { toast.error('Failed to create order'); return; }
      if (data) {
        setOrders(prev => [mapOrder(data), ...prev]);
        addLog('Order Created', `${o.type} order created with ${o.items.length} items (₹${total.toLocaleString('en-IN')})`, 'order');

        setProducts(prev => prev.map(p => {
          const item = o.items.find(i => i.productId === p.id);
          if (!item) return p;
          const newQty = o.type === 'sales'
            ? Math.max(0, p.quantity - item.quantity)
            : p.quantity + item.quantity;
          supabase.from('products')
            .update({ quantity: newQty, updated_at: new Date().toISOString() })
            .eq('id', p.id);
          return { ...p, quantity: newQty, updatedAt: new Date().toISOString() };
        }));
      }
    });
  }, [addLog]);

  const updateOrderStatus = useCallback((id: string, status: Order['status']) => {
    supabase.from('orders').update({ status, updated_at: new Date().toISOString() })
      .eq('id', id).select().single()
      .then(({ data, error }) => {
        if (error) { toast.error('Failed to update order'); return; }
        if (data) {
          setOrders(prev => prev.map(o => o.id === id ? mapOrder(data) : o));
          addLog('Order Updated', `Order marked as ${status}`, 'order');
        }
      });
  }, [addLog]);

  const dismissAlert = useCallback((id: string) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, dismissed: true } : a));
  }, []);

  const addSupplier = useCallback((s: Omit<Supplier, 'id' | 'createdAt'>) => {
    supabase.from('suppliers').insert({
      name: s.name, gstin: s.gstin ?? null,
      contact_person: s.contactPerson, email: s.email,
      phone: s.phone, address: s.address,
      city: s.city, state: s.state,
    }).select().single().then(({ data, error }) => {
      if (error) { toast.error('Failed to add supplier'); return; }
      if (data) {
        setSuppliers(prev => [...prev, mapSupplier(data)]);
        addLog('Supplier Added', `${s.name} added`, 'product');
      }
    });
  }, [addLog]);

  const updateSupplier = useCallback((id: string, updates: Partial<Supplier>) => {
    const db: Record<string, unknown> = {};
    if (updates.name !== undefined) db.name = updates.name;
    if (updates.gstin !== undefined) db.gstin = updates.gstin;
    if (updates.contactPerson !== undefined) db.contact_person = updates.contactPerson;
    if (updates.email !== undefined) db.email = updates.email;
    if (updates.phone !== undefined) db.phone = updates.phone;
    if (updates.address !== undefined) db.address = updates.address;
    if (updates.city !== undefined) db.city = updates.city;
    if (updates.state !== undefined) db.state = updates.state;

    supabase.from('suppliers').update(db).eq('id', id).select().single()
      .then(({ data, error }) => {
        if (error) { toast.error('Failed to update supplier'); return; }
        if (data) setSuppliers(prev => prev.map(s => s.id === id ? mapSupplier(data) : s));
      });
  }, []);

  const deleteSupplier = useCallback((id: string) => {
    supabase.from('suppliers').delete().eq('id', id).then(({ error }) => {
      if (error) { toast.error('Failed to delete supplier'); return; }
      setSuppliers(prev => prev.filter(s => s.id !== id));
    });
  }, []);

  const addCustomer = useCallback((c: Omit<Customer, 'id' | 'createdAt'>) => {
    supabase.from('customers').insert({
      name: c.name, gstin: c.gstin ?? null,
      contact_person: c.contactPerson, email: c.email,
      phone: c.phone, address: c.address,
      city: c.city, state: c.state,
    }).select().single().then(({ data, error }) => {
      if (error) { toast.error('Failed to add customer'); return; }
      if (data) {
        setCustomers(prev => [...prev, mapCustomer(data)]);
        addLog('Customer Added', `${c.name} added`, 'order');
      }
    });
  }, [addLog]);

  const updateCustomer = useCallback((id: string, updates: Partial<Customer>) => {
    const db: Record<string, unknown> = {};
    if (updates.name !== undefined) db.name = updates.name;
    if (updates.gstin !== undefined) db.gstin = updates.gstin;
    if (updates.contactPerson !== undefined) db.contact_person = updates.contactPerson;
    if (updates.email !== undefined) db.email = updates.email;
    if (updates.phone !== undefined) db.phone = updates.phone;
    if (updates.address !== undefined) db.address = updates.address;
    if (updates.city !== undefined) db.city = updates.city;
    if (updates.state !== undefined) db.state = updates.state;

    supabase.from('customers').update(db).eq('id', id).select().single()
      .then(({ data, error }) => {
        if (error) { toast.error('Failed to update customer'); return; }
        if (data) setCustomers(prev => prev.map(c => c.id === id ? mapCustomer(data) : c));
      });
  }, []);

  const deleteCustomer = useCallback((id: string) => {
    supabase.from('customers').delete().eq('id', id).then(({ error }) => {
      if (error) { toast.error('Failed to delete customer'); return; }
      setCustomers(prev => prev.filter(c => c.id !== id));
    });
  }, []);

  return (
    <InventoryContext.Provider value={{
      products, orders, activityLogs, alerts, suppliers, customers, isLoading,
      addProduct, updateProduct, deleteProduct,
      createOrder, updateOrderStatus,
      dismissAlert, generateAlerts,
      addSupplier, updateSupplier, deleteSupplier,
      addCustomer, updateCustomer, deleteCustomer,
      calcGST,
    }}>
      {children}
    </InventoryContext.Provider>
  );
};
