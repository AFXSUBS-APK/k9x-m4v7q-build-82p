import { doc, getDoc, setDoc, updateDoc, collection, getDocs, deleteDoc } from 'firebase/firestore';
import { db, OperationType, handleFirestoreError, withTimeout, isWriteQuotaExceeded, isOwnerEmail } from './firebase';
import { Project, Subtitle, ASSStyle } from './subtitleUtils';
import { get, set as idbSet, del } from 'idb-keyval';

export interface CustomUserTelegramPrefs {
  botToken: string;
  channelId: string;
  format: 'original' | 'ass' | 'srt' | 'vtt';
  captionTemplate: string;
  updatedAt?: string;
}

export interface UserAccount {
  username: string; // e.g. "rahul123"
  displayName: string;
  contact?: string; // Gmail or Mobile Number
  passwordHash: string;
  plan: 'FREE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'ULTRA';
  createdAt: string;
  lastLoginAt: string;
  telegramPrefs?: CustomUserTelegramPrefs;
}

const LOCAL_ACCOUNTS_KEY = 'afx_local_sub_accounts_v1';

function getLocalAccountsMap(): Record<string, UserAccount> {
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveLocalAccount(user: UserAccount): void {
  try {
    const map = getLocalAccountsMap();
    map[user.username] = user;
    localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

const PASSWORD_SALT = 'SEROX_SUB_AFX_2026_SALT_';

export async function hashPassword(password: string): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(PASSWORD_SALT + password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export function sanitizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
}

export function sanitizeDisplayUsername(raw: string): string {
  return raw.trim().replace(/[^a-zA-Z0-9_]/g, '');
}

export function normalizeContactKey(rawContact: string): string {
  const trimmed = (rawContact || '').trim().toLowerCase();
  if (!trimmed) return '';
  if (trimmed.includes('@')) {
    const cleanedEmail = trimmed.replace(/\s+/g, '');
    return /^[a-z0-9_\-.@]+$/.test(cleanedEmail) ? cleanedEmail : '';
  }
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 6 ? digits : '';
}

const STORAGE_KEY = 'afx_active_custom_user';

export function getStoredUser(): UserAccount | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setStoredUser(user: UserAccount | null): void {
  if (user) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(STORAGE_KEY);
  }
}

/**
 * Register a new user account with Username & Password (Bina Gmail ke)
 */
export async function registerAccount(
  rawUsername: string,
  rawPassword: string,
  rawContact?: string
): Promise<{ success: boolean; message: string; user?: UserAccount }> {
  const username = sanitizeUsername(rawUsername);
  if (!username || username.length < 3) {
    return { success: false, message: 'Username kam se kam 3 characters ka hona chahiye (letters, numbers ya underscore)!' };
  }
  if (!rawPassword || rawPassword.length < 4) {
    return { success: false, message: 'Password kam se kam 4 characters ka hona chahiye!' };
  }

  const contact = (rawContact || '').trim();
  const displayUsername = sanitizeDisplayUsername(rawUsername) || username;
  const passwordHash = await hashPassword(rawPassword);
  const nowIso = new Date().toISOString();
  const resolvedPlan = isOwnerEmail(contact) ? 'ULTRA' : 'FREE';
  const newUser: UserAccount = {
    username,
    displayName: displayUsername,
    contact,
    passwordHash,
    plan: resolvedPlan,
    createdAt: nowIso,
    lastLoginAt: nowIso
  };

  try {
    const userRef = doc(db, 'sub_accounts', username);
    const existingSnap = await withTimeout(getDoc(userRef), 4000);
    if (existingSnap.exists()) {
      return { 
        success: false, 
        message: `Username "${displayUsername}" pehle se maujood hai! Kripya koi doosra username chunein ya Login karein.` 
      };
    }

    if (!isWriteQuotaExceeded()) {
      await withTimeout(setDoc(userRef, newUser), 4500);
      const contactKey = normalizeContactKey(contact);
      if (contactKey && contactKey !== username) {
        void withTimeout(
          setDoc(doc(db, 'sub_accounts', contactKey), { username: contactKey, linkedUsername: username }),
          3500
        ).catch(() => {});
      }
    }

    saveLocalAccount(newUser);
    setStoredUser(newUser);

    return { 
      success: true, 
      message: `Account successfully ban gaya! Welcome ${newUser.username}`, 
      user: newUser 
    };
  } catch (err: any) {
    const msg = String(err?.message || '').toLowerCase();
    const code = String(err?.code || '').toLowerCase();
    if (
      code.includes('permission-denied') ||
      msg.includes('permission') ||
      msg.includes('timed out') ||
      msg.includes('offline')
    ) {
      const localMap = getLocalAccountsMap();
      if (localMap[username]) {
        return {
          success: false,
          message: `Username "${username}" pehle se is device par maujood hai! Login karein.`
        };
      }
      saveLocalAccount(newUser);
      setStoredUser(newUser);
      return {
        success: true,
        message: `Account ban gaya! Welcome ${newUser.username}`,
        user: newUser
      };
    }
    handleFirestoreError(err, OperationType.CREATE, `sub_accounts/${username}`);
    return { 
      success: false, 
      message: `Account banane mein error aaya: ${err?.message || 'Server check karein'}` 
    };
  }
}

/**
 * Login using Username, Gmail, or Mobile Number + Password
 */
export async function loginAccount(
  rawIdentifier: string,
  rawPassword: string
): Promise<{ success: boolean; message: string; user?: UserAccount }> {
  const trimmedId = (rawIdentifier || '').trim();
  const username = sanitizeUsername(trimmedId);
  const contactKey = normalizeContactKey(trimmedId);
  if (!trimmedId || (!username && !contactKey)) {
    return { success: false, message: 'Kripya apna Username, Gmail ya Mobile Number enter karein!' };
  }
  if (!rawPassword) {
    return { success: false, message: 'Kripya apna Password enter karein!' };
  }

  const findInLocalMap = (): UserAccount | undefined => {
    const map = getLocalAccountsMap();
    if (username && map[username]) return map[username];
    const lower = trimmedId.toLowerCase();
    return Object.values(map).find((acc) => {
      const c = (acc.contact || '').trim().toLowerCase();
      if (!c) return false;
      if (c === lower) return true;
      return Boolean(contactKey && normalizeContactKey(c) === contactKey);
    });
  };

  try {
    let resolvedUsername = username;
    let data: UserAccount | undefined;

    // 1) Try direct contact lookup first if input looks like Gmail or Mobile Number
    if (contactKey && (trimmedId.includes('@') || /^\+?[0-9\s-]{6,}$/.test(trimmedId))) {
      const ptrSnap = await withTimeout(getDoc(doc(db, 'sub_accounts', contactKey)), 4000).catch(() => null);
      if (ptrSnap && ptrSnap.exists()) {
        const ptrData = ptrSnap.data() as any;
        if (ptrData?.linkedUsername) {
          resolvedUsername = ptrData.linkedUsername;
        }
      }
    }

    // 2) Fetch main account doc by resolvedUsername
    const userRef = resolvedUsername ? doc(db, 'sub_accounts', resolvedUsername) : null;
    const snap = userRef ? await withTimeout(getDoc(userRef), 4000) : null;
    data = snap && snap.exists() ? (snap.data() as UserAccount) : undefined;

    // 3) Fallback to local cache
    if (!data) {
      data = findInLocalMap();
      if (data) resolvedUsername = data.username;
    }

    if (!data) {
      return { 
        success: false, 
        message: `"${trimmedId}" se koi account nahi mila! Kripya check karein ya "Naya Account / Register" par click karein.` 
      };
    }

    const incomingHash = await hashPassword(rawPassword);

    if (data.passwordHash !== incomingHash) {
      return { 
        success: false, 
        message: 'Galat Password! Kripya apna sahi password enter karein.' 
      };
    }

    const nowIso = new Date().toISOString();
    const updatedUser: UserAccount = {
      ...data,
      lastLoginAt: nowIso
    };

    // Update lastLoginAt & ensure contact pointer exists in background
    if (snap && snap.exists() && userRef && !isWriteQuotaExceeded()) {
      withTimeout(updateDoc(userRef, { lastLoginAt: nowIso }), 3500).catch((err) => {
        handleFirestoreError(err, OperationType.UPDATE, `sub_accounts/${resolvedUsername}`);
      });
      const userContactKey = normalizeContactKey(data.contact || '');
      if (userContactKey && userContactKey !== data.username) {
        void withTimeout(
          setDoc(doc(db, 'sub_accounts', userContactKey), { username: userContactKey, linkedUsername: data.username }),
          3500
        ).catch(() => {});
      }
    }

    saveLocalAccount(updatedUser);
    setStoredUser(updatedUser);

    return { 
      success: true, 
      message: `Login successful! Welcome back, ${updatedUser.displayName || updatedUser.username}`, 
      user: updatedUser 
    };
  } catch (err: any) {
    const localUser = findInLocalMap();
    if (localUser) {
      const incomingHash = await hashPassword(rawPassword);
      if (localUser.passwordHash !== incomingHash) {
        return {
          success: false,
          message: 'Galat Password! Kripya apna sahi password enter karein.'
        };
      }
      const updatedUser: UserAccount = { ...localUser, lastLoginAt: new Date().toISOString() };
      saveLocalAccount(updatedUser);
      setStoredUser(updatedUser);
      return {
        success: true,
        message: `Login successful! Welcome back, ${updatedUser.displayName || updatedUser.username}`,
        user: updatedUser
      };
    }
    console.error('Login failed:', err);
    return { 
      success: false, 
      message: `Login mein error aaya: ${err?.message || 'Check connection'}` 
    };
  }
}

/**
 * Sync / Save a Project to Cloud Firestore for this user
 */
export async function saveProjectToCloud(
  username: string,
  project: Project,
  projectData: {
    assHeader?: string;
    assStyles?: string;
    assStylesList?: ASSStyle[];
    playResX?: number;
    playResY?: number;
    layoutResX?: number;
    layoutResY?: number;
    wrapStyle?: number;
    subtitles?: Subtitle[];
  }
): Promise<boolean> {
  const clean = sanitizeUsername(username);
  if (!clean || !project?.id || isWriteQuotaExceeded()) return false;

  try {
    const projDocRef = doc(db, 'sub_accounts', clean, 'projects', project.id);
    const payload = {
      id: project.id,
      name: project.name || 'Untitled_Project',
      lastModified: project.lastModified || Date.now(),
      subtitleCount: projectData.subtitles?.length ?? project.subtitleCount ?? 0,
      readyCount: projectData.subtitles?.length ?? project.readyCount ?? 0,
      assHeader: projectData.assHeader || '',
      assStyles: projectData.assStyles || '',
      assStylesList: projectData.assStylesList || [],
      playResX: projectData.playResX || 1280,
      playResY: projectData.playResY || 720,
      layoutResX: projectData.layoutResX || 1280,
      layoutResY: projectData.layoutResY || 720,
      wrapStyle: projectData.wrapStyle || 0,
      subtitles: projectData.subtitles || [],
      updatedAt: new Date().toISOString()
    };

    await withTimeout(setDoc(projDocRef, payload), 4500);
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `sub_accounts/${clean}/projects/${project.id}`);
    return false;
  }
}

/**
 * Fetch all projects belonging to this username from Cloud Firestore
 */
export async function fetchUserProjectsFromCloud(username: string): Promise<{
  projects: Project[];
  projectDetails: Record<string, any>;
}> {
  const clean = sanitizeUsername(username);
  if (!clean) return { projects: [], projectDetails: {} };

  try {
    const colRef = collection(db, 'sub_accounts', clean, 'projects');
    const snap = await withTimeout(getDocs(colRef), 4000);

    const projects: Project[] = [];
    const projectDetails: Record<string, any> = {};

    snap.forEach(docSnap => {
      const d = docSnap.data();
      const proj: Project = {
        id: d.id || docSnap.id,
        name: d.name || 'Untitled',
        lastModified: d.lastModified || Date.now(),
        subtitleCount: d.subtitleCount || d.subtitles?.length || 0,
        readyCount: d.readyCount || d.subtitles?.length || 0
      };
      projects.push(proj);
      projectDetails[proj.id] = d;
    });

    // Sort newest lastModified first
    projects.sort((a, b) => (b.lastModified || 0) - (a.lastModified || 0));

    return { projects, projectDetails };
  } catch (err) {
    console.warn('Error fetching projects from cloud:', err);
    return { projects: [], projectDetails: {} };
  }
}

/**
 * Delete a project from Cloud Firestore
 */
export async function deleteProjectFromCloud(username: string, projectId: string): Promise<boolean> {
  const clean = sanitizeUsername(username);
  if (!clean || !projectId || isWriteQuotaExceeded()) return false;

  try {
    const projDocRef = doc(db, 'sub_accounts', clean, 'projects', projectId);
    await withTimeout(deleteDoc(projDocRef), 4000);
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `sub_accounts/${clean}/projects/${projectId}`);
    return false;
  }
}

/**
 * Save Telegram settings to Cloud Firestore for a custom username account
 */
export async function saveCustomUserTelegramPrefs(
  username: string,
  prefs: CustomUserTelegramPrefs
): Promise<boolean> {
  const clean = sanitizeUsername(username);
  if (!clean) return false;

  const cleanPrefs: CustomUserTelegramPrefs = {
    botToken: (prefs.botToken || '').slice(0, 150),
    channelId: (prefs.channelId || '').slice(0, 120),
    format: prefs.format === 'ass' || prefs.format === 'srt' || prefs.format === 'vtt' || prefs.format === 'original' ? prefs.format : 'original',
    captionTemplate: (prefs.captionTemplate || '').slice(0, 300),
    updatedAt: new Date().toISOString()
  };

  // Update local cache immediately
  const localMap = getLocalAccountsMap();
  if (localMap[clean]) {
    const updatedLocal = { ...localMap[clean], telegramPrefs: cleanPrefs };
    saveLocalAccount(updatedLocal);
  }
  const active = getStoredUser();
  if (active && active.username === clean) {
    setStoredUser({ ...active, telegramPrefs: cleanPrefs });
  }

  if (isWriteQuotaExceeded()) return false;
  try {
    const userRef = doc(db, 'sub_accounts', clean);
    await withTimeout(
      setDoc(userRef, { username: clean, telegramPrefs: cleanPrefs }, { merge: true }),
      4500
    );
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `sub_accounts/${clean}`);
    return false;
  }
}

/**
 * Fetch latest custom account document (contact, plan, telegramPrefs) from Cloud Firestore
 */
export async function fetchCustomUserProfile(username: string): Promise<UserAccount | null> {
  const clean = sanitizeUsername(username);
  if (!clean) return null;
  try {
    const userRef = doc(db, 'sub_accounts', clean);
    const snap = await withTimeout(getDoc(userRef), 4000);
    if (!snap.exists()) return null;
    const data = snap.data() as UserAccount;
    saveLocalAccount(data);
    const active = getStoredUser();
    if (active && active.username === clean) {
      setStoredUser(data);
    }
    return data;
  } catch {
    return null;
  }
}
