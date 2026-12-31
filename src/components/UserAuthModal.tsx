import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, 
  Lock, 
  Eye, 
  EyeOff, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowLeft,
  ArrowRight, 
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { UserAccount, registerAccount, loginAccount, sanitizeUsername } from '../lib/userAccountAuth';

interface UserAuthModalProps {
  isOpen: boolean;
  onClose?: () => void;
  onSuccess: (user: UserAccount) => void;
  onGoogleSignIn?: () => void;
  canClose?: boolean;
}

export function UserAuthModal({ isOpen, onClose, onSuccess, onGoogleSignIn, canClose = false }: UserAuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [contact, setContact] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (mode === 'register') {
      const cleanUser = sanitizeUsername(username);
      if (!cleanUser || cleanUser.length < 3) {
        setErrorMessage("Username kam se kam 3 characters ka hona chahiye (letters, numbers ya _).");
        return;
      }
      const cleanContact = contact.trim();
      if (!cleanContact || cleanContact.length < 5) {
        setErrorMessage("Kripya apna Gmail ya Mobile Number enter karein!");
        return;
      }
      if (!password || password.length < 4) {
        setErrorMessage("Password kam se kam 4 characters ka hona chahiye!");
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage("Dono Password match nahi kar rahe hain! Kripya check karein.");
        return;
      }

      setLoading(true);
      try {
        const res = await registerAccount(username.trim(), password, cleanContact);
        if (res.success && res.user) {
          setSuccessMessage(res.message);
          setTimeout(() => {
            onSuccess(res.user!);
          }, 800);
        } else {
          setErrorMessage(res.message);
        }
      } catch (err: any) {
        setErrorMessage(err?.message || "Registration fail hua!");
      } finally {
        setLoading(false);
      }
    } else {
      // Login with Username, Gmail, or Mobile Number
      const cleanId = username.trim();
      if (!cleanId) {
        setErrorMessage("Kripya apna Username, Gmail ya Mobile Number enter karein!");
        return;
      }
      if (!password || password.length < 4) {
        setErrorMessage("Password kam se kam 4 characters ka hona chahiye!");
        return;
      }

      setLoading(true);
      try {
        const res = await loginAccount(cleanId, password);
        if (res.success && res.user) {
          setSuccessMessage(res.message);
          setTimeout(() => {
            onSuccess(res.user!);
          }, 600);
        } else {
          setErrorMessage(res.message);
        }
      } catch (err: any) {
        setErrorMessage(err?.message || "Login fail hua!");
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-[#090d14] sm:bg-black/80 sm:backdrop-blur-md flex items-center justify-center p-0 sm:p-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 12 }}
        transition={{ duration: 0.18 }}
        className="w-full h-[100dvh] sm:h-auto sm:max-h-[92dvh] sm:max-w-md bg-[#090d14] sm:border sm:border-white/10 sm:rounded-3xl flex flex-col overflow-hidden"
      >
        {/* App Top Bar */}
        <div className="px-4 py-3 pt-[max(0.85rem,env(safe-area-inset-top))] sm:pt-3.5 border-b border-white/[0.06] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            {canClose && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-zinc-200 cursor-pointer"
                aria-label="Back"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <span className="text-sm font-bold text-white">
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </span>
          </div>
          <span className="text-[10.5px] font-semibold text-cyan-400">Cloud Sync</span>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col justify-center">
          {/* Clean Brand Header with Logo #11 */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-14 h-14 rounded-2xl bg-[#0e1420] border border-white/10 flex items-center justify-center mb-3 shadow-lg">
              <svg viewBox="0 0 64 64" className="w-9 h-9" fill="none" aria-hidden="true">
                <rect x="12" y="16" width="22" height="7" rx="3.5" fill="#ffffff" />
                <rect x="22" y="28" width="28" height="7" rx="3.5" fill="#22d3ee" />
                <rect x="12" y="40" width="26" height="7" rx="3.5" fill="#ffffff" />
                <line x1="32" y1="12" x2="32" y2="52" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
              </svg>
            </div>
            <h2 className="text-lg font-extrabold text-white tracking-tight">
              AFXSUBS Account
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              {mode === 'login'
                ? 'Username, Gmail ya Mobile Number se login karein'
                : 'Apna naya account banayein'}
            </p>
          </div>

          {/* Tabs: Login vs Register */}
          <div className="grid grid-cols-2 bg-[#0f141e] border border-white/[0.07] p-1 rounded-2xl mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-cyan-500 text-slate-950 shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-cyan-500 text-slate-950 shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Register
            </button>
          </div>

          {/* Alert Messages */}
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-start gap-2.5 text-xs text-rose-300 leading-normal"
            >
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </motion.div>
          )}

          {successMessage && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex items-start gap-2.5 text-xs text-emerald-300 leading-normal"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </motion.div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Username / Gmail / Mobile Input */}
          <div>
            <label className="block text-[11px] font-bold text-zinc-300 uppercase tracking-wider mb-1.5">
              {mode === 'login' ? 'Username / Gmail / Mobile Number' : 'Username'}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                <User className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={username}
                onChange={e =>
                  setUsername(
                    mode === 'register'
                      ? e.target.value.replace(/[^a-zA-Z0-9_]/g, '')
                      : e.target.value
                  )
                }
                placeholder={mode === 'login' ? 'Username, name@gmail.com ya 9876543210' : 'Jaise: SOLO, Rahul_123'}
                className="w-full bg-[#121624] border border-white/10 rounded-xl pl-10 pr-3 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-500 transition-colors"
                autoComplete="username"
                required
              />
            </div>
            <p className="text-[10px] text-zinc-500 mt-1">
              {mode === 'login'
                ? 'Username (CAPS/small), Gmail ya Mobile Number teeno chalenge'
                : 'Capital/Small letters, numbers aur _ allow hain'}
            </p>
          </div>

          {/* Gmail / Mobile Number (Only in Register mode) */}
          {mode === 'register' && (
            <div>
              <label className="block text-[11px] font-bold text-zinc-300 uppercase tracking-wider mb-1.5">
                Gmail / Mobile Number
              </label>
              <input
                type="text"
                value={contact}
                onChange={e => setContact(e.target.value)}
                placeholder="name@gmail.com ya 9876543210"
                className="w-full bg-[#121624] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 transition-colors"
                autoCapitalize="none"
                required
              />
            </div>
          )}

          {/* Password Input */}
          <div>
            <label className="block text-[11px] font-bold text-zinc-300 uppercase tracking-wider mb-1.5">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Kam se kam 4 characters"
                className="w-full bg-[#121624] border border-white/10 rounded-xl pl-10 pr-10 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-500 transition-colors"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-500 hover:text-zinc-300 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Confirm Password (Only in Register mode) */}
          {mode === 'register' && (
            <div>
              <label className="block text-[11px] font-bold text-zinc-300 uppercase tracking-wider mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Wahi password dobara dalein"
                  className="w-full bg-[#121624] border border-white/10 rounded-xl pl-10 pr-3 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 transition-colors"
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className={`w-full mt-2 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 text-white shadow-lg cursor-pointer transition-all active:scale-[0.98] ${
              mode === 'login'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 shadow-cyan-500/20'
                : 'bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 shadow-purple-500/20'
            } ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Processing...</span>
              </>
            ) : mode === 'login' ? (
              <>
                <span>Login Karein</span>
                <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Account Banayein & Shuru Karein</span>
              </>
            )}
          </button>
        </form>

        {/* Optional Google Sign In at bottom */}
        {onGoogleSignIn && (
          <div className="mt-5 pt-4 border-t border-white/5 text-center">
            <p className="text-[10px] text-zinc-500 mb-2">Ya agar chahein toh Google se bhi continue kar sakte hain:</p>
            <button
              type="button"
              onClick={onGoogleSignIn}
              className="w-full py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-semibold text-zinc-300 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
              </svg>
              <span>Continue with Google</span>
            </button>
          </div>
        )}

        <div className="mt-4 text-center">
          <p className="text-[10px] text-zinc-500">
            Projects &amp; settings synced automatically with Cloud
          </p>
        </div>
        </div>
      </motion.div>
    </div>
  );
}
