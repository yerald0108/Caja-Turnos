import { useToastStore } from './toast.store';

function show(kind: 'success' | 'error' | 'warning' | 'info') {
  return (title: string, message?: string): void => {
    useToastStore.getState().show(kind, title, message);
  };
}

export const toast = {
  success: show('success'),
  error: show('error'),
  warning: show('warning'),
  info: show('info'),
};