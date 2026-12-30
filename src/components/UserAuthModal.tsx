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
  Smartphone, 
  Cloud, 
  ArrowRight, 
  ShieldCheck,
  RefreshCw,
  X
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
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 overflow-y-auto">
      {/* Background overlay */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => {
          if (canClose && onClose) onClose();
        }}
        className="fixed inset-0 bg-black/85 backdrop-blur-md"
      />

      {/* Main Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: "spring", stiffness: 220, damping: 24 }}
        className="relative z-10 w-full max-w-md bg-[#0b0e14] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden my-auto"
      >
        {/* Glow gradients */}
        <div className="absolute -top-24 -left-24 w-56 h-56 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-56 h-56 bg-purple-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-cyan-500 via-indigo-500 to-purple-500" />

        {canClose && onClose && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        {/* Header Branding */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/25 mb-3">
            <User className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-black text-white tracking-tight flex items-center justify-center gap-2">
            SEROXSUB Account
          </h2>
          <p className="text-xs text-zinc-400 mt-1 font-medium">
            Username, Gmail ya Mobile Number se login karein
          </p>
        </div>

        {/* Highlight Feature banner */}
        <div className="bg-gradient-to-r from-cyan-950/40 via-blue-950/40 to-purple-950/40 border border-cyan-500/20 rounded-2xl p-3.5 mb-5 flex items-start gap-3">
          <Smartphone className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
          <div className="text-[11px] leading-relaxed text-zinc-300">
            <span className="font-bold text-cyan-300">Multi-Mobile Cloud Sync:</span> Kisi bhi mobile ya device par isi <span className="text-white font-semibold">Username & Password</span> se login karenge, aapke saare subtitle projects hamesha saved aur synced milenge!
          </div>
        </div>

        {/* Tabs: Login vs Register */}
        <div className="flex bg-black/40 border border-white/5 p-1 rounded-xl mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMessage(null);
              setSuccessMessage(null);
            }}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              mode === 'login'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/20'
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
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              mode === 'register'
                ? 'bg-gradient-to-r from-purple-500 to-indigo-600 text-white shadow-md shadow-purple-500/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Naya Account / Register
          </button>
        </div>

        {/* Alert Messages */}
        {errorMessage && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-start gap-2.5 text-xs text-red-300 leading-normal"
          >
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </motion.div>
        )}

        {successMessage && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-start gap-2.5 text-xs text-emerald-300 leading-normal"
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
            Aapka data Firestore Cloud Database me surakshit rahega.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
