import React from 'react';
import { X, Check, Sparkles, Zap, Shield, CreditCard, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth } from '../lib/firebase';

interface BillingModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPlan: string;
  onUpgrade: (plan: string) => void;
}

export function BillingModal({ isOpen, onClose, currentPlan, onUpgrade }: BillingModalProps) {
  const plans = [
    {
      id: 'FREE',
      name: 'Free Tracker',
      price: '₹0',
      period: 'lifetime',
      color: 'from-zinc-500 to-slate-600',
      shadow: 'shadow-zinc-500/5',
      accent: 'text-zinc-400',
      desc: 'Bina kisi charge ke basic subbing tools use karein.',
      features: [
        'Daily 1 Project Add limit',
        'Standard Custom Preset Saving',
        'Raw ASS/SRT Format Exporter',
        'Standard Render Engine'
      ]
    },
    {
      id: 'SILVER',
      name: 'Silver Active',
      price: '₹19',
      period: 'MONTH / ₹49 YEARLY',
      color: 'from-slate-400 to-slate-300',
      shadow: 'shadow-slate-400/10',
      accent: 'text-zinc-300',
      desc: 'Hobbyist creators ke liye best aur affordable subscription choice.',
      features: [
        'Daily 3 Projects Add limit',
        'Unlimited Preset saving slots',
        'No Intrusive Watermarks',
        'Priority Subtitle Processing'
      ]
    },
    {
      id: 'GOLD',
      name: 'Gold Creator',
      price: '₹39',
      period: 'MONTH / ₹99 YEARLY',
      color: 'from-amber-400 to-yellow-500',
      shadow: 'shadow-amber-500/15',
      accent: 'text-amber-400',
      desc: 'Super popular choice high speed styling creators ke liye.',
      features: [
        'Daily 12 Projects Add limit',
        'Advanced Formatting Presets',
        'Automatic cloud synced storage',
        'High-speed video rendering support'
      ],
      popular: true
    },
    {
      id: 'PLATINUM',
      name: 'Platinum Pro',
      price: '₹69',
      period: 'MONTH / ₹199 YEARLY',
      color: 'from-cyan-400 to-blue-500',
      shadow: 'shadow-cyan-500/20',
      accent: 'text-cyan-400',
      desc: 'Professional designers ke liye direct subbing guides ke sath specialized.',
      features: [
        'Daily 50 Projects Add limit',
        '🔒 Subbing Tutorials unlocked!',
        'Ultra 4K Resolution support',
        'All standard features included',
        'Custom workspace layouts'
      ]
    },
    {
      id: 'ULTRA',
      name: 'Ultra Lifetime',
      price: '₹299',
      period: 'lifetime',
      color: 'from-purple-500 via-pink-400 to-rose-500',
      shadow: 'shadow-pink-500/30',
      accent: 'text-purple-400',
      desc: 'Complete supreme pack! Zero limitations and direct developer connect.',
      features: [
        'Unlimited Daily Project Actions',
        '⚡ New Updates Fast milega',
        '🛠️ Direct Admin Support',
        '🔒 Subbing Tutorials unlocked!',
        '✨ Can add 3 New Custom Features!'
      ]
    }
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Overlay background */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-md"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ type: "spring", stiffness: 350, damping: 25 }}
            className="bg-[#0b0e14] border border-white/[0.08] w-full max-w-5xl rounded-3xl overflow-hidden shadow-2xl relative z-10 flex flex-col max-h-[90dvh] select-none"
          >
            {/* Header */}
            <div className="p-6 border-b border-white/[0.06] flex items-center justify-between relative shrink-0">
              <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-purple-500/30 to-transparent" />
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                  <Shield className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h2 className="text-lg font-black tracking-tight text-white uppercase sm:text-xl">
                    AFX Subscriptions & Plans
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Sahi option chunein aur premium features ko instantly unlock karein
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-white/[0.06] active:scale-95 transition-all duration-200 border border-transparent hover:border-white/5 cursor-pointer outline-none flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-6 sm:p-8 custom-scrollbar bg-radial from-[#0c0e18] to-[#07080e]">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
                {plans.map((p) => {
                  const isActive = (currentPlan || 'FREE').toUpperCase() === p.id;
                  return (
                    <div
                      key={p.id}
                      className={`flex flex-col rounded-2xl bg-[#0e111d]/90 border transition-all relative overflow-hidden group ${
                        isActive 
                          ? 'border-purple-500 ring-1 ring-purple-500 shadow-purple-500/20 shadow-lg' 
                          : 'border-white/[0.05] hover:border-white/[0.12] hover:bg-[#121625]'
                      }`}
                    >
                      {/* Popular ribbon */}
                      {p.popular && (
                        <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-500 to-yellow-500 text-[#07090e] text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-bl-lg flex items-center gap-1">
                          <Star className="w-2 h-2 fill-current" /> Hot
                        </div>
                      )}

                      {/* Top color bar */}
                      <div className={`h-1.5 w-full bg-gradient-to-r ${p.color}`} />

                      {/* Card Content */}
                      <div className="p-4 flex-1 flex flex-col gap-4">
                        <div>
                          <p className={`text-[10px] font-black uppercase tracking-widest ${p.accent}`}>
                            {p.name}
                          </p>
                          <div className="flex items-baseline gap-1 mt-1">
                            <span className="text-2xl font-black text-white">{p.price}</span>
                            <span className="text-[10px] text-zinc-500 uppercase font-bold">/{p.period}</span>
                          </div>
                          <p className="text-[10px] text-zinc-400 leading-tight mt-1 min-h-[40px]">
                            {p.desc}
                          </p>
                        </div>

                        {/* Divider */}
                        <div className="h-px bg-white/[0.05]" />

                        {/* Features */}
                        <ul className="flex-1 flex flex-col gap-2">
                          {p.features.map((f, i) => (
                            <li key={i} className="flex items-start gap-2 text-[10px] text-zinc-300 leading-tight">
                              <Check className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>

                        {/* Acton Button */}
                        <button
                          type="button"
                          onClick={() => {
                            if (isActive) return;
                            onUpgrade(p.id);
                          }}
                          className={`w-full py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider cursor-pointer active:scale-95 transition-all text-center ${
                            isActive
                              ? 'bg-purple-500/10 text-purple-300 border border-purple-500/25 pointer-events-none'
                              : 'bg-white text-zinc-950 hover:bg-slate-200'
                          }`}
                        >
                          {isActive ? 'Active Plan' : 'Choose Tiers'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Informative Footer */}
              <div className="mt-8 bg-[#101424]/60 border border-white/[0.03] p-4 rounded-2xl flex flex-col sm:flex-row items-center gap-4 justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#818cf8]/10 text-[#818cf8] flex items-center justify-center shrink-0">
                    <Zap className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-white uppercase">Cloud Auto-Sync and Protection</h4>
                    <p className="text-[11px] text-zinc-400 leading-tight mt-0.5">
                      Sabhi transactions secure aur encrypted hain. Upgrade hone ke baad settings runtime ke sath instant refresh ho jayenge!
                    </p>
                  </div>
                </div>
                <div className="text-[10px] sm:text-zinc-500 uppercase font-mono font-black text-right shrink-0 bg-white/5 px-3 py-1.5 rounded-xl border border-white/5">
                  UID: {(auth.currentUser?.uid || 'N/A').substring(0, 12)}...
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
