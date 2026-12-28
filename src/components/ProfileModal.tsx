import React, { useEffect, useState } from 'react';
import {
  X, Check, Shield, User as UserIcon,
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

  const isOwner = isOwnerEmail(firebaseUser?.email);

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
    if (!firebaseUser) return;
    if (!editDisplayName.trim()) {
      showToast('Mera bhai, display name khali nahi ho sakta!', 'error');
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
      showToast('Mera bhai, kripya unique User ID (Naam ID) jarur set karein! (E.g. @RJN12)', 'error');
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
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/85 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className="bg-[#0b0e14] border border-white/[0.08] w-full max-w-md rounded-2xl overflow-hidden shadow-2xl relative z-10 select-none flex flex-col"
          >
            <div className="p-6 flex flex-col gap-5">
              {/* Header Row */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                    <UserIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white tracking-tight uppercase">
                      Profile Settings
                    </h2>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] font-mono font-bold tracking-wider text-[#818cf8] uppercase">
                        {userProfile?.plan || 'FREE'} MEMBER
                      </span>
                      {isOwner && (
                        <span className="text-[9px] font-mono font-bold text-amber-300 bg-amber-500/10 border border-amber-500/25 px-1.5 py-0.5 rounded uppercase tracking-wider">
                          OWNER
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 text-zinc-500 hover:text-white rounded-lg hover:bg-white/[0.04] transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="h-px bg-white/[0.06] -mx-6" />

              {/* Profile Editable Form */}
              <div className="bg-[#101321] border border-white/[0.06] rounded-xl p-4 flex flex-col gap-3.5">
                <div className="flex flex-col gap-1.5 text-left">
                  <label className="text-[10px] font-bold text-[#818cf8] tracking-wider uppercase flex items-center gap-1.5">
                    <UserIcon className="w-3.5 h-3.5 text-blue-400" /> Display Name
                  </label>
                  <input
                    type="text"
                    value={editDisplayName}
                    onChange={(e) => setEditDisplayName(e.target.value)}
                    placeholder="Apna naam likhein"
                    className="w-full bg-[#161a2e] border border-white/[0.08] focus:border-purple-500/50 rounded-lg px-3 py-2 text-xs font-semibold text-white placeholder-zinc-500 outline-none transition-all"
                  />
                </div>

                <div className="flex flex-col gap-1.5 text-left">
                  <label className="text-[10px] font-bold text-[#818cf8] tracking-wider uppercase flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5 text-amber-400" /> AFX User ID (Naam ID)
                    </span>
                    {!userProfile?.customUserId && (
                      <span className="text-[9px] text-rose-400 font-mono uppercase">Optional</span>
                    )}
                  </label>
                  <input
                    type="text"
                    value={editCustomUserId}
                    onChange={(e) => setEditCustomUserId(e.target.value)}
                    placeholder="E.g. @RJN12"
                    className="w-full bg-[#161a2e] border border-white/[0.08] focus:border-amber-500/50 rounded-lg px-3 py-2 text-xs font-mono font-bold text-amber-300 placeholder-zinc-500 outline-none transition-all"
                  />
                </div>

                <div className="h-px bg-white/[0.05]" />

                <div className="flex items-center gap-3 text-left">
                  <div className="w-8 h-8 rounded-lg bg-white/[0.03] border border-white/[0.06] flex items-center justify-center text-zinc-400 shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-bold text-[#818cf8] tracking-wider block uppercase">
                      {customUser ? 'Account Username' : 'Google Gmail'}
                    </span>
                    <span className="text-xs font-semibold text-[#9aa8c2] truncate block mt-0.5 font-mono">
                      {customUser ? `@${customUser.username}` : (firebaseUser?.email || 'Not Signed In')}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSaveProfile}
                  disabled={isSavingProfile}
                  className="w-full mt-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider rounded-lg transition-all active:scale-[0.99] disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {isSavingProfile ? 'Saving...' : (
                    <>
                      <Check className="w-3.5 h-3.5" /> Save Profile
                    </>
                  )}
                </button>
              </div>

              {/* OWNER-ONLY ADMIN CONSOLE TRIGGER */}
              {isOwner && onOpenAdminConsole && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAdminConsole();
                  }}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs uppercase tracking-wider transition-all border border-white/10 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Settings2 className="w-4 h-4" />
                  <span>Open Owner Admin Console</span>
                </button>
              )}

              {/* Dual Stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#101321] border border-white/[0.06] p-3.5 rounded-xl flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-pink-500/10 border border-pink-500/15 flex items-center justify-center text-pink-400 shrink-0">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider block">
                      Projects
                    </span>
                    <span className="text-base font-bold text-white font-mono tabular-nums block">
                      {projectsCount}
                    </span>
                  </div>
                </div>

                <div className="bg-[#101321] border border-white/[0.06] p-3.5 rounded-xl flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/15 flex items-center justify-center text-cyan-400 shrink-0">
                    <Shield className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider block">
                      Active Plan
                    </span>
                    <span className="text-sm font-bold text-cyan-400 font-mono block uppercase">
                      {userProfile?.plan || 'FREE'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-[#101321] border border-white/[0.06] px-4 py-3 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-semibold text-zinc-300">Export History</span>
                </div>
                <span className="text-xs font-bold font-mono tabular-nums text-amber-400">
                  {localExportsCount}
                </span>
              </div>

              <button
                type="button"
                onClick={handleSignOut}
                className="w-full flex items-center justify-center gap-2 border border-red-500/20 hover:border-red-500/40 bg-red-500/5 hover:bg-red-500/10 text-red-400 hover:text-red-300 font-bold text-xs py-2.5 rounded-xl transition-all cursor-pointer uppercase tracking-wider"
              >
                <LogOut className="w-4 h-4" /> Logout Account
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
