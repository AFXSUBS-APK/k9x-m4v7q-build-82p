import React, { useEffect, useState } from 'react';
import {
  ArrowLeft, Check, Shield, User as UserIcon,
  Mail, Activity, FileText, LogOut,
  Settings2, Crown
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  db,
  isOwnerEmail,
  normalizeEmail,
  isWriteQuotaExceeded,
  isQuotaError,
  withTimeout,
  handleFirestoreError,
  OperationType
} from '../lib/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { getStoredUser, setStoredUser } from '../lib/userAccountAuth';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: {
    uid: string;
    email: string;
    plan: string;
    planUpdatedAt?: string;
    displayName?: string;
    photoURL?: string;
    customUserId?: string;
  } | null;
  firebaseUser: any;
  projectsCount: number;
  handleSignOut: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onUpdateProfile?: (updated: any) => void;
  onOpenAdminConsole?: () => void;
  customUser?: {
    username: string;
    displayName: string;
    contact?: string;
    plan: string;
  } | null;
}

export function ProfileModal({
  isOpen,
  onClose,
  userProfile,
  firebaseUser,
  projectsCount,
  handleSignOut,
  showToast,
  onUpdateProfile,
  onOpenAdminConsole,
  customUser
}: ProfileModalProps) {
  const [localExportsCount, setLocalExportsCount] = useState(0);
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editCustomUserId, setEditCustomUserId] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const contactOrEmail = firebaseUser?.email || customUser?.contact || userProfile?.email || '';
  const isOwner = isOwnerEmail(contactOrEmail);
  const activePlan = isOwner
    ? 'ULTRA'
    : (userProfile?.plan || customUser?.plan || 'FREE').toUpperCase();

  useEffect(() => {
    if (isOpen) {
      if (customUser) {
        setEditDisplayName(customUser.displayName || customUser.username);
        setEditCustomUserId(`@${customUser.username.toUpperCase()}`);
      } else if (userProfile) {
        setEditDisplayName(userProfile.displayName || firebaseUser?.displayName || '');
        setEditCustomUserId(userProfile.customUserId || '');
      }
      const count = Number(localStorage.getItem('afx_total_exports') || '0');
      setLocalExportsCount(count);
    }
  }, [isOpen, userProfile, firebaseUser, customUser]);

  const handleSaveProfile = async () => {
    if (!editDisplayName.trim()) {
      showToast('Display name khali nahi ho sakta!', 'error');
      return;
    }

    if (!firebaseUser) {
      const stored = getStoredUser();
      if (stored) {
        setStoredUser({
          ...stored,
          displayName: editDisplayName.trim(),
          plan: isOwner ? 'ULTRA' : stored.plan
        });
      }
      showToast('Profile details updated!', 'success');
      return;
    }

    let finalUserId = editCustomUserId.trim();
    if (finalUserId) {
      if (!finalUserId.startsWith('@')) {
        finalUserId = '@' + finalUserId;
      }
      const regex = /^@[a-zA-Z0-9_]{3,20}$/;
      if (!regex.test(finalUserId)) {
        showToast('Naam ID format galat hai! E.g. @RJN12 (alphanumeric & underscore only)', 'error');
        return;
      }
    } else {
      showToast('Kripya unique User ID (Naam ID) jarur set karein! (E.g. @RJN12)', 'error');
      return;
    }

    if (isWriteQuotaExceeded()) {
      showToast('Aaj ka cloud write quota full hai — kripya kal try karein.', 'error');
      return;
    }

    setIsSavingProfile(true);
    try {
      const userRef = doc(db, 'users', firebaseUser.uid);
      const updates = {
        uid: firebaseUser.uid,
        email: firebaseUser.email || userProfile?.email || '',
        emailLower: normalizeEmail(firebaseUser.email || userProfile?.email),
        plan: userProfile?.plan || (isOwner ? 'ULTRA' : 'FREE'),
        displayName: editDisplayName.trim(),
        customUserId: finalUserId,
        lastLoginAt: new Date().toISOString()
      };

      await withTimeout(setDoc(userRef, updates, { merge: true }), 4500);

      if (onUpdateProfile) {
        onUpdateProfile({
          ...userProfile,
          ...updates
        });
      }
      showToast('Profile details safely updated!', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}`);
      showToast(
        isQuotaError(err)
          ? 'Aaj ka Firestore write quota full ho gaya hai. Kal reset hoga.'
          : 'Profile update failed. Connection check karein.',
        'error'
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[100] bg-[#070a10] text-white flex flex-col select-none"
        >
          {/* Sticky App Header */}
          <header className="px-4 py-3 border-b border-white/[0.07] bg-[#0a0f1a]/95 backdrop-blur-xl flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] flex items-center justify-center text-zinc-300 hover:text-white transition-all cursor-pointer active:scale-95 shrink-0"
                aria-label="Back"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-300 font-bold text-sm shrink-0">
                  {(editDisplayName || customUser?.username || firebaseUser?.email || 'A')[0].toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-black text-white tracking-wider uppercase truncate">
                    PROFILE
                  </h2>
                  <p className="text-[10.5px] text-zinc-400 truncate font-mono">
                    {customUser ? `@${customUser.username}` : (firebaseUser?.email || 'Guest')}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[10px] font-mono font-bold text-cyan-300 bg-cyan-500/15 border border-cyan-400/30 px-2.5 py-1 rounded-lg uppercase tracking-wider">
                {activePlan}
              </span>
              {isOwner && (
                <span className="text-[10px] font-mono font-bold text-amber-300 bg-amber-500/15 border border-amber-400/30 px-2 py-1 rounded-lg uppercase tracking-wider">
                  OWNER
                </span>
              )}
            </div>
          </header>

          {/* Scrollable Full-Page Body */}
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <div className="max-w-xl w-full mx-auto px-4 py-4 flex flex-col gap-3.5">
              {/* Stats Row */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-[#0c111d] border border-white/[0.08] p-3 rounded-2xl flex flex-col gap-1">
                  <div className="flex items-center gap-1.5 text-pink-400">
                    <Activity className="w-3.5 h-3.5" />
                    <span className="text-[9.5px] font-bold text-zinc-400 uppercase tracking-wider">Projects</span>
                  </div>
                  <span className="text-base font-black text-white font-mono tabular-nums">{projectsCount}</span>
                </div>

                <div className="bg-[#0c111d] border border-white/[0.08] p-3 rounded-2xl flex flex-col gap-1">
                  <div className="flex items-center gap-1.5 text-cyan-400">
                    <Shield className="w-3.5 h-3.5" />
                    <span className="text-[9.5px] font-bold text-zinc-400 uppercase tracking-wider">Plan</span>
                  </div>
                  <span className="text-sm font-black text-cyan-300 font-mono uppercase">{activePlan}</span>
                </div>

                <div className="bg-[#0c111d] border border-white/[0.08] p-3 rounded-2xl flex flex-col gap-1">
                  <div className="flex items-center gap-1.5 text-amber-400">
                    <FileText className="w-3.5 h-3.5" />
                    <span className="text-[9.5px] font-bold text-zinc-400 uppercase tracking-wider">Exports</span>
                  </div>
                  <span className="text-base font-black text-amber-300 font-mono tabular-nums">{localExportsCount}</span>
                </div>
              </div>

              {/* Account Details Card */}
              <div className="bg-[#0c111d] border border-white/[0.08] rounded-2xl p-4 flex flex-col gap-3.5 shadow-lg">
                <div className="flex flex-col gap-1.5 text-left">
                  <label className="text-[10.5px] font-bold text-cyan-300 tracking-wider uppercase flex items-center gap-1.5">
                    <UserIcon className="w-3.5 h-3.5" /> Display Name
                  </label>
                  <input
                    type="text"
                    value={editDisplayName}
                    onChange={(e) => setEditDisplayName(e.target.value)}
                    placeholder="Apna naam likhein"
                    className="w-full bg-[#070a10] border border-white/[0.09] focus:border-cyan-400/60 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white placeholder-zinc-600 outline-none transition-all"
                  />
                </div>

                <div className="flex flex-col gap-1.5 text-left">
                  <label className="text-[10.5px] font-bold text-cyan-300 tracking-wider uppercase flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5 text-amber-400" /> AFX User ID
                    </span>
                    <span className="text-[9.5px] text-zinc-500 font-mono uppercase">Optional</span>
                  </label>
                  <input
                    type="text"
                    value={editCustomUserId}
                    onChange={(e) => setEditCustomUserId(e.target.value)}
                    placeholder="E.g. @RJN12"
                    className="w-full bg-[#070a10] border border-white/[0.09] focus:border-amber-400/60 rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-amber-300 placeholder-zinc-600 outline-none transition-all"
                  />
                </div>

                {/* Gmail / Mobile Number Row */}
                <div className="bg-[#070a10] border border-white/[0.07] rounded-xl px-3.5 py-2.5 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/[0.07] flex items-center justify-center text-cyan-400 shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-bold text-zinc-400 tracking-wider block uppercase">
                      Gmail / Mobile
                    </span>
                    <span className="text-xs font-semibold text-zinc-100 truncate block mt-0.5 font-mono">
                      {contactOrEmail || (customUser ? `@${customUser.username}` : 'Not Signed In')}
                    </span>
                  </div>
                </div>
              </div>

              {/* OWNER-ONLY ADMIN CONSOLE TRIGGER */}
              {isOwner && onOpenAdminConsole && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAdminConsole();
                  }}
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs uppercase tracking-wider transition-all border border-white/10 flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                >
                  <Settings2 className="w-4 h-4" />
                  <span>Open Owner Admin Console</span>
                </button>
              )}
            </div>
          </div>

          {/* Sticky Bottom Action Bar */}
          <footer className="px-4 py-3 border-t border-white/[0.07] bg-[#0a0f1a]/95 backdrop-blur-xl shrink-0">
            <div className="max-w-xl w-full mx-auto flex items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={handleSignOut}
                className="px-4 py-2.5 flex items-center justify-center gap-1.5 border border-rose-500/25 hover:border-rose-500/45 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-bold text-xs rounded-xl transition-all cursor-pointer uppercase tracking-wider"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>

              <button
                type="button"
                onClick={handleSaveProfile}
                disabled={isSavingProfile}
                className="flex-1 sm:flex-none px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-zinc-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all active:scale-[0.99] disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5 shadow-[0_0_20px_rgba(16,185,129,0.25)]"
              >
                {isSavingProfile ? 'Saving...' : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Save Profile</span>
                  </>
                )}
              </button>
            </div>
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
