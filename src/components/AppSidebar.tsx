import { motion } from 'framer-motion';
import { LayoutDashboard, Package, ShoppingCart, History, BarChart3, Bell, Clock, Sparkles, Truck, Users, Globe2 } from 'lucide-react';
import { NavLink } from '@/components/NavLink';
import { useInventory } from '@/context/InventoryContext';
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar,
} from '@/components/ui/sidebar';

const mainNav = [
  { title: 'Dashboard', url: '/', icon: LayoutDashboard },
  { title: 'Products', url: '/products', icon: Package },
  { title: 'Orders', url: '/orders', icon: ShoppingCart },
  { title: 'Order History', url: '/history', icon: History },
];

const managementNav = [
  { title: 'Suppliers', url: '/suppliers', icon: Truck },
  { title: 'Customers', url: '/customers', icon: Users },
];

const insightsNav = [
  { title: 'Analytics', url: '/analytics', icon: BarChart3 },
  { title: 'Alerts', url: '/alerts', icon: Bell },
  { title: 'Market Intel', url: '/market', icon: Globe2 },
  { title: 'Activity Log', url: '/activity', icon: Clock },
  { title: 'AI Assistant', url: '/assistant', icon: Sparkles },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';
  const { alerts, products, orders } = useInventory();
  const activeAlerts = alerts.filter(a => !a.dismissed).length;

  // Calculate Business Health Score
  const lowStockCount = products.filter(p => p.quantity <= p.reorderLevel).length;
  const healthScore = Math.max(0, 100 - (lowStockCount * 10) - (activeAlerts * 5));

  const renderNav = (items: typeof mainNav) => (
    <SidebarMenu className="px-3 gap-1.5">
      {items.map(item => (
        <SidebarMenuItem key={item.title}>
          <SidebarMenuButton asChild className="h-11 rounded-xl transition-all duration-300">
            <NavLink 
              to={item.url} 
              end={item.url === '/'} 
              className="group flex items-center px-3 py-2 text-sidebar-foreground/60 hover:text-sidebar-accent-foreground hover:bg-sidebar-accent/50 transition-all relative overflow-hidden" 
              activeClassName="bg-gradient-to-r from-primary/20 to-transparent text-primary font-bold border-l-2 border-primary shadow-[inset_10px_0_20px_-10px_hsl(var(--primary)/0.1)]"
            >
              <item.icon className="h-5 w-5 mr-3 shrink-0 group-hover:scale-110 transition-transform" />
              {!collapsed && <span className="text-[14px] tracking-tight">{item.title}</span>}
              {item.title === 'Alerts' && activeAlerts > 0 && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 h-5 min-w-[20px] px-1.5 rounded-full bg-destructive text-destructive-foreground text-[10px] flex items-center justify-center font-black shadow-lg shadow-destructive/20 animate-pulse">
                  {activeAlerts}
                </span>
              )}
            </NavLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );

  return (
    <Sidebar collapsible="icon" className="border-r-0 bg-sidebar/95 backdrop-blur-3xl">
      <SidebarContent className="pt-8">
        <div className="px-6 mb-12">
          {!collapsed ? (
            <div className="flex items-center gap-4">
              <div className="h-12 w-14 rounded-2xl bg-gradient-to-br from-primary to-[hsl(280,80%,60%)] flex items-center justify-center shadow-2xl shadow-primary/30 relative group overflow-hidden">
                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
                <Package className="h-6 w-6 text-primary-foreground relative z-10" />
              </div>
              <div>
                <span className="text-xl font-black text-white tracking-tighter uppercase leading-none block">InvenPro</span>
                <span className="text-[9px] text-primary font-black block mt-1 uppercase tracking-[0.4em] opacity-80">Quantum Hub</span>
              </div>
            </div>
          ) : (
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-[hsl(280,80%,60%)] flex items-center justify-center mx-auto shadow-xl shadow-primary/30">
              <Package className="h-5 w-5 text-primary-foreground" />
            </div>
          )}
        </div>

        {!collapsed && (
          <div className="px-6 mb-8">
            <div className="p-4 rounded-3xl bg-white/5 border border-white/5 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-2 opacity-10">
                <BarChart3 className="h-12 w-12" />
              </div>
              <div className="flex items-center justify-between mb-3 relative z-10">
                <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-60">System Pulse</span>
                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
              </div>
              <div className="flex items-end gap-2 relative z-10">
                <span className="text-3xl font-black tracking-tighter">{healthScore}%</span>
                <span className="text-[10px] font-bold text-emerald-500 mb-1.5 uppercase">Stable</span>
              </div>
              <div className="mt-3 h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }} 
                  animate={{ width: `${healthScore}%` }} 
                  className={`h-full bg-gradient-to-r ${healthScore > 70 ? 'from-emerald-500 to-teal-400' : 'from-amber-500 to-orange-400'}`} 
                />
              </div>
            </div>
          </div>
        )}

        <SidebarGroup>
          <SidebarGroupLabel className="px-6 text-sidebar-foreground/30 text-[10px] uppercase tracking-[0.25em] font-black mb-2">{!collapsed && 'Core'}</SidebarGroupLabel>
          <SidebarGroupContent>{renderNav(mainNav)}</SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="mt-4">
          <SidebarGroupLabel className="px-6 text-sidebar-foreground/30 text-[10px] uppercase tracking-[0.25em] font-black mb-2">{!collapsed && 'Management'}</SidebarGroupLabel>
          <SidebarGroupContent>{renderNav(managementNav)}</SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="mt-4">
          <SidebarGroupLabel className="px-6 text-sidebar-foreground/30 text-[10px] uppercase tracking-[0.25em] font-black mb-2">{!collapsed && 'Intelligence'}</SidebarGroupLabel>
          <SidebarGroupContent>{renderNav(insightsNav)}</SidebarGroupContent>
        </SidebarGroup>

        <div className="mt-auto p-4 px-6">
          {!collapsed && (
            <div className="p-5 rounded-[2rem] bg-gradient-to-br from-primary/20 to-transparent border border-primary/20 relative overflow-hidden group">
              <Sparkles className="h-10 w-10 text-primary/10 absolute -right-2 -bottom-2 rotate-12 transition-transform group-hover:scale-125" />
              <p className="text-[11px] font-black text-primary uppercase tracking-widest mb-1">Nexus Prime</p>
              <p className="text-[10px] text-sidebar-foreground/60 leading-relaxed font-medium">Global logistics & AI forecasting enabled.</p>
            </div>
          )}
        </div>
      </SidebarContent>
    </Sidebar>
  );
}
