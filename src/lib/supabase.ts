import { createClient } from '@supabase/supabase-js';
import type { Product, Supplier, Customer, Order, ActivityLog } from '@/types/inventory';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseKey);

type Row = Record<string, unknown>;

export const mapProduct = (r: Row): Product => ({
  id: r.id as string,
  name: r.name as string,
  sku: r.sku as string,
  category: r.category as string,
  price: Number(r.price),
  costPrice: Number(r.cost_price),
  quantity: r.quantity as number,
  reorderLevel: r.reorder_level as number,
  supplier: r.supplier as string,
  hsnCode: (r.hsn_code as string) ?? undefined,
  gstRate: r.gst_rate as number,
  createdAt: r.created_at as string,
  updatedAt: r.updated_at as string,
});

export const mapSupplier = (r: Row): Supplier => ({
  id: r.id as string,
  name: r.name as string,
  gstin: (r.gstin as string) ?? undefined,
  contactPerson: r.contact_person as string,
  email: r.email as string,
  phone: r.phone as string,
  address: r.address as string,
  city: r.city as string,
  state: r.state as string,
  createdAt: r.created_at as string,
});

export const mapCustomer = (r: Row): Customer => ({
  id: r.id as string,
  name: r.name as string,
  gstin: (r.gstin as string) ?? undefined,
  contactPerson: r.contact_person as string,
  email: r.email as string,
  phone: r.phone as string,
  address: r.address as string,
  city: r.city as string,
  state: r.state as string,
  createdAt: r.created_at as string,
});

export const mapOrder = (r: Row): Order => ({
  id: r.id as string,
  type: r.type as 'sales' | 'purchase',
  status: r.status as 'pending' | 'completed' | 'cancelled',
  items: r.items as Order['items'],
  totalAmount: Number(r.total_amount),
  gstBreakdown: r.gst_breakdown as Order['gstBreakdown'],
  customerId: (r.customer_id as string) ?? undefined,
  customerName: (r.customer_name as string) ?? undefined,
  supplierId: (r.supplier_id as string) ?? undefined,
  supplierName: (r.supplier_name as string) ?? undefined,
  isInterState: r.is_inter_state as boolean,
  notes: (r.notes as string) ?? undefined,
  createdAt: r.created_at as string,
  updatedAt: r.updated_at as string,
});

export const mapActivityLog = (r: Row): ActivityLog => ({
  id: r.id as string,
  action: r.action as string,
  details: r.details as string,
  timestamp: r.timestamp as string,
  type: r.type as ActivityLog['type'],
});
