import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  X,
  Shield,
  Search,
  RefreshCw,
  Copy,
  Check,
  Crown,
  Users,
  Clock,
  Mail,
  Trash2,
  Download,
  AlertCircle,
  CheckCircle2,
  UserCheck,
  Lock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getDocsFromServer,
  onSnapshot,
  setDoc,
  updateDoc
} from 'firebase/firestore';
import {
  db,
  isOwnerEmail,
  normalizeEmail,
  normalizePlan,
  PLAN_TIERS,
  PlanTier,
  OperationType,
  handleFirestoreError,
  isWriteQuotaExceeded,
  isQuotaError,
  withTimeout
} from '../lib/firebase';

export interface AdminUserRecord {
  uid: string;
  email: string;
  emailLower: string;
  plan: PlanTier;
  planUpdatedAt?: string;
  planUpdatedBy?: string;
  displayName: string;
  photoURL?: string;
  customUserId?: string;
  createdAt?: string;
  lastLoginAt?: string;
  loginCount?: number;
  exportsCount?: number;
}

export interface EmailPlanRecord {
  id: string;
  email: string;
  plan: PlanTier;
  updatedAt: string;
  updatedBy?: string;
  note?: string;
}

interface AdminConsoleProps {
  isOpen: boolean;
  onClose: () => void;
  firebaseUser: any;
  onSyncCurrentUserPlan?: (plan: PlanTier, updatedAt: string) => void;
  currentAppVersionCode?: number;
  currentAppSignature?: string;
}

const TIER_STYLES: Record<PlanTier, { active: string; text: string; short: string }> = {
  FREE: {
    active: 'bg-zinc-700/80 text-white border-zinc-500/60',
    text: 'text-zinc-400',
    short: 'FREE'
  },
  SILVER: {
    active: 'bg-slate-200 text-slate-950 border-slate-100',
    text: 'text-slate-300',
    short: 'SILVER'
  },
  GOLD: {
    active: 'bg-amber-400 text-zinc-950 border-amber-300',
    text: 'text-amber-400',
    short: 'GOLD'
  },
  PLATINUM: {
    active: 'bg-cyan-400 text-zinc-950 border-cyan-300',
    text: 'text-cyan-400',
    short: 'PLATINUM'
  },
  ULTRA: {
    active: 'bg-purple-500 text-white border-purple-400',
    text: 'text-purple-400',
    short: 'ULTRA'
  }
};

function formatRelativeTime(iso?: string): string {
  if (!iso) return 'Never';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 'Unknown';
  const diffMs = Date.now() - ts;
  if (diffMs < 60_000) return 'Just now';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(ts).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

function formatExactDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

export function AdminConsole({
  isOpen,
  onClose,
  firebaseUser,
  onSyncCurrentUserPlan,
  currentAppVersionCode = 0,
  currentAppSignature = ''
}: AdminConsoleProps) {
  const ownerAllowed = isOwnerEmail(firebaseUser?.email) && firebaseUser?.emailVerified === true;

  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [emailGrants, setEmailGrants] = useState<EmailPlanRecord[]>([]);
  const [subAccounts, setSubAccounts] = useState<Array<{ id: string; username: string; displayName: string; contact: string; plan: PlanTier; createdAt: string; lastLoginAt: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [activeTab, setActiveTab] = useState<'users' | 'grants' | 'registered'>('users');
  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<'ALL' | 'PAID' | 'RECENT' | PlanTier>('ALL');

  // Direct Gmail Plan Assigner state
  const [targetEmail, setTargetEmail] = useState('');
  const [targetPlan, setTargetPlan] = useState<PlanTier>('GOLD');
  const [isApplyingEmailPlan, setIsApplyingEmailPlan] = useState(false);

  // Per-row busy indicator & feedback banner
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Remote APK Version Lock & Force Update state
  const [minVersionCodeInput, setMinVersionCodeInput] = useState<string>('0');
  const [forceDisableAll, setForceDisableAll] = useState<boolean>(false);
  const [lockMessageInput, setLockMessageInput] = useState<string>('Yeh purana APK band kar diya gaya hai. Naya APK lene ke liye Owner se contact karein.');
  const [updateUrlInput, setUpdateUrlInput] = useState<string>('');
  const [allowedSignatureInput, setAllowedSignatureInput] = useState<string>('');
  const [isSavingAppLock, setIsSavingAppLock] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen || !ownerAllowed) return;
    getDoc(doc(db, 'app_config', 'version'))
      .then((snap) => {
        if (snap.exists()) {
          const d = snap.data() as any;
          if (typeof d.minVersionCode === 'number') setMinVersionCodeInput(String(d.minVersionCode));
          if (typeof d.forceDisableAll === 'boolean') setForceDisableAll(d.forceDisableAll);
          if (typeof d.lockMessage === 'string' && d.lockMessage) setLockMessageInput(d.lockMessage);
          if (typeof d.updateUrl === 'string') setUpdateUrlInput(d.updateUrl);
          if (typeof d.allowedSignatureSha256 === 'string') setAllowedSignatureInput(d.allowedSignatureSha256);
        }
      })
      .catch(() => {});
  }, [isOpen, ownerAllowed]);

  const handleSaveAppLock = async (overrideMin?: number, overrideForce?: boolean, overrideSig?: string) => {
    if (!ownerAllowed) return;
    setIsSavingAppLock(true);
    try {
      const minVer = overrideMin !== undefined ? overrideMin : Math.max(0, parseInt(minVersionCodeInput, 10) || 0);
      const force = overrideForce !== undefined ? overrideForce : forceDisableAll;
      const sig = overrideSig !== undefined ? overrideSig : allowedSignatureInput.trim().toLowerCase();
      if (overrideMin !== undefined) setMinVersionCodeInput(String(overrideMin));
      if (overrideForce !== undefined) setForceDisableAll(overrideForce);
      if (overrideSig !== undefined) setAllowedSignatureInput(overrideSig);

      await setDoc(doc(db, 'app_config', 'version'), {
        minVersionCode: minVer,
        forceDisableAll: force,
        lockMessage: lockMessageInput.trim() || 'Yeh purana APK band kar diya gaya hai. Naya APK lene ke liye Owner se contact karein.',
        updateUrl: updateUrlInput.trim(),
        allowedSignatureSha256: sig,
        updatedAt: new Date().toISOString(),
        updatedBy: firebaseUser?.email || 'owner'
      }, { merge: true });
      showFeedback('success', `APK Lock saved! Min Build: #${minVer}${force ? ' (ALL LOCKED)' : ''}${sig ? ' · Signature Locked' : ''}`);
    } catch (err: any) {
      showFeedback('error', err?.message || 'APK Lock save karne mein error aaya.');
    } finally {
      setIsSavingAppLock(false);
    }
  };

  const showFeedback = useCallback((type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback((prev) => (prev?.message === message ? null : prev));
    }, 5000);
  }, []);

  const parseUserSnap = useCallback((docSnap: any): AdminUserRecord => {
    const data = docSnap.data() || {};
    const email = (data.email || '').trim();
    return {
      uid: docSnap.id,
      email,
      emailLower: normalizeEmail(data.emailLower || email),
      plan: normalizePlan(data.plan),
      planUpdatedAt: data.planUpdatedAt || '',
      planUpdatedBy: data.planUpdatedBy || '',
      displayName: data.displayName || email.split('@')[0] || 'Subscriber',
      photoURL: data.photoURL || '',
      customUserId: data.customUserId || '',
      createdAt: data.createdAt || '',
      lastLoginAt: data.lastLoginAt || data.planUpdatedAt || data.createdAt || '',
      loginCount: typeof data.loginCount === 'number' ? data.loginCount : 1,
      exportsCount: typeof data.exportsCount === 'number' ? data.exportsCount : 0
    };
  }, []);

  // Live Firestore listeners (strictly gated behind ownerAllowed && isOpen)
  useEffect(() => {
    if (!isOpen || !ownerAllowed) return;

    setLoading(true);
    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const list: AdminUserRecord[] = [];
        snap.forEach((d) => list.push(parseUserSnap(d)));
        list.sort((a, b) => {
          const tA = Date.parse(a.lastLoginAt || '') || 0;
          const tB = Date.parse(b.lastLoginAt || '') || 0;
          return tB - tA;
        });
        setUsers(list);
        setLoading(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'users');
        setLoading(false);
        showFeedback('error', `Users load error: ${err?.message || 'Permission check karein'}`);
      }
    );

    const unsubGrants = onSnapshot(
      collection(db, 'email_plans'),
      (snap) => {
        const list: EmailPlanRecord[] = [];
        snap.forEach((d) => {
          const data = d.data() || {};
          list.push({
            id: d.id,
            email: normalizeEmail(data.email || d.id),
            plan: normalizePlan(data.plan),
            updatedAt: data.updatedAt || '',
            updatedBy: data.updatedBy || '',
            note: data.note || ''
          });
        });
        list.sort((a, b) => (Date.parse(b.updatedAt || '') || 0) - (Date.parse(a.updatedAt || '') || 0));
        setEmailGrants(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'email_plans');
      }
    );

    const unsubSubAccounts = onSnapshot(
      collection(db, 'sub_accounts'),
      (snap) => {
        const list: Array<{ id: string; username: string; displayName: string; contact: string; plan: PlanTier; createdAt: string; lastLoginAt: string }> = [];
        snap.forEach((d) => {
          const data = d.data() || {};
          if (data.linkedUsername) return; // skip contact pointer docs
          list.push({
            id: d.id,
            username: data.username || d.id,
            displayName: data.displayName || data.username || d.id,
            contact: data.contact || '',
            plan: normalizePlan(data.plan),
            createdAt: data.createdAt || '',
            lastLoginAt: data.lastLoginAt || data.createdAt || ''
          });
        });
        list.sort((a, b) => (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0));
        setSubAccounts(list);
      },
      () => {}
    );

    return () => {
      unsubUsers();
      unsubGrants();
      unsubSubAccounts();
    };
  }, [isOpen, ownerAllowed, parseUserSnap, showFeedback]);

  const handleManualRefresh = async () => {
    if (!ownerAllowed || refreshing) return;
    setRefreshing(true);
    try {
      let usersSnap;
      let grantsSnap;
      try {
        [usersSnap, grantsSnap] = await Promise.all([
          getDocsFromServer(collection(db, 'users')),
          getDocsFromServer(collection(db, 'email_plans'))
        ]);
      } catch {
        [usersSnap, grantsSnap] = await Promise.all([
          getDocs(collection(db, 'users')),
          getDocs(collection(db, 'email_plans'))
        ]);
      }

      const nextUsers: AdminUserRecord[] = [];
      usersSnap.forEach((d) => nextUsers.push(parseUserSnap(d)));
      nextUsers.sort((a, b) => (Date.parse(b.lastLoginAt || '') || 0) - (Date.parse(a.lastLoginAt || '') || 0));
      setUsers(nextUsers);

      const nextGrants: EmailPlanRecord[] = [];
      grantsSnap.forEach((d) => {
        const data = d.data() || {};
        nextGrants.push({
          id: d.id,
          email: normalizeEmail(data.email || d.id),
          plan: normalizePlan(data.plan),
          updatedAt: data.updatedAt || '',
          updatedBy: data.updatedBy || '',
          note: data.note || ''
        });
      });
      nextGrants.sort((a, b) => (Date.parse(b.updatedAt || '') || 0) - (Date.parse(a.updatedAt || '') || 0));
      setEmailGrants(nextGrants);

      showFeedback('success', `Server se ${nextUsers.length} users aur ${nextGrants.length} Gmail grants sync ho gaye.`);
    } catch (err: any) {
      handleFirestoreError(err, OperationType.LIST, 'users');
      showFeedback('error', `Refresh failed: ${err?.message || 'Check connection'}`);
    } finally {
      setRefreshing(false);
    }
  };

  /**
   * Core Plan Updater:
   * Always updates BOTH:
   * 1) /email_plans/{emailLower} (canonical Gmail record, works pre-login & multi-device)
   * 2) Every matching /users/{uid} document (immediate live snapshot push to active sessions)
   */
  const applyPlanUpdate = async (rawEmail: string, nextPlan: PlanTier, specificUid?: string) => {
    if (!ownerAllowed) return;
    const cleanEmail = normalizeEmail(rawEmail);
    const ownerEmail = normalizeEmail(firebaseUser?.email);
    const nowIso = new Date().toISOString();

    let matchingUsers = users.filter((u) => {
      if (specificUid && u.uid === specificUid) return true;
      return cleanEmail.length > 0 && normalizeEmail(u.email) === cleanEmail;
    });

    // If not found in local snapshot state yet, query server collection as safety net
    if (matchingUsers.length === 0 && cleanEmail) {
      try {
        const serverUsersSnap = await getDocsFromServer(collection(db, 'users'));
        const found: AdminUserRecord[] = [];
        serverUsersSnap.forEach((d) => {
          const parsed = parseUserSnap(d);
          if (normalizeEmail(parsed.email) === cleanEmail || (specificUid && parsed.uid === specificUid)) {
            found.push(parsed);
          }
        });
        matchingUsers = found;
      } catch {
        // Proceed with email_plans write even if server list fallback fails
      }
    }

    if (!cleanEmail && matchingUsers.length === 0) {
      showFeedback('error', 'Valid Gmail address ya user select karein.');
      return;
    }

    if (isWriteQuotaExceeded()) {
      showFeedback('error', 'Aaj ka Firestore daily write quota full ho gaya hai. Quota kal reset hoga.');
      return;
    }

    const rowKey = specificUid || cleanEmail;
    setBusyKey(rowKey);

    try {
      // 1. Write canonical /email_plans/{emailLower} if valid email
      if (cleanEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        await withTimeout(
          setDoc(doc(db, 'email_plans', cleanEmail), {
            email: cleanEmail,
            plan: nextPlan,
            updatedAt: nowIso,
            updatedBy: ownerEmail || 'owner'
          }),
          4500
        );
      }

      // 2. Update all matching /users/{uid} docs directly
      for (const u of matchingUsers) {
        const userRef = doc(db, 'users', u.uid);
        const targetEmailLower = cleanEmail || normalizeEmail(u.email);
        const updatePayload = {
          uid: u.uid,
          email: u.email || targetEmailLower,
          emailLower: targetEmailLower,
          plan: nextPlan,
          planUpdatedAt: nowIso,
          planUpdatedBy: ownerEmail || 'owner'
        };
        try {
          await withTimeout(updateDoc(userRef, updatePayload), 4500);
        } catch (upErr: any) {
          if (upErr?.code === 'not-found') {
            await withTimeout(setDoc(userRef, updatePayload, { merge: true }), 4500);
          } else {
            throw upErr;
          }
        }

        if (u.uid === firebaseUser?.uid && onSyncCurrentUserPlan) {
          onSyncCurrentUserPlan(nextPlan, nowIso);
        }
      }

      if (matchingUsers.length > 0) {
        showFeedback(
          'success',
          `${cleanEmail || matchingUsers[0].displayName} ka plan ${nextPlan} Firestore par save ho gaya!`
        );
      } else {
        showFeedback(
          'success',
          `${cleanEmail} ke liye ${nextPlan} pre-assign ho gaya — login karte hi auto-activate hoga!`
        );
      }
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `users/${specificUid || cleanEmail}`);
      const msg = err?.message || String(err);
      if (isQuotaError(err) || isWriteQuotaExceeded()) {
        showFeedback('error', 'Aaj ka Firestore daily free-tier write quota full ho gaya hai. Kal reset hone par dobara try karein.');
      } else {
        showFeedback('error', `Plan update fail hua: ${msg || 'Firestore rules ya network check karein'}`);
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleQuickGmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeEmail(targetEmail);
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      showFeedback('error', 'Kripya sahi Gmail address likhein (e.g. user@gmail.com).');
      return;
    }
    setIsApplyingEmailPlan(true);
    try {
      await applyPlanUpdate(clean, targetPlan);
      setTargetEmail('');
    } finally {
      setIsApplyingEmailPlan(false);
    }
  };

  const handleDeleteEmailGrant = async (emailKey: string) => {
    if (!ownerAllowed) return;
    if (isWriteQuotaExceeded()) {
      showFeedback('error', 'Aaj ka Firestore daily write quota full ho gaya hai. Quota kal reset hoga.');
      return;
    }
    setBusyKey(`del:${emailKey}`);
    try {
      await withTimeout(deleteDoc(doc(db, 'email_plans', emailKey)), 4500);
      const matchingUsers = users.filter((u) => normalizeEmail(u.email) === emailKey && !isOwnerEmail(u.email));
      const nowIso = new Date().toISOString();
      const ownerEmail = normalizeEmail(firebaseUser?.email);
      for (const u of matchingUsers) {
        await withTimeout(
          updateDoc(doc(db, 'users', u.uid), {
            plan: 'FREE',
            planUpdatedAt: nowIso,
            planUpdatedBy: ownerEmail
          }),
          4500
        );
      }
      showFeedback('success', `${emailKey} ka Gmail grant remove kar diya gaya${matchingUsers.length ? ' aur account FREE par set hua' : ''}.`);
    } catch (err: any) {
      handleFirestoreError(err, OperationType.DELETE, `email_plans/${emailKey}`);
      showFeedback('error', isQuotaError(err) ? 'Aaj ka Firestore daily write quota full ho gaya hai.' : `Remove failed: ${err?.message || 'Error'}`);
    } finally {
      setBusyKey(null);
    }
  };

  const handleCopyText = (val: string, label: string) => {
    navigator.clipboard.writeText(val).then(() => {
      setCopiedId(val);
      setTimeout(() => setCopiedId((prev) => (prev === val ? null : prev)), 1500);
      showFeedback('success', `${label} copied.`);
    });
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      totalUsers: users.length,
      totalEmailGrants: emailGrants.length,
      users,
      emailGrants
    };
    navigator.clipboard.writeText(JSON.stringify(payload, null, 2)).then(() => {
      showFeedback('success', 'Users aur login report JSON clipboard par copy ho gaya.');
    });
  };

  // Effective grants lookup so admin sees any pending email_plan override too
  const grantByEmail = useMemo(() => {
    const map = new Map<string, EmailPlanRecord>();
    for (const g of emailGrants) {
      map.set(g.email, g);
    }
    return map;
  }, [emailGrants]);

  const metrics = useMemo(() => {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    let paidCount = 0;
    let activeToday = 0;
    for (const u of users) {
      if (u.plan !== 'FREE') paidCount++;
      const ts = Date.parse(u.lastLoginAt || '');
      if (!Number.isNaN(ts) && now - ts <= dayMs) activeToday++;
    }
    return {
      totalUsers: users.length,
      activeToday,
      paidCount,
      totalGrants: emailGrants.length
    };
  }, [users, emailGrants]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    return users.filter((u) => {
      if (tierFilter === 'PAID' && u.plan === 'FREE') return false;
      if (tierFilter === 'RECENT') {
        const ts = Date.parse(u.lastLoginAt || '');
        if (Number.isNaN(ts) || now - ts > dayMs) return false;
      } else if (tierFilter !== 'ALL' && tierFilter !== 'PAID' && u.plan !== tierFilter) {
        return false;
      }

      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q) ||
        (u.customUserId || '').toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery, tierFilter]);

  const filteredGrants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return emailGrants.filter((g) => !q || g.email.includes(q) || g.plan.toLowerCase().includes(q));
  }, [emailGrants, searchQuery]);

  // Hard client-side guard: never render admin console to non-owners
  if (!ownerAllowed) {
    if (isOpen && isOwnerEmail(firebaseUser?.email)) {
      return (
        <AnimatePresence>
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <div onClick={onClose} className="fixed inset-0 bg-black/80 backdrop-blur-sm" />
            <div className="relative z-10 max-w-md w-full bg-[#0b0e14] border border-amber-500/30 rounded-2xl p-6 text-center space-y-3 shadow-2xl">
              <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
              <h3 className="text-base font-bold text-white">Email Verification Required</h3>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Aapka email ({firebaseUser?.email}) Owner list me hai, lekin Google/Firebase ne <span className="font-mono text-amber-300">emailVerified</span> verify nahi kiya. Kripya logout karke dobara Google Sign-In karein.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </AnimatePresence>
      );
    }
    return null;
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-2 sm:p-4 select-none">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/85 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-5xl max-h-[92dvh] bg-[#0b0e14] border border-white/[0.09] rounded-2xl shadow-2xl flex flex-col overflow-hidden text-left"
          >
            {/* Top Bar */}
            <header className="px-4 sm:px-6 py-4 border-b border-white/[0.07] bg-[#0d1018] flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-300 shrink-0">
                  <Shield className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
                      Owner Admin Console
                    </h2>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-purple-300 bg-purple-500/10 border border-purple-500/25 px-1.5 py-0.5 rounded">
                      Owner Only
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 font-mono truncate">
                    {firebaseUser?.email} · Live Firestore Sync
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleManualRefresh}
                  disabled={refreshing}
                  className="px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-zinc-200 flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-zinc-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Export JSON</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] border border-transparent hover:border-white/[0.08] transition-colors cursor-pointer"
                  aria-label="Close Admin Console"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>
            </header>

            {/* Feedback Banner */}
            <AnimatePresence>
              {feedback && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className={`px-4 sm:px-6 py-2.5 text-xs font-medium flex items-center gap-2 border-b shrink-0 ${
                    feedback.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/20 text-rose-300'
                  }`}
                >
                  {feedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span className="flex-1">{feedback.message}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-6 flex flex-col gap-5">
              {/* Remote APK Lock & Force Update Control */}
              <div className="bg-[#10131d] border border-rose-500/25 rounded-xl p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-300">
                      <Lock className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">Old APK Lock &amp; Force Update</div>
                      <div className="text-[10.5px] text-zinc-400">
                        Purane APKs ko remotely band karein (Owner account hamesha unlocked rahega)
                      </div>
                    </div>
                  </div>
                  {currentAppVersionCode > 0 && (
                    <span className="text-[10.5px] font-mono font-bold text-cyan-300 bg-cyan-500/12 border border-cyan-500/25 px-2 py-0.5 rounded-full">
                      Your APK Build: #{currentAppVersionCode}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10.5px] font-semibold text-zinc-400">
                      Min Required Build # (isse niche wale band)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        value={minVersionCodeInput}
                        onChange={(e) => setMinVersionCodeInput(e.target.value)}
                        className="w-24 rounded-lg border border-white/[0.1] bg-[#090c14] px-2.5 py-1.5 text-xs font-mono text-white outline-none focus:border-cyan-400/60"
                      />
                      {currentAppVersionCode > 0 && (
                        <button
                          type="button"
                          disabled={isSavingAppLock}
                          onClick={() => handleSaveAppLock(currentAppVersionCode, false)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-200 text-[11px] font-bold cursor-pointer active:scale-95"
                        >
                          Lock &lt; #{currentAppVersionCode}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10.5px] font-semibold text-zinc-400">
                      New APK Link (optional)
                    </label>
                    <input
                      type="text"
                      value={updateUrlInput}
                      onChange={(e) => setUpdateUrlInput(e.target.value)}
                      placeholder="https://... (download link ya Telegram)"
                      className="w-full rounded-lg border border-white/[0.1] bg-[#090c14] px-2.5 py-1.5 text-xs text-white outline-none focus:border-cyan-400/60"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10.5px] font-semibold text-zinc-400">Lock Screen Message</label>
                  <input
                    type="text"
                    value={lockMessageInput}
                    onChange={(e) => setLockMessageInput(e.target.value)}
                    className="w-full rounded-lg border border-white/[0.1] bg-[#090c14] px-2.5 py-1.5 text-xs text-white outline-none focus:border-cyan-400/60"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[10.5px] font-semibold text-zinc-400">
                      Anti-Clone Signature SHA-256 (empty = allow any build)
                    </label>
                    {currentAppSignature && (
                      <button
                        type="button"
                        onClick={() => handleSaveAppLock(undefined, undefined, currentAppSignature.toLowerCase())}
                        className="text-[10px] font-bold text-cyan-300 hover:text-cyan-200 cursor-pointer"
                      >
                        Lock to My APK Signature
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={allowedSignatureInput}
                    onChange={(e) => setAllowedSignatureInput(e.target.value)}
                    placeholder={currentAppSignature ? `Current: ${currentAppSignature.slice(0, 20)}...` : 'Paste release keystore SHA-256 hex'}
                    className="w-full rounded-lg border border-white/[0.1] bg-[#090c14] px-2.5 py-1.5 text-[11px] font-mono text-cyan-200 outline-none focus:border-cyan-400/60"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setForceDisableAll((v) => !v)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                      forceDisableAll
                        ? 'bg-rose-500 text-white border-rose-400'
                        : 'bg-white/[0.04] text-zinc-300 border-white/[0.1] hover:text-white'
                    }`}
                  >
                    {forceDisableAll ? '🔒 Emergency Lock: ON (Sab Band)' : '🔓 Emergency Lock: OFF'}
                  </button>
                  <button
                    type="button"
                    disabled={isSavingAppLock}
                    onClick={() => handleSaveAppLock()}
                    className="px-4 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#070a10] text-xs font-extrabold cursor-pointer active:scale-95 disabled:opacity-50"
                  >
                    {isSavingAppLock ? 'Saving...' : 'Save Lock Settings'}
                  </button>
                </div>
              </div>

              {/* KPI Metrics Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-[#10131d] border border-white/[0.07] rounded-xl px-4 py-3 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-medium text-zinc-400">Logged-in Accounts</div>
                    <div className="text-xl font-bold text-white font-mono tabular-nums mt-0.5">
                      {metrics.totalUsers}
                    </div>
                  </div>
                  <Users className="w-4.5 h-4.5 text-zinc-500" />
                </div>

                <div className="bg-[#10131d] border border-white/[0.07] rounded-xl px-4 py-3 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-medium text-zinc-400">Active (Last 24h)</div>
                    <div className="text-xl font-bold text-emerald-400 font-mono tabular-nums mt-0.5">
                      {metrics.activeToday}
                    </div>
                  </div>
                  <Clock className="w-4.5 h-4.5 text-emerald-500/70" />
                </div>

                <div className="bg-[#10131d] border border-white/[0.07] rounded-xl px-4 py-3 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-medium text-zinc-400">Paid Plans</div>
                    <div className="text-xl font-bold text-amber-400 font-mono tabular-nums mt-0.5">
                      {metrics.paidCount}
                    </div>
                  </div>
                  <Crown className="w-4.5 h-4.5 text-amber-500/70" />
                </div>

                <div className="bg-[#10131d] border border-white/[0.07] rounded-xl px-4 py-3 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-medium text-zinc-400">Gmail Grants</div>
                    <div className="text-xl font-bold text-purple-300 font-mono tabular-nums mt-0.5">
                      {metrics.totalGrants}
                    </div>
                  </div>
                  <Mail className="w-4.5 h-4.5 text-purple-400/70" />
                </div>
              </div>

              {/* Direct Gmail Plan Updater */}
              <form
                onSubmit={handleQuickGmailSubmit}
                className="bg-[#10131d] border border-white/[0.08] rounded-xl p-4 flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-purple-400" />
                      Change or Pre-Assign Gmail Plan
                    </h3>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Kisi bhi Gmail ka plan seedhe change karein — active users par turant sync hoga aur naye users ke login karte hi activate ho jayega.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="flex-1 relative">
                    <input
                      type="email"
                      list="afx-known-emails"
                      value={targetEmail}
                      onChange={(e) => setTargetEmail(e.target.value)}
                      placeholder="user@gmail.com"
                      className="w-full bg-[#0b0e14] border border-white/[0.1] focus:border-purple-500/60 rounded-lg px-3.5 py-2 text-xs text-white placeholder-zinc-500 outline-none font-mono"
                    />
                    <datalist id="afx-known-emails">
                      {users.map((u) => (
                        <option key={u.uid} value={u.email} />
                      ))}
                    </datalist>
                  </div>

                  <div className="flex items-center gap-1 bg-[#0b0e14] border border-white/[0.1] rounded-lg p-1 shrink-0 overflow-x-auto">
                    {PLAN_TIERS.map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => setTargetPlan(tier)}
                        className={`px-2.5 py-1.5 rounded-md text-[10px] font-bold font-mono transition-colors cursor-pointer ${
                          targetPlan === tier
                            ? TIER_STYLES[tier].active
                            : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                        }`}
                      >
                        {tier}
                      </button>
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={isApplyingEmailPlan}
                    className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {isApplyingEmailPlan ? 'Updating...' : 'Apply Plan'}
                  </button>
                </div>
              </form>

              {/* Toolbar: Tabs + Search + Filter */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-1 bg-[#10131d] border border-white/[0.07] rounded-lg p-1 w-fit">
                  <button
                    type="button"
                    onClick={() => setActiveTab('users')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      activeTab === 'users'
                        ? 'bg-white/[0.1] text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Login Roster ({users.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('grants')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      activeTab === 'grants'
                        ? 'bg-white/[0.1] text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Gmail Grants ({emailGrants.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('registered')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      activeTab === 'registered'
                        ? 'bg-white/[0.1] text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Registered ({subAccounts.length})
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 flex-1 md:justify-end">
                  <div className="relative flex-1 md:flex-none md:w-64">
                    <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search Gmail, name, @ID, UID..."
                      className="w-full bg-[#10131d] border border-white/[0.08] focus:border-purple-500/50 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 outline-none"
                    />
                  </div>

                  {activeTab === 'users' && (
                    <select
                      value={tierFilter}
                      onChange={(e) => setTierFilter(e.target.value as any)}
                      className="bg-[#10131d] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 outline-none cursor-pointer"
                    >
                      <option value="ALL">All Plans</option>
                      <option value="PAID">Paid Only</option>
                      <option value="RECENT">Logged in 24h</option>
                      {PLAN_TIERS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Tab 1: Login Activity & Users Roster */}
              {activeTab === 'users' && (
                <div className="bg-[#10131d] border border-white/[0.07] rounded-xl overflow-hidden">
                  {loading ? (
                    <div className="py-12 text-center text-xs text-zinc-400 font-mono">
                      Loading logged-in accounts...
                    </div>
                  ) : filteredUsers.length === 0 ? (
                    <div className="py-12 text-center text-xs text-zinc-500">
                      Koi matching user nahi mila.
                    </div>
                  ) : (
                    <div className="divide-y divide-white/[0.06]">
                      {filteredUsers.map((u) => {
                        const rowIsOwner = isOwnerEmail(u.email);
                        const isSelf = u.uid === firebaseUser?.uid;
                        const grant = u.emailLower ? grantByEmail.get(u.emailLower) : undefined;
                        const isSaving = busyKey === u.uid || (u.emailLower && busyKey === u.emailLower);

                        return (
                          <div
                            key={u.uid}
                            className="p-3.5 sm:px-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors"
                          >
                            {/* Left: Identity & Login Metadata */}
                            <div className="flex items-start gap-3 min-w-0 flex-1">
                              {u.photoURL ? (
                                <img
                                  src={u.photoURL}
                                  referrerPolicy="no-referrer"
                                  alt={u.displayName}
                                  className="w-9 h-9 rounded-lg object-cover border border-white/[0.1] shrink-0"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded-lg bg-white/[0.05] border border-white/[0.1] flex items-center justify-center text-xs font-bold text-zinc-200 shrink-0 uppercase">
                                  {(u.displayName || u.email || 'U')[0]}
                                </div>
                              )}

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-xs sm:text-sm font-semibold text-white truncate">
                                    {u.displayName}
                                  </span>
                                  {rowIsOwner && (
                                    <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/25">
                                      Owner
                                    </span>
                                  )}
                                  {isSelf && (
                                    <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/25">
                                      You
                                    </span>
                                  )}
                                  {u.customUserId && (
                                    <span className="text-[11px] font-mono text-amber-300/90">
                                      {u.customUserId}
                                    </span>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-zinc-400 font-mono mt-0.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setTargetEmail(u.email);
                                      handleCopyText(u.email, 'Gmail');
                                    }}
                                    className="text-zinc-200 hover:text-purple-300 transition-colors truncate max-w-[230px] cursor-pointer text-left"
                                    title="Click to copy & select Gmail"
                                  >
                                    {u.email || 'No Email'}
                                  </button>
                                  <span className="text-zinc-600">·</span>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyText(u.uid, 'UID')}
                                    className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
                                    title="Copy Firebase UID"
                                  >
                                    <span>UID {u.uid.slice(0, 8)}</span>
                                    {copiedId === u.uid ? (
                                      <Check className="w-3 h-3 text-emerald-400" />
                                    ) : (
                                      <Copy className="w-2.5 h-2.5" />
                                    )}
                                  </button>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-zinc-400 mt-1 font-mono tabular-nums">
                                  <span className="text-emerald-400">
                                    Last Login: {formatExactDateTime(u.lastLoginAt)} ({formatRelativeTime(u.lastLoginAt)})
                                  </span>
                                  <span className="text-zinc-600">·</span>
                                  <span>Joined: {formatExactDateTime(u.createdAt)}</span>
                                  <span className="text-zinc-600">·</span>
                                  <span>Logins: {u.loginCount ?? 1}</span>
                                  {grant && grant.plan !== u.plan && (
                                    <>
                                      <span className="text-zinc-600">·</span>
                                      <span className="text-amber-300">
                                        Pending Grant: {grant.plan}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Right: Instant 5-Tier Plan Switcher */}
                            <div className="flex items-center gap-2 shrink-0">
                              {isSaving && (
                                <RefreshCw className="w-3.5 h-3.5 text-purple-400 animate-spin shrink-0" />
                              )}
                              <div className="flex items-center gap-1 bg-[#0b0e14] border border-white/[0.08] rounded-lg p-1 overflow-x-auto">
                                {PLAN_TIERS.map((tier) => {
                                  const active = u.plan === tier;
                                  return (
                                    <button
                                      key={tier}
                                      type="button"
                                      disabled={Boolean(isSaving)}
                                      onClick={() => {
                                        if (!active) {
                                          applyPlanUpdate(u.email, tier, u.uid);
                                        }
                                      }}
                                      className={`px-2 py-1 rounded text-[10px] font-bold font-mono transition-colors cursor-pointer disabled:opacity-50 ${
                                        active
                                          ? `${TIER_STYLES[tier].active} border`
                                          : 'text-zinc-400 hover:text-white hover:bg-white/[0.05] border border-transparent'
                                      }`}
                                    >
                                      {TIER_STYLES[tier].short}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: Canonical Gmail Grants */}
              {activeTab === 'grants' && (
                <div className="bg-[#10131d] border border-white/[0.07] rounded-xl overflow-hidden">
                  {filteredGrants.length === 0 ? (
                    <div className="py-12 text-center text-xs text-zinc-500">
                      Abhi koi Gmail plan grant saved nahi hai. Upar form se kisi bhi Gmail ka plan set karein.
                    </div>
                  ) : (
                    <div className="divide-y divide-white/[0.06]">
                      {filteredGrants.map((grant) => {
                        const linkedUser = users.find((u) => u.emailLower === grant.email);
                        const isBusy = busyKey === grant.email || busyKey === `del:${grant.email}`;

                        return (
                          <div
                            key={grant.id}
                            className="p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs sm:text-sm font-mono font-semibold text-white truncate">
                                  {grant.email}
                                </span>
                                <span className={`text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded border ${TIER_STYLES[grant.plan].active}`}>
                                  {grant.plan}
                                </span>
                                {linkedUser ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
                                    <UserCheck className="w-3 h-3" />
                                    {linkedUser.displayName} (Synced)
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-zinc-400 font-mono">
                                    Pending First Login
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-zinc-500 font-mono mt-1 tabular-nums">
                                Updated: {formatExactDateTime(grant.updatedAt)}
                                {grant.updatedBy ? ` · By: ${grant.updatedBy}` : ''}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <div className="flex items-center gap-1 bg-[#0b0e14] border border-white/[0.08] rounded-lg p-1">
                                {PLAN_TIERS.map((tier) => (
                                  <button
                                    key={tier}
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => {
                                      if (grant.plan !== tier) {
                                        applyPlanUpdate(grant.email, tier, linkedUser?.uid);
                                      }
                                    }}
                                    className={`px-2 py-1 rounded text-[10px] font-bold font-mono transition-colors cursor-pointer disabled:opacity-50 ${
                                      grant.plan === tier
                                        ? `${TIER_STYLES[tier].active} border`
                                        : 'text-zinc-400 hover:text-white hover:bg-white/[0.05] border border-transparent'
                                    }`}
                                  >
                                    {tier}
                                  </button>
                                ))}
                              </div>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDeleteEmailGrant(grant.email)}
                                className="p-2 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 border border-white/[0.06] hover:border-rose-500/25 transition-colors cursor-pointer disabled:opacity-50"
                                title="Remove Gmail plan grant"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'registered' && (
                <div className="bg-[#10131d] border border-white/[0.08] rounded-xl overflow-hidden">
                  {(() => {
                    const q = searchQuery.trim().toLowerCase();
                    const filtered = subAccounts.filter(
                      (acc) =>
                        !q ||
                        acc.username.toLowerCase().includes(q) ||
                        acc.displayName.toLowerCase().includes(q) ||
                        acc.contact.toLowerCase().includes(q)
                    );
                    if (filtered.length === 0) {
                      return (
                        <div className="py-12 px-4 text-center text-xs text-zinc-400">
                          Abhi koi Username/Contact registered account nahi mila.
                        </div>
                      );
                    }
                    return (
                      <div className="divide-y divide-white/[0.06]">
                        {filtered.map((acc) => (
                          <div key={acc.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-bold text-white">{acc.displayName}</span>
                                <span className="text-[10.5px] font-mono text-cyan-300">@{acc.username}</span>
                                <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${TIER_STYLES[acc.plan].active}`}>
                                  {acc.plan}
                                </span>
                              </div>
                              <div className="text-[11px] text-zinc-400 font-mono mt-0.5">
                                {acc.contact ? `${acc.contact} · ` : ''}
                                Registered: {acc.createdAt ? formatExactDateTime(acc.createdAt) : 'Unknown'}
                              </div>
                            </div>
                            <div className="text-[10.5px] text-zinc-500 font-mono">
                              Last Active: {acc.lastLoginAt ? formatExactDateTime(acc.lastLoginAt) : '—'}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
