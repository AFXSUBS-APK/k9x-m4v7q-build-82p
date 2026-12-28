import { doc, getDoc, setDoc, updateDoc, collection, getDocs, deleteDoc } from 'firebase/firestore';
import { db, OperationType, handleFirestoreError, withTimeout, isWriteQuotaExceeded } from './firebase';
import { Project, Subtitle, ASSStyle } from './subtitleUtils';
import { get, set as idbSet, del } from 'idb-keyval';

export interface UserAccount {
  username: string; // e.g. "rahul123"
  displayName: string;
  passwordHash: string;
  plan: 'FREE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'ULTRA';
  createdAt: string;
  lastLoginAt: string;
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
  displayName?: string
): Promise<{ success: boolean; message: string; user?: UserAccount }> {
  const username = sanitizeUsername(rawUsername);
  if (!username || username.length < 3) {
    return { success: false, message: 'Username kam se kam 3 characters ka hona chahiye (letters, numbers ya underscore)!' };
  }
  if (!rawPassword || rawPassword.length < 4) {
    return { success: false, message: 'Password kam se kam 4 characters ka hona chahiye!' };
  }

  try {
    const userRef = doc(db, 'sub_accounts', username);
    const existingSnap = await withTimeout(getDoc(userRef), 4000);
    if (existingSnap.exists()) {
      return { 
        success: false, 
        message: `Username "${username}" pehle se maujood hai! Kripya koi doosra username chunein ya Login karein.` 
      };
    }

    const passwordHash = await hashPassword(rawPassword);
    const nowIso = new Date().toISOString();
    const newUser: UserAccount = {
      username,
      displayName: displayName?.trim() || username,
      passwordHash,
      plan: 'FREE',
      createdAt: nowIso,
      lastLoginAt: nowIso
    };

    if (isWriteQuotaExceeded()) {
      return {
        success: false,
        message: 'Aaj ka server write quota full ho gaya hai. Kripya kal dobara try karein.'
      };
    }

    await withTimeout(setDoc(userRef, newUser), 4500);
    setStoredUser(newUser);

    return { 
      success: true, 
      message: `Account successfully ban gaya! Welcome ${newUser.displayName}`, 
      user: newUser 
    };
  } catch (err: any) {
    handleFirestoreError(err, OperationType.CREATE, `sub_accounts/${username}`);
    return { 
      success: false, 
      message: `Account banane mein error aaya: ${err?.message || 'Server check karein'}` 
    };
  }
}

/**
 * Login using Username and Password (Bina Gmail ke)
 */
export async function loginAccount(
  rawUsername: string,
  rawPassword: string
): Promise<{ success: boolean; message: string; user?: UserAccount }> {
  const username = sanitizeUsername(rawUsername);
  if (!username) {
    return { success: false, message: 'Kripya apna Username enter karein!' };
  }
  if (!rawPassword) {
    return { success: false, message: 'Kripya apna Password enter karein!' };
  }

  try {
    const userRef = doc(db, 'sub_accounts', username);
    const snap = await withTimeout(getDoc(userRef), 4000);

    if (!snap.exists()) {
      return { 
        success: false, 
        message: `Username "${username}" nahi mila! Kripya spelling check karein ya "Naya Account Banayein" par click karein.` 
      };
    }

    const data = snap.data() as UserAccount;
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

    // Update lastLoginAt in background (skip when quota exceeded)
    if (!isWriteQuotaExceeded()) {
      withTimeout(updateDoc(userRef, { lastLoginAt: nowIso }), 3500).catch((err) => {
        handleFirestoreError(err, OperationType.UPDATE, `sub_accounts/${username}`);
      });
    }

    setStoredUser(updatedUser);

    return { 
      success: true, 
      message: `Login successful! Welcome back, ${updatedUser.displayName || updatedUser.username}`, 
      user: updatedUser 
    };
  } catch (err: any) {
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
