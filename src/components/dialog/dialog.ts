import { useDialogStore, type DialogTone } from './dialog.store';

let nextId = 1;

type ConfirmOptions = {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** "danger" pinta el botón de rojo. Úsalo para descartar, archivar o reemplazar datos. */
  tone?: DialogTone;
};

type NotifyOptions = {
  title: string;
  message?: string;
  buttonLabel?: string;
  tone?: DialogTone;
};

function open(
  options: {
    title: string;
    message?: string;
    confirmLabel: string;
    cancelLabel: string | null;
    tone: DialogTone;
  },
): Promise<boolean> {
  return new Promise((resolve) => {
    const id = nextId;
    nextId += 1;
    useDialogStore.getState().enqueue({
      id,
      tone: options.tone,
      title: options.title,
      message: options.message ?? null,
      confirmLabel: options.confirmLabel,
      cancelLabel: options.cancelLabel,
      resolve,
    });
  });
}

/** Pregunta algo al usuario. Devuelve true si confirma y false si cancela o toca afuera. */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return open({
    title: options.title,
    message: options.message,
    confirmLabel: options.confirmLabel ?? 'Aceptar',
    cancelLabel: options.cancelLabel ?? 'Cancelar',
    tone: options.tone ?? 'default',
  });
}

/** Muestra un mensaje con un solo botón. Termina cuando el usuario lo cierra. */
export async function notifyDialog(options: NotifyOptions): Promise<void> {
  await open({
    title: options.title,
    message: options.message,
    confirmLabel: options.buttonLabel ?? 'Entendido',
    cancelLabel: null,
    tone: options.tone ?? 'default',
  });
}