import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Package, Mail, Lock, Loader2, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function Login() {
  const { session, signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailSent, setEmailSent] = useState(false);

  if (session) return <Navigate to="/" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    if (mode === 'signin') {
      const { error } = await signIn(email, password);
      if (error) setError(error);
    } else {
      const { error, emailSent } = await signUp(email, password);
      if (error) setError(error);
      else if (emailSent) setEmailSent(true);
    }

    setIsLoading(false);
  };

  return (
    <div className="min-h-screen flex">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-[hsl(224,47%,11%)] to-[hsl(224,47%,7%)] flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-64 h-64 rounded-full bg-primary blur-3xl" />
          <div className="absolute bottom-20 right-20 w-80 h-80 rounded-full bg-[hsl(250,75%,60%)] blur-3xl" />
        </div>
        <div className="relative flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-[hsl(250,75%,60%)] flex items-center justify-center shadow-lg shadow-primary/30">
            <Package className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="text-white text-xl font-bold tracking-tight">InvenPro</span>
            <span className="text-white/40 text-[10px] block -mt-0.5 uppercase tracking-widest">Inventory</span>
          </div>
        </div>
        <div className="relative space-y-6">
          <h1 className="text-4xl font-bold text-white leading-tight">
            Smart inventory<br />management for<br />modern businesses.
          </h1>
          <p className="text-white/50 text-base leading-relaxed">
            Track stock, manage orders, calculate GST, and get AI-powered insights — all in one place.
          </p>
          <div className="flex flex-col gap-3 pt-2">
            {['Real-time stock tracking', 'GST & invoicing built-in', 'Supplier & customer management'].map(f => (
              <div key={f} className="flex items-center gap-2.5 text-white/70 text-sm">
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                {f}
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-white/25 text-xs">© 2026 InvenPro. All rights reserved.</p>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-sm space-y-8">
          {/* Mobile logo */}
          <div className="flex lg:hidden items-center gap-2.5 mb-2">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-primary to-[hsl(250,75%,60%)] flex items-center justify-center">
              <Package className="h-4.5 w-4.5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight">InvenPro</span>
          </div>

          {emailSent ? (
            <div className="text-center space-y-4">
              <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
                <Mail className="h-8 w-8 text-primary" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Check your email</h2>
                <p className="text-muted-foreground mt-2 text-sm">
                  We sent a confirmation link to <span className="font-medium text-foreground">{email}</span>. Click it to activate your account.
                </p>
              </div>
              <Button variant="outline" className="w-full" onClick={() => { setEmailSent(false); setMode('signin'); }}>
                Back to sign in
              </Button>
            </div>
          ) : (
            <>
              <div>
                <h2 className="text-2xl font-bold tracking-tight">
                  {mode === 'signin' ? 'Welcome back' : 'Create account'}
                </h2>
                <p className="text-muted-foreground text-sm mt-1">
                  {mode === 'signin'
                    ? 'Sign in to your InvenPro account'
                    : 'Get started with InvenPro today'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="you@company.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="pl-9"
                      required
                      autoComplete="email"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className="pl-9"
                      required
                      minLength={6}
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    />
                  </div>
                  {mode === 'signup' && (
                    <p className="text-xs text-muted-foreground">Minimum 6 characters</p>
                  )}
                </div>

                {error && (
                  <p className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-lg">{error}</p>
                )}

                <Button type="submit" className="w-full gap-2" disabled={isLoading}>
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      {mode === 'signin' ? 'Sign in' : 'Create account'}
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>

              <p className="text-center text-sm text-muted-foreground">
                {mode === 'signin' ? "Don't have an account?" : 'Already have an account?'}{' '}
                <button
                  type="button"
                  onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(''); }}
                  className="text-primary font-medium hover:underline"
                >
                  {mode === 'signin' ? 'Sign up' : 'Sign in'}
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
