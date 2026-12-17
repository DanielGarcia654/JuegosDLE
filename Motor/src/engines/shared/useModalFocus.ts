import { useEffect, useRef } from 'react';

/**
 * Gestión de foco para los modales de los juegos (BUG-002).
 * Mientras hay un modal abierto: el resto de la página queda `inert` (el Tab no puede salir hacia
 * la navegación ni los enlaces de fondo), el foco entra al modal, Escape lo cierra y al cerrar el
 * foco vuelve al control que lo abrió.
 * `modalKey` identifica el modal abierto (null si no hay): al cambiar de modal se recalcula todo.
 */
export function useModalFocus(modalKey: string | null, onEscape: () => void) {
  const escRef = useRef(onEscape);
  escRef.current = onEscape;

  useEffect(() => {
    if (!modalKey) return;
    const trigger = document.activeElement as HTMLElement | null;
    const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]');
    const dialog = dialogs[dialogs.length - 1];
    const inerted: HTMLElement[] = [];

    if (dialog) {
      let node: HTMLElement = dialog;
      while (node.parentElement) {
        const parent: HTMLElement = node.parentElement;
        for (const sibling of Array.from(parent.children)) {
          if (sibling !== node && sibling instanceof HTMLElement && !sibling.inert) {
            sibling.inert = true;
            inerted.push(sibling);
          }
        }
        if (parent === document.body) break;
        node = parent;
      }
      dialog.setAttribute('tabindex', '-1');
      const first = dialog.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      (first ?? dialog).focus({ preventScroll: true });
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') escRef.current();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      inerted.forEach((el) => {
        el.inert = false;
      });
      if (trigger && document.contains(trigger)) trigger.focus({ preventScroll: true });
    };
  }, [modalKey]);
}
