//inventario.js
import { el, clear, formatDateTime } from '../dom.js';
import { openModal, closeModal, confirmModal } from '../modal.js';
import { store } from '../store.js';
import { resolveUploadSrc } from '../media.js';
import { success, error } from '../notify.js';

function estadoLabel(e) {
  if (e === 'activo') return 'Activo';
  if (e === 'mantenimiento') return 'Mantenimiento';
  if (e === 'baja') return 'Baja';
  return e || '';
}

const addSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
</svg>`;

const closeSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
</svg>`;

function iconBtn(svgStr) {
  const span = el('span', { 'aria-hidden': 'true', style: 'display:inline-flex;align-items:center;' });
  span.innerHTML = svgStr;
  return span;
}

function iconLabel(filename) {
  return filename
    .replace('.svg', '')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase());
}

// Ahora recibe los iconos ya cargados (síncrono)
function buildIconPicker({ selectedIconId, onChange, icons }) {
  const wrapper = el('div', { class: 'field span-2' });
  const label = el('label', { text: 'Ícono del equipo (opcional)' });
  wrapper.appendChild(label);

  if (!icons || icons.length === 0) {
    wrapper.appendChild(el('div', { class: 'hint', text: 'No hay íconos disponibles.' }));
    return wrapper;
  }

  let currentSelected = selectedIconId || null;

  const clearBtn = el('button', {
    type: 'button',
    class: 'btn',
    style: 'font-size:11px;padding:4px 10px;margin-bottom:8px;',
    text: 'Sin ícono',
    onClick: () => {
      currentSelected = null;
      onChange(null);
      grid.querySelectorAll('.icon-pick-item').forEach(n => n.classList.remove('selected'));
    }
  });
  wrapper.appendChild(clearBtn);

  const grid = el('div', {
    style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:8px;max-height:200px;overflow-y:auto;padding:4px;border:1px solid var(--border);border-radius:12px;background:var(--surface);'
  });

  icons.forEach(({ filename, svgContent }) => {
    const isSelected = filename === currentSelected;
    const item = el('div', {
      class: `icon-pick-item${isSelected ? ' selected' : ''}`,
      title: iconLabel(filename),
      style: `
        display:flex;flex-direction:column;align-items:center;gap:4px;
        padding:8px 4px;border-radius:10px;cursor:pointer;
        border:1.5px solid ${isSelected ? 'var(--primary)' : 'transparent'};
        background:${isSelected ? 'var(--surface-hover)' : 'transparent'};
        transition:all .15s ease;
      `,
      onClick: () => {
        currentSelected = filename;
        onChange(filename);
        grid.querySelectorAll('.icon-pick-item').forEach(n => {
          n.style.border = '1.5px solid transparent';
          n.style.background = 'transparent';
          n.classList.remove('selected');
        });
        item.style.border = '1.5px solid var(--primary)';
        item.style.background = 'var(--surface-hover)';
        item.classList.add('selected');
      }
    });

    const svgWrap = el('span', { style: 'width:28px;height:28px;color:var(--text);display:flex;align-items:center;justify-content:center;' });
    svgWrap.innerHTML = svgContent;

    const lbl = el('span', {
      style: 'font-size:9px;color:var(--muted);text-align:center;line-height:1.2;word-break:break-word;',
      text: iconLabel(filename)
    });

    item.appendChild(svgWrap);
    item.appendChild(lbl);
    grid.appendChild(item);
  });

  wrapper.appendChild(grid);
  return wrapper;
}

function renderIconSvg(svgContent, size = 40) {
  const wrap = el('div', {
    style: `width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;color:var(--muted);`
  });
  wrap.innerHTML = svgContent;
  return wrap;
}

// makeEquipoForm ahora recibe los íconos como parámetro (para evitar async dentro)
async function makeEquipoForm({ initial, onSubmit, iconsList }) {
  const data = initial || {
    nombre: '', serie: '', categoria: '', estado: 'activo',
    ubicacion: '', observaciones: '', foto_url: '', icon_id: null
  };

  const nombre        = el('input', { value: data.nombre || '' });
  const serie         = el('input', { value: data.serie || '' });
  const categoria     = el('input', { value: data.categoria || '' });
  const estado        = el('select', {}, [
    el('option', { value: 'activo',        text: 'activo',        selected: data.estado === 'activo' }),
    el('option', { value: 'mantenimiento', text: 'mantenimiento', selected: data.estado === 'mantenimiento' }),
    el('option', { value: 'baja',          text: 'baja',          selected: data.estado === 'baja' })
  ]);
  const ubicacion     = el('input', { value: data.ubicacion || '' });
  const observaciones = el('textarea', { rows: '4' }, [data.observaciones || '']);
  const fechaMantenimiento = el('input', { type: 'date', value: data.fecha_mantenimiento || '' });
  const file          = el('input', { type: 'file', accept: 'image/*' });
  const fotoInfo      = el('div', { class: 'hint', text: data.foto_url ? `Foto actual: ${data.foto_url}` : 'Sin foto.' });

  let selectedIconId = data.icon_id || null;

  const iconPicker = buildIconPicker({
    selectedIconId,
    onChange: (filename) => { selectedIconId = filename; },
    icons: iconsList || []   // Ahora síncrono
  });

  const form = el('div', { class: 'form' }, [
    el('div', { class: 'field span-2' }, [el('label', { text: 'Nombre *' }),       nombre]),
    el('div', { class: 'field' },        [el('label', { text: 'Serie' }),           serie]),
    el('div', { class: 'field' },        [el('label', { text: 'Categoría *' }),     categoria]),
    el('div', { class: 'field' },        [el('label', { text: 'Estado' }),          estado]),
    el('div', { class: 'field span-2' }, [el('label', { text: 'Ubicación' }),       ubicacion]),
    el('div', { class: 'field span-2' }, [el('label', { text: 'Observaciones' }),   observaciones]),
    el('div', { class: 'field' },        [el('label', { text: 'Próximo Mantenimiento (opcional)' }), fechaMantenimiento]),
    el('div', { class: 'field span-2' }, [el('label', { text: 'Foto (opcional)' }), file, fotoInfo]),
    iconPicker
  ]);

  async function readFileBase64(f) {
    const bytes = await f.arrayBuffer();
    let binary = '';
    const arr = new Uint8Array(bytes);
    const chunk = 0x8000;
    for (let i = 0; i < arr.length; i += chunk) {
      binary += String.fromCharCode.apply(null, arr.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  async function submit() {
    if (!nombre.value.trim() || !categoria.value.trim()) {
      error('Nombre y categoría son obligatorios.');
      return;
    }

    let foto_url = data.foto_url || null;
    const selected = file.files?.[0];
    if (selected) {
      const bytesBase64 = await readFileBase64(selected);
      const photoRes = await window.api.equipos.savePhoto({
        equipoId: data.id || null,
        originalName: selected.name,
        bytesBase64
      });
      if (!photoRes.ok) {
        error(photoRes.error || 'No se pudo guardar la foto.');
        return;
      }
      foto_url = photoRes.storedPath;
    }

    await onSubmit({
      id: data.id,
      nombre:       nombre.value.trim(),
      serie:        serie.value.trim(),
      categoria:    categoria.value.trim(),
      estado:       estado.value,
      ubicacion:    ubicacion.value.trim(),
      observaciones: observaciones.value.trim(),
      foto_url,
      icon_id:      selectedIconId,
      fecha_mantenimiento: fechaMantenimiento.value || null
    });
  }

  return { node: form, submit };
}

async function renderDetalle(equipo) {
  if (!equipo) {
    const body = el('div', { class: 'field', text: 'No se pudo cargar el equipo.' });
    const closeBtn = el('button', { class: 'btn', type: 'button', title: 'Cerrar', onClick: () => closeModal() });
    closeBtn.appendChild(iconBtn(closeSvg));
    openModal({
      title: 'Equipo no encontrado',
      bodyNode: body,
      footerNode: el('div', {}, [closeBtn])
    });
    return;
  }

  try {
    const equipoPhotoSrc = resolveUploadSrc(equipo.foto_url);
    let visualNode = el('div', { text: 'Sin foto' });
    if (equipoPhotoSrc) {
      visualNode = el('img', { src: equipoPhotoSrc });
      visualNode.addEventListener('error', () => {
        const fallbackNode = el('div', { text: 'Sin foto' });
        visualNode.replaceWith(fallbackNode);
      });
    } else if (equipo.icon_id) {
      try {
        const icons = await window.api.icons.list().catch(() => []);
        const found = icons.find(i => i.filename === equipo.icon_id);
        if (found) {
          const iconWrap = el('div', {
            style: 'width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:var(--muted);overflow:visible;'
          });
          iconWrap.innerHTML = scaleSvgContent(found.svgContent, 80, 80);
          visualNode = iconWrap;
        }
      } catch (iconErr) {
        console.warn('Error loading icon:', iconErr);
      }
    }

    const body = el('div', { class: 'form' }, [
      el('div', { class: 'span-2' }, [el('div', { class: 'equip-photo' }, [visualNode])]),
      el('div', { class: 'field' }, [el('label', { text: 'Nombre' }),        el('div', { text: equipo?.nombre || '' })]),
      el('div', { class: 'field' }, [el('label', { text: 'Serie' }),         el('div', { text: equipo?.serie || '' })]),
      el('div', { class: 'field' }, [el('label', { text: 'Categoría' }),     el('div', { text: equipo?.categoria || '' })]),
      el('div', { class: 'field' }, [el('label', { text: 'Estado' }),        el('div', { text: estadoLabel(equipo?.estado) })]),
      el('div', { class: 'field span-2' }, [el('label', { text: 'Ubicación' }),      el('div', { text: equipo?.ubicacion || '' })]),
      el('div', { class: 'field span-2' }, [el('label', { text: 'Fecha registro' }), el('div', { text: formatDateTime(equipo?.fecha_registro) })]),
      el('div', { class: 'field span-2' }, [el('label', { text: 'Observaciones' }),  el('div', { text: equipo?.observaciones || '' })])
    ]);

    const closeBtn = el('button', { class: 'btn', type: 'button', title: 'Cerrar', onClick: () => closeModal() });
    closeBtn.appendChild(iconBtn(closeSvg));

    openModal({
      title: `Equipo #${equipo.id}`,
      bodyNode: body,
      footerNode: el('div', {}, [closeBtn])
    });
  } catch (err) {
    console.error('Fatal error in renderDetalle:', err);
    const body = el('div', { class: 'field', text: 'Error al mostrar detalles del equipo.' });
    const closeBtn = el('button', { class: 'btn', type: 'button', title: 'Cerrar', onClick: () => closeModal() });
    closeBtn.appendChild(iconBtn(closeSvg));
    openModal({
      title: `Equipo #${equipo?.id || '?'}`,
      bodyNode: body,
      footerNode: el('div', {}, [closeBtn])
    });
  }
}

export async function renderInventario({ root }) {
  clear(root);
  root.appendChild(
    el('div', { class: 'page-title' }, [
      el('div', {}, [
        el('h2', { text: 'Inventario' }),
        el('p', { class: 'hint', text: 'Vista de tabla o tarjetas. Ver/Editar/Eliminar por equipo.' })
      ])
    ])
  );

  const state   = store.get();
  const session = state.session || {};
  const isAdmin   = session.nombre_rol === 'Admin';
  const canCreate = isAdmin || !!session.can_create;
  const canEdit   = isAdmin || !!session.can_edit;
  const canDelete = isAdmin || !!session.can_delete;
  let viewMode = state.inventarioViewMode || 'tabla';

  // Cargar íconos UNA SOLA VEZ y reusarlos para todos los formularios
  let iconsCache = [];
  try { iconsCache = await window.api.icons.list(); } catch (_) {}

  const listWrap = el('div');
  const toggle = el('div', { class: 'segmented' }, [
    el('button', { type: 'button', 'aria-pressed': viewMode === 'tabla'    ? 'true' : 'false', onClick: () => { viewMode = 'tabla';    store.setInventarioViewMode('tabla');    renderList(); } }, ['Tabla']),
    el('button', { type: 'button', 'aria-pressed': viewMode === 'tarjetas' ? 'true' : 'false', onClick: () => { viewMode = 'tarjetas'; store.setInventarioViewMode('tarjetas'); renderList(); } }, ['Tarjetas'])
  ]);

  const addBtnIcon = el('span', { 'aria-hidden': 'true', style: 'display:inline-flex;align-items:center;' });
  addBtnIcon.innerHTML = addSvg;

  const addBtn = el('button', {
    class: 'btn primary',
    type: 'button',
    disabled: !canCreate,
    onClick: async () => {
      const form = await makeEquipoForm({
        initial: null,
        iconsList: iconsCache,
        onSubmit: async (payload) => {
          const res = await window.api.equipos.create(payload);
          if (!res.ok) { error(res.error || 'No se pudo crear.'); return; }
          success('Equipo creado correctamente.');
          closeModal();
          // Recargar íconos por si se agregaron nuevos (aunque no es común)
          iconsCache = await window.api.icons.list().catch(() => []);
          await renderList(true);
        }
      });
      openModal({
        title: 'Añadir Equipo',
        bodyNode: form.node,
        footerNode: el('div', {}, [
          el('button', { class: 'btn',         type: 'button', onClick: () => closeModal()  }, ['Cancelar']),
          el('button', { class: 'btn primary', type: 'button', onClick: () => form.submit() }, ['Guardar'])
        ])
      });
    }
  }, [addBtnIcon, ' Añadir Equipo']);

  root.appendChild(el('div', { class: 'toolbar' }, [
    toggle,
    el('div', { class: 'spacer' }),
    addBtn
  ]));

  root.appendChild(listWrap);

  function scaleSvgContent(svgContent, width, height) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(svgContent, 'image/svg+xml');
      const svg = doc.querySelector('svg');
      if (!svg) return svgContent;

      svg.setAttribute('width', String(width));
      svg.setAttribute('height', String(height));
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      if (!svg.hasAttribute('viewBox')) {
        svg.setAttribute('viewBox', '0 0 24 24');
      }
      if (!svg.hasAttribute('xmlns')) {
        svg.setAttribute('xmlns', '');
      }
      svg.style.display = 'block';
      svg.style.width = '100%';
      svg.style.height = '100%';

      return new XMLSerializer().serializeToString(svg);
    } catch (err) {
      return svgContent;
    }
  }

  function resolveIconForTable(equipo, iconSize = 20) {
    if (!equipo.icon_id) return null;
    const found = iconsCache.find(i => i.filename === equipo.icon_id);
    if (!found) return null;
    const wrap = el('div', {
      style: `width:${iconSize}px;height:${iconSize}px;display:flex;align-items:center;justify-content:center;color:var(--text);overflow:visible;`
    });
    wrap.innerHTML = scaleSvgContent(found.svgContent, iconSize, iconSize);
    return wrap;
  }

  function resolveIconOverlay(equipo, overlaySize = 28) {
    if (!equipo.icon_id) return null;
    const found = iconsCache.find(i => i.filename === equipo.icon_id);
    if (!found) return null;
    const iconDisplaySize = overlaySize - 6;
    const wrap = el('div', {
      style: `width:${overlaySize}px;height:${overlaySize}px;display:flex;align-items:center;justify-content:center;color:var(--text);position:absolute;top:8px;left:8px;background:var(--surface);border-radius:8px;border:1px solid var(--border);z-index:2;overflow:visible;`
    });
    wrap.innerHTML = scaleSvgContent(found.svgContent, iconDisplaySize, iconDisplaySize);
    return wrap;
  }

  async function renderList(force = false) {
    const segButtons = toggle.querySelectorAll('button');
    segButtons[0].setAttribute('aria-pressed', viewMode === 'tabla'    ? 'true' : 'false');
    segButtons[1].setAttribute('aria-pressed', viewMode === 'tarjetas' ? 'true' : 'false');

    clear(listWrap);
    const q = store.get().globalQuery.trim();
    const rows = await window.api.equipos.list({ q });
    if (!rows.length) {
      listWrap.appendChild(el('div', { class: 'empty', text: 'Sin registros.' }));
      return;
    }

    if (viewMode === 'tabla') {
      const oldTable = listWrap.querySelector('table');
      if (oldTable) oldTable.remove();

      const table = el('table');
      table.appendChild(el('thead', {}, [
        el('tr', {}, [
          el('th', { text: '⚙' }),
          el('th', { text: 'ID' }),
          el('th', { text: 'Nombre' }),
          el('th', { text: 'Categoría' }),
          el('th', { text: 'Estado' }),
          el('th', { text: 'Ubicación' }),
          el('th', { text: 'Fecha' }),
          el('th', { text: 'Acciones' })
        ])
      ]));
      const tbody = el('tbody');
      for (const e of rows) {
        const iconVisual = resolveIconForTable(e, 20);
        const iconCell = el('td', { style: 'width:44px;text-align:center;' });
        if (iconVisual) iconCell.appendChild(iconVisual);
        else iconCell.textContent = '—';

        const verBtn = el('button', { class: 'btn', type: 'button' }, ['Ver']);
        verBtn.addEventListener('click', async () => {
          try {
            const equipo = await window.api.equipos.get(e.id);
            if (equipo) {
              await renderDetalle(equipo);
              return;
            }
            await renderDetalle({
              id: e.id,
              nombre: e.nombre,
              serie: e.serie,
              categoria: e.categoria,
              estado: e.estado,
              ubicacion: e.ubicacion,
              observaciones: e.observaciones,
              fecha_registro: e.fecha_registro,
              foto_url: e.foto_url,
              icon_id: e.icon_id
            });
          } catch (err) {
            console.error('Error in Ver button:', err);
            await renderDetalle({
              id: e.id,
              nombre: e.nombre,
              serie: e.serie,
              categoria: e.categoria,
              estado: e.estado,
              ubicacion: e.ubicacion,
              observaciones: e.observaciones,
              fecha_registro: e.fecha_registro,
              foto_url: e.foto_url,
              icon_id: e.icon_id
            });
          }
        });
        const editBtn = el('button', { class: 'btn', type: 'button', disabled: !canEdit }, ['Editar']);
        editBtn.addEventListener('click', () => openEdit(e.id));
        const deleteBtn = el('button', { class: 'btn danger', type: 'button', disabled: !canDelete }, ['Eliminar']);
        deleteBtn.addEventListener('click', () => onDelete(e.id));

        const tr = el('tr', {}, [
          iconCell,
          el('td', { text: String(e.id) }),
          el('td', { text: e.nombre || '' }),
          el('td', { text: e.categoria || '' }),
          el('td', { text: estadoLabel(e.estado) }),
          el('td', { text: e.ubicacion || '' }),
          el('td', { text: formatDateTime(e.fecha_registro) }),
          el('td', {}, [el('div', { class: 'actions' }, [verBtn, editBtn, deleteBtn])])
        ]);
        tbody.appendChild(tr);
      }
      table.appendChild(tbody);
      listWrap.appendChild(table);
      return;
    }

    // Vista tarjetas
    const grid = el('div', { class: 'grid-cards' });
    for (const e of rows) {
      const photoSrc = resolveUploadSrc(e.foto_url);
      const photoArea = el('div', { class: 'equip-photo' });
      if (photoSrc) {
        const photoImg = el('img', { src: photoSrc });
        photoImg.addEventListener('error', () => {
          photoArea.textContent = 'Sin foto';
        });
        photoArea.appendChild(photoImg);
      } else {
        photoArea.textContent = 'Sin foto';
      }

      const cardInner = el('div', { class: 'equip-card', style: 'position:relative' }, [
        photoArea,
        el('div', { class: 'equip-title', text: e.nombre || '' }),
        el('div', { class: 'equip-sub', text: `${e.categoria || ''} • ${estadoLabel(e.estado)}${e.ubicacion ? ` • ${e.ubicacion}` : ''}` }),
        el('div', { class: 'actions' }, [
          el('button', { class: 'btn', type: 'button', onClick: async () => {
            try {
              const equipo = await window.api.equipos.get(e.id);
              if (equipo) {
                await renderDetalle(equipo);
                return;
              }
              await renderDetalle({
                id: e.id,
                nombre: e.nombre,
                serie: e.serie,
                categoria: e.categoria,
                estado: e.estado,
                ubicacion: e.ubicacion,
                observaciones: e.observaciones,
                fecha_registro: e.fecha_registro,
                foto_url: e.foto_url,
                icon_id: e.icon_id
              });
            } catch (err) {
              console.error('Error in Ver button:', err);
              await renderDetalle({
                id: e.id,
                nombre: e.nombre,
                serie: e.serie,
                categoria: e.categoria,
                estado: e.estado,
                ubicacion: e.ubicacion,
                observaciones: e.observaciones,
                fecha_registro: e.fecha_registro,
                foto_url: e.foto_url,
                icon_id: e.icon_id
              });
            }
          } }, ['Ver']),
          el('button', { class: 'btn', type: 'button', disabled: !canEdit, onClick: () => openEdit(e.id) }, ['Editar']),
          el('button', { class: 'btn danger', type: 'button', disabled: !canDelete, onClick: () => onDelete(e.id) }, ['Eliminar'])
        ])
      ]);
      const iconOverlay = resolveIconOverlay(e, 28);
      if (iconOverlay) cardInner.appendChild(iconOverlay);
      grid.appendChild(cardInner);
    }
    listWrap.appendChild(grid);
  }

  async function openEdit(id) {
    const equipo = await window.api.equipos.get(id);
    const form = await makeEquipoForm({
      initial: equipo,
      iconsList: iconsCache,
      onSubmit: async (payload) => {
        const res = await window.api.equipos.update(payload);
        if (!res.ok) { error(res.error || 'No se pudo actualizar.'); return; }
        success('Equipo actualizado correctamente.');
        closeModal();
        iconsCache = await window.api.icons.list().catch(() => []);
        await renderList(true);
      }
    });
    openModal({
      title: `Editar Equipo #${id}`,
      bodyNode: form.node,
      footerNode: el('div', {}, [
        el('button', { class: 'btn', type: 'button', onClick: () => closeModal() }, ['Cancelar']),
        el('button', { class: 'btn primary', type: 'button', onClick: () => form.submit() }, ['Guardar'])
      ])
    });
    // Enfoque suave sin interferir
    setTimeout(() => {
      const firstInput = form.node.querySelector('input, textarea, select');
      if (firstInput && !firstInput.disabled) firstInput.focus();
    }, 100);
  }

  async function onDelete(id) {
  closeModal();
  const ok = await confirmModal({
    title: 'Eliminar equipo',
    message: `¿Eliminar el equipo #${id}? Esta acción no se puede deshacer.`,
    confirmText: 'Eliminar',
    cancelText: 'Cancelar'
  });
  if (!ok) return;
  
  // Pequeña pausa para que el modal se cierre completamente
  await new Promise(r => setTimeout(r, 50));

  try {
    await window.api.equipos.delete(id);
    success('Equipo eliminado correctamente.');
  } catch (e) {
    error(`No se pudo eliminar: ${e.message || 'error desconocido'}`);
    return;
  }

  // Recargar la lista después de eliminar
  await renderList(true);

  // Restaurar el foco al campo de búsqueda
  const searchInput = document.querySelector('.search');
  if (searchInput) {
    searchInput.focus();
  }

  }

  await renderList();
}