export type AppToastType = 'info' | 'success' | 'error' | 'warning';

export interface AppToastItem {
  id: number;
  message: string;
  type: AppToastType;
}

export interface AppConfirmOptions {
  title?: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
}

export interface AppConfirmRequest {
  id: number;
  message: string;
  options: AppConfirmOptions;
  resolve: (confirmed: boolean) => void;
}

type ToastListener = (toast: AppToastItem) => void;
type ConfirmListener = (req: AppConfirmRequest) => void;

let nextId = 1;
const toastListeners = new Set<ToastListener>();
const confirmListeners = new Set<ConfirmListener>();

export function subscribeAppToast(listener: ToastListener): () => void {
  toastListeners.add(listener);
  return () => {
    toastListeners.delete(listener);
  };
}

export function subscribeAppConfirm(listener: ConfirmListener): () => void {
  confirmListeners.add(listener);
  return () => {
    confirmListeners.delete(listener);
  };
}

function inferToastType(message: string): AppToastType {
  const lower = message.toLowerCase();
  if (
    lower.includes('error') ||
    lower.includes('failed') ||
    lower.includes('galat') ||
    lower.includes('unsupported') ||
    lower.includes('not found') ||
    lower.includes('nahi') ||
    lower.includes('limit reached') ||
    lower.includes('quota')
  ) {
    return 'error';
  }
  if (
    lower.includes('success') ||
    lower.includes('loaded') ||
    lower.includes('saved') ||
    lower.includes('copy ho') ||
    lower.includes('unlock ho') ||
    lower.includes('reset ho') ||
    lower.includes('updated') ||
    lower.includes('applied')
  ) {
    return 'success';
  }
  return 'info';
}

export function appToast(message: string, type?: AppToastType): void {
  const resolvedType = type ?? inferToastType(message);
  const item: AppToastItem = { id: nextId++, message, type: resolvedType };
  if (toastListeners.size === 0) {
    console.info(`[appToast:${resolvedType}]`, message);
    return;
  }
  toastListeners.forEach((fn) => fn(item));
}

export function appConfirm(
  message: string,
  options: AppConfirmOptions = {}
): Promise<boolean> {
  return new Promise((resolve) => {
    if (confirmListeners.size === 0) {
      resolve(window.confirm(message));
      return;
    }
    const req: AppConfirmRequest = {
      id: nextId++,
      message,
      options,
      resolve,
    };
    confirmListeners.forEach((fn) => fn(req));
  });
}

