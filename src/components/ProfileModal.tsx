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
          {/* Clean App Top Bar */}
          <header className="px-4 py-3 flex items-center justify-between gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-zinc-200 transition-all cursor-pointer active:scale-95 shrink-0"
              aria-label="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-bold text-white">Profile</span>
            <button
              type="button"
              onClick={handleSaveProfile}
              disabled={isSavingProfile}
              className="h-8 px-3.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs flex items-center gap-1 transition-all active:scale-95 disabled:opacity-50 cursor-pointer shrink-0"
            >
              {isSavingProfile ? 'Saving...' : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Save</span>
                </>
              )}
            </button>
          </header>

          {/* Scrollable App Profile Body */}
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <div className="max-w-lg w-full mx-auto px-4 pt-2 pb-10 flex flex-col gap-5">
              {/* Centered App Avatar & Identity Hero */}
              <div className="flex flex-col items-center text-center gap-2.5 py-2">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 p-[2px] shadow-[0_8px_28px_rgba(6,182,212,0.28)]">
                  <div className="w-full h-full rounded-full bg-[#0b101b] flex items-center justify-center text-2xl font-extrabold text-cyan-300">
                    {(editDisplayName || customUser?.username || firebaseUser?.email || 'A')[0].toUpperCase()}
                  </div>
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white leading-tight">
                    {editDisplayName || customUser?.username || 'AFX User'}
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {customUser ? `@${customUser.username}` : ''}
                    {customUser && contactOrEmail ? ' · ' : ''}
                    {contactOrEmail || (!customUser ? 'Guest Account' : '')}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10.5px] font-bold text-cyan-300 bg-cyan-500/12 border border-cyan-400/25 px-2.5 py-0.5 rounded-full uppercase">
                    {activePlan}
                  </span>
                  {isOwner && (
                    <span className="text-[10.5px] font-bold text-amber-300 bg-amber-500/12 border border-amber-400/25 px-2.5 py-0.5 rounded-full uppercase">
                      Owner
                    </span>
                  )}
                </div>
              </div>

              {/* Clean Stats Pill Bar */}
              <div className="bg-[#0c111d] border border-white/[0.08] rounded-2xl grid grid-cols-3 divide-x divide-white/[0.06] py-3">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-base font-bold text-white tabular-nums">{projectsCount}</span>
                  <span className="text-[11px] text-zinc-400">Projects</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-sm font-bold text-cyan-300 uppercase leading-6">{activePlan}</span>
                  <span className="text-[11px] text-zinc-400">Plan</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-base font-bold text-amber-300 tabular-nums">{localExportsCount}</span>
                  <span className="text-[11px] text-zinc-400">Exports</span>
                </div>
              </div>

              {/* Account Details Group */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-zinc-400 px-1">Account Details</span>
                <div className="bg-[#0c111d] border border-white/[0.08] rounded-2xl divide-y divide-white/[0.06] overflow-hidden">
                  <div className="px-4 py-3 flex flex-col gap-1">
                    <label className="text-[11px] font-medium text-zinc-400 flex items-center gap-1.5">
                      <UserIcon className="w-3.5 h-3.5 text-cyan-400" /> Display Name
                    </label>
                    <input
                      type="text"
                      value={editDisplayName}
                      onChange={(e) => setEditDisplayName(e.target.value)}
                      placeholder="Apna naam likhein"
                      className="w-full bg-transparent text-sm font-semibold text-white placeholder-zinc-600 outline-none"
                    />
                  </div>

                  <div className="px-4 py-3 flex flex-col gap-1">
                    <label className="text-[11px] font-medium text-zinc-400 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Crown className="w-3.5 h-3.5 text-amber-400" /> AFX User ID
                      </span>
                      <span className="text-[10px] text-zinc-500">Optional</span>
                    </label>
                    <input
                      type="text"
                      value={editCustomUserId}
                      onChange={(e) => setEditCustomUserId(e.target.value)}
                      placeholder="E.g. @RJN12"
                      className="w-full bg-transparent text-sm font-mono font-semibold text-amber-300 placeholder-zinc-600 outline-none"
                    />
                  </div>

                  <div className="px-4 py-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-white/[0.05] flex items-center justify-center text-cyan-400 shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-[11px] text-zinc-400 block">Gmail / Mobile</span>
                      <span className="text-xs font-medium text-zinc-100 truncate block mt-0.5">
                        {contactOrEmail || (customUser ? `@${customUser.username}` : 'Not Signed In')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions List Group */}
              <div className="bg-[#0c111d] border border-white/[0.08] rounded-2xl divide-y divide-white/[0.06] overflow-hidden">
                {isOwner && onOpenAdminConsole && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAdminConsole();
                    }}
                    className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-white/[0.04] active:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-purple-500/15 text-purple-300 flex items-center justify-center shrink-0">
                        <Settings2 className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">Owner Admin Console</div>
                        <div className="text-[11px] text-zinc-400">Manage users &amp; plans</div>
                      </div>
                    </div>
                    <span className="text-zinc-500 text-sm">›</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full px-4 py-3.5 flex items-center gap-3 text-left hover:bg-rose-500/10 active:bg-rose-500/15 transition-colors cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-rose-500/15 text-rose-400 flex items-center justify-center shrink-0">
                    <LogOut className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-semibold text-rose-400">Log Out</span>
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
