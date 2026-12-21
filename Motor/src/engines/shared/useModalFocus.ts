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

    const FOCUSABLE =
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusables = () =>
      dialog ? Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => !el.hidden && el.offsetParent !== null) : [];

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        escRef.current();
        return;
      }
      if (e.key !== 'Tab' || !dialog) return;
      // Ciclo cerrado en ambos sentidos (BUG-002): Tab y Mayús+Tab nunca salen del diálogo.
      const items = focusables();
      if (items.length === 0) {
        e.preventDefault();
        dialog.focus({ preventScroll: true });
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement as HTMLElement | null;
      const inside = !!active && dialog.contains(active);
      if (e.shiftKey && (!inside || active === first || active === dialog)) {
        e.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!e.shiftKey && (!inside || active === last)) {
        e.preventDefault();
        first.focus({ preventScroll: true });
      }
    };
    // Si el foco llega fuera (p. ej. al body tras Mayús+Tab), regresarlo al diálogo.
    const onFocusIn = (e: FocusEvent) => {
      if (dialog && e.target instanceof Node && !dialog.contains(e.target)) {
        (focusables()[0] ?? dialog).focus({ preventScroll: true });
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocusIn);

    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocusIn);
      inerted.forEach((el) => {
        el.inert = false;
      });
      if (trigger && trigger !== document.body && document.contains(trigger)) {
        trigger.focus({ preventScroll: true });
      } else {
        // Apertura automática (primera visita): el foco va al primer control del juego, no al body.
        document
          .querySelector<HTMLElement>('main input:not([disabled]), main button:not([disabled]), main [href]')
          ?.focus({ preventScroll: true });
      }
    };
  }, [modalKey]);
}
