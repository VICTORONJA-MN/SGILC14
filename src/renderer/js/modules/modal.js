import { el, qs, clear } from './dom.js';

let currentModalClickListener = null;

export function closeModal() {
  const root = qs('#modal-root');
  if (!root) return;

  if (currentModalClickListener) {
    root.removeEventListener('click', currentModalClickListener);
    currentModalClickListener = null;
  }

  root.setAttribute('aria-hidden', 'true');
  root.style.display = 'none';
  root.style.pointerEvents = 'none';
  root.style.visibility = 'hidden';
  root.style.removeProperty('overflow');
  clear(root);

  document.body.style.overflow = '';
  document.body.style.pointerEvents = '';
  document.body.style.userSelect = '';
  document.body.style.display = '';

  if (document.activeElement && document.activeElement.blur) {
    document.activeElement.blur();
  }
}

export function openModal({ title, bodyNode, footerNode }) {
  const root = qs('#modal-root');

  closeModal();

  const modal = el('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' }, [
    el('div', { class: 'modal-header' }, [
      el('div', { text: title || '' }),
      el('button', { class: 'btn', onClick: () => closeModal(), type: 'button' }, ['Cerrar'])
    ]),
    el('div', { class: 'modal-body' }, [bodyNode || el('div')]),
    el('div', { class: 'modal-footer' }, [footerNode || el('div')])
  ]);

  root.appendChild(modal);
  root.setAttribute('aria-hidden', 'false');
  root.style.display = 'grid';
  root.style.pointerEvents = 'auto';
  root.style.visibility = 'visible';

  document.body.style.overflow = 'hidden';
  document.body.style.pointerEvents = 'none';

  currentModalClickListener = (e) => {
    if (e.target === root) {
      closeModal();
    }
  };

  root.addEventListener('click', currentModalClickListener);

  setTimeout(() => {
    const firstInput = modal.querySelector('input, textarea, select');
    if (firstInput && !firstInput.disabled) {
      firstInput.focus();
    }
  }, 50);
}

export function confirmModal({ title, message, confirmText = 'Confirmar', cancelText = 'Cancelar' }) {
  return new Promise((resolve) => {
    const textNode = el('div', { class: 'hint', text: message });
    const confirmBtn = el('button', { class: 'btn danger', type: 'button' }, [confirmText]);
    const cancelBtn = el('button', { class: 'btn', type: 'button' }, [cancelText]);

    confirmBtn.addEventListener('click', () => {
      closeModal();
      resolve(true);
    });

    cancelBtn.addEventListener('click', () => {
      closeModal();
      resolve(false);
    });

    openModal({
      title: title || 'Confirmar acción',
      bodyNode: textNode,
      footerNode: el('div', { style: 'display:flex;gap:10px;justify-content:flex-end;' }, [cancelBtn, confirmBtn])
    });
  });
}