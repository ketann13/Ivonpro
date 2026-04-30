import { ReactNode } from 'react';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/AppSidebar';
import { Bell, Moon, Sun, LogOut } from 'lucide-react';
import { useInventory } from '@/context/InventoryContext';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

function getInitials(email: string) {
  return email.split('@')[0].slice(0, 2).toUpperCase();
}

export function AppLayout({ children }: { children: ReactNode }) {
  const { alerts } = useInventory();
  const { theme, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();
  const activeAlerts = alerts.filter(a => !a.dismissed).length;

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background relative overflow-hidden">
        {/* Background Decorative Elements */}
        <div className="fixed inset-0 bg-mesh opacity-60 pointer-events-none" />
        <div className="fixed inset-0 bg-dots opacity-[0.4] pointer-events-none" />
        
        {/* Animated Glow Orbs */}
        <div className="fixed top-[-10%] left-[-10%] w-[50%] h-[50%] bg-primary/10 rounded-full blur-[120px] animate-pulse pointer-events-none" />
        <div className="fixed bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-accent/10 rounded-full blur-[120px] animate-pulse pointer-events-none" />

        <AppSidebar />
        
        <div className="flex-1 flex flex-col min-w-0 relative z-10">
          <header className="h-16 flex items-center justify-between border-b bg-background/50 backdrop-blur-xl px-6 shrink-0 sticky top-0 z-50">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="h-9 w-9 rounded-xl hover:bg-primary/10 hover:text-primary transition-colors" />
              <div className="h-4 w-[1px] bg-border mx-2 hidden md:block" />
              <div className="hidden md:flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <span className="px-2 py-1 rounded-md bg-muted/50 border">Cloud</span>
                <span>/</span>
                <span className="text-foreground">Inventory</span>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-primary/10 hover:text-primary transition-all" onClick={toggleTheme}>
                {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
              </Button>
              
              <div className="relative group">
                <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-primary/10 hover:text-primary transition-all relative">
                  <Bell className="h-5 w-5" />
                  {activeAlerts > 0 && (
                    <span className="absolute top-2.5 right-2.5 h-2.5 w-2.5 rounded-full bg-destructive border-2 border-background animate-bounce" />
                  )}
                </Button>
              </div>

              <div className="h-8 w-[1px] bg-border mx-1" />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-[hsl(280,80%,60%)] flex items-center justify-center text-primary-foreground text-sm font-bold hover:shadow-lg hover:shadow-primary/30 transition-all focus:outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring">
                    {user ? getInitials(user.email ?? 'U') : 'U'}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 glass-card p-1 mt-2">
                  <DropdownMenuLabel className="font-normal p-3">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-bold leading-none">Account</p>
                      <p className="text-xs leading-none text-muted-foreground truncate opacity-70">{user?.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-border/50" />
                  <DropdownMenuItem onClick={signOut} className="text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer rounded-lg m-1 transition-colors">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span className="font-medium">Sign out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          
          <main className="flex-1 overflow-auto p-6 md:p-10 lg:p-12">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
