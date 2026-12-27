// devoluciones.js — Devoluciones

// DEVOLUCIONES
function buscarProductoDevol() {
  const q = document.getElementById('dev-prod-search').value;
  const dd = document.getElementById('autocomplete-dropdown');
  if (q.length < 2) { dd.style.display='none'; return; }
  const matches = allProductos.filter(p => matchTerminos(p, q)).slice(0, 8);
  if (!matches.length) { dd.style.display='none'; return; }
  const inp = document.getElementById('dev-prod-search');
  const rect = inp.getBoundingClientRect();
  dd.style.top = (rect.bottom + window.scrollY + 4) + 'px';
  dd.style.left = rect.left + 'px';
  dd.style.width = rect.width + 'px';
  dd.style.display = 'block';
  dd.innerHTML = matches.map(p => {
    const nombre = `${p.modelo||''} T${p.talle||''} ${p.color||''}`;
    return `<div onclick="seleccionarProductoDevol('${p.id}','${nombre.replace(/'/g,"&apos;")}')"
      style="padding:10px 14px;cursor:pointer;font-size:13px;border-bottom:1px solid var(--border)"
      onmouseover="this.style.background='var(--surface2)'" onmouseout="this.style.background=''">
      <strong>${p.modelo}</strong> — T${p.talle} ${p.color||''}
    </div>`;
  }).join('');
}

function seleccionarProductoDevol(id, nombre) {
  document.getElementById('dev-prod-id').value = id;
  document.getElementById('dev-prod-nombre').value = nombre;
  document.getElementById('dev-prod-search').value = nombre;
  document.getElementById('autocomplete-dropdown').style.display = 'none';
  calcDiferenciaCambio();
}

async function cargarDevoluciones() {
  document.getElementById('dev-fecha').value = today();
  if (!allProductos.length) allProductos = await sb('productos?select=*') || [];
  const data = await sb('devoluciones?select=*&order=fecha.desc') || [];
  renderDevoluciones(data);
}

function renderDevoluciones(data) {
  const tbody = document.getElementById('dev-tbody');
  if (!data.length) { tbody.innerHTML = '<tr><td colspan="6" class="loading">Sin devoluciones registradas</td></tr>'; return; }
  tbody.innerHTML = data.map(d => {
    const esCambio = d.tipo === 'cambio';
    const dif = +d.diferencia || 0;
    const tipoTxt = esCambio && d.producto_cambio_nombre ? 'cambio → ' + d.producto_cambio_nombre : (d.tipo || '');
    let montoTxt = d.monto_reintegro > 0 ? fmt(d.monto_reintegro) : '—';
    if (esCambio) montoTxt = dif > 0 ? 'cobrado +' + fmt(dif) : dif < 0 ? 'devuelto ' + fmt(-dif) : 'sin diferencia';
    const stockTxt = esCambio && d.producto_cambio_id ? '+' + (d.qty||1) + ' / −' + (d.qty||1) : '+' + (d.qty||1) + ' al stock';
    return `<tr>
    <td>${d.fecha||''}</td>
    <td><strong>${d.producto_nombre||''}</strong></td>
    <td>${d.motivo||''}</td>
    <td>${tipoTxt}</td>
    <td class="mono ${esCambio && dif > 0 ? 'green' : ''}">${montoTxt}</td>
    <td><span class="badge badge-green">${stockTxt}</span></td>
  </tr>`;
  }).join('');
}

function toggleCambioDevol() {
  const esCambio = document.getElementById('dev-tipo').value === 'cambio';
  document.getElementById('dev-cambio-box').style.display = esCambio ? 'grid' : 'none';
  if (esCambio) calcDiferenciaCambio();
}

function buscarProductoCambio() {
  const q = document.getElementById('dev-cambio-search').value;
  const dd = document.getElementById('autocomplete-dropdown');
  if (q.length < 2) { dd.style.display='none'; return; }
  const matches = allProductos.filter(p => matchTerminos(p, q)).slice(0, 8);
  if (!matches.length) { dd.style.display='none'; return; }
  const inp = document.getElementById('dev-cambio-search');
  const rect = inp.getBoundingClientRect();
  dd.style.top = (rect.bottom + window.scrollY + 4) + 'px';
  dd.style.left = rect.left + 'px';
  dd.style.width = rect.width + 'px';
  dd.style.display = 'block';
  dd.innerHTML = matches.map(p => {
    const nombre = `${p.modelo||''} T${p.talle||''} ${p.color||''}`;
    return `<div onclick="seleccionarProductoCambio('${p.id}','${nombre.replace(/'/g,"&apos;")}')"
      style="padding:10px 14px;cursor:pointer;font-size:13px;border-bottom:1px solid var(--border)"
      onmouseover="this.style.background='var(--surface2)'" onmouseout="this.style.background=''">
      <strong>${p.modelo}</strong> — T${p.talle} ${p.color||''} · stock ${p.stock||0}
    </div>`;
  }).join('');
}

function seleccionarProductoCambio(id, nombre) {
  document.getElementById('dev-cambio-id').value = id;
  document.getElementById('dev-cambio-nombre').value = nombre;
  document.getElementById('dev-cambio-search').value = nombre;
  document.getElementById('autocomplete-dropdown').style.display = 'none';
  calcDiferenciaCambio();
}

// Diferencia = (precio del producto que se lleva − precio del devuelto) × cantidad, con precios de lista
function calcDiferenciaCambio() {
  const idDev = document.getElementById('dev-prod-id').value;
  const idNuevo = document.getElementById('dev-cambio-id').value;
  const det = document.getElementById('dev-cambio-detalle');
  if (!idDev || !idNuevo) return;
  const pDev = allProductos.find(p => p.id === idDev);
  const pNuevo = allProductos.find(p => p.id === idNuevo);
  if (!pDev || !pNuevo) return;
  const qty = +document.getElementById('dev-qty').value || 1;
  const dif = ((pNuevo.precio||0) - (pDev.precio||0)) * qty;
  document.getElementById('dev-diferencia').value = dif;
  det.textContent = 'Devuelve ' + fmt(pDev.precio) + ' · se lleva ' + fmt(pNuevo.precio) + ' · ' + (dif > 0 ? 'cobrar ' + fmt(dif) : dif < 0 ? 'devolver ' + fmt(-dif) : 'sin diferencia') + ' (precios de lista, podés corregirla)';
}

async function registrarDevolucion() {
  const prodId = document.getElementById('dev-prod-id').value;
  if (!prodId) { toast('Seleccioná un producto', 'error'); return; }
  const qty = +document.getElementById('dev-qty').value || 1;
  const tipo = document.getElementById('dev-tipo').value;
  const esCambio = tipo === 'cambio';

  let prodNuevo = null, dif = 0;
  if (esCambio) {
    const idNuevo = document.getElementById('dev-cambio-id').value;
    if (!idNuevo) { toast('Elegí el producto que se lleva', 'error'); return; }
    if (idNuevo === prodId) { toast('El producto nuevo es el mismo que el devuelto', 'error'); return; }
    prodNuevo = allProductos.find(p => p.id === idNuevo);
    if (!prodNuevo) { toast('No se encontró el producto nuevo', 'error'); return; }
    if ((prodNuevo.stock||0) < qty) { toast('No hay stock suficiente del producto nuevo (' + (prodNuevo.stock||0) + ')', 'error'); return; }
    dif = +document.getElementById('dev-diferencia').value || 0;
  }

  const devol = {
    id: crypto.randomUUID(),
    producto_id: prodId,
    producto_nombre: document.getElementById('dev-prod-nombre').value,
    motivo: document.getElementById('dev-motivo').value,
    tipo,
    monto_reintegro: esCambio ? Math.max(0, -dif) : (+document.getElementById('dev-monto').value || 0),
    qty,
    fecha: document.getElementById('dev-fecha').value,
    notas: document.getElementById('dev-notas').value,
    sucursal: currentSucursal,
    registrado_en: new Date().toISOString()
  };
  if (esCambio) {
    devol.producto_cambio_id = prodNuevo.id;
    devol.producto_cambio_nombre = document.getElementById('dev-cambio-nombre').value;
    devol.diferencia = dif;
  }
  await sb('devoluciones', { method: 'POST', body: devol, prefer: 'return=minimal' });

  // Sumar stock del producto devuelto
  const prod = allProductos.find(p => p.id === prodId);
  if (prod) {
    const nuevoStock = (prod.stock||0) + qty;
    await sb('productos?id=eq.'+prodId, { method: 'PATCH', body: { stock: nuevoStock }, prefer: 'return=minimal' });
    prod.stock = nuevoStock;
  }

  // Registrar movimiento de la devolución
  await registrarMovimiento(prodId, devol.producto_nombre, 'devolucion', qty, devol.id, 'Devolución: ' + devol.motivo);

  // Cambio: descontar stock del producto que se lleva
  if (esCambio) {
    const stockNuevo = Math.max(0, (prodNuevo.stock||0) - qty);
    await sb('productos?id=eq.'+prodNuevo.id, { method: 'PATCH', body: { stock: stockNuevo }, prefer: 'return=minimal' });
    prodNuevo.stock = stockNuevo;
    await registrarMovimiento(prodNuevo.id, devol.producto_cambio_nombre, 'venta', qty, devol.id, 'Cambio por devolución de ' + devol.producto_nombre);
  }

  toast(esCambio ? 'Cambio registrado ✓ — stock de ambos productos actualizado' : 'Devolución registrada ✓ — stock actualizado');
  document.getElementById('dev-prod-search').value = '';
  document.getElementById('dev-prod-id').value = '';
  document.getElementById('dev-prod-nombre').value = '';
  document.getElementById('dev-cambio-search').value = '';
  document.getElementById('dev-cambio-id').value = '';
  document.getElementById('dev-cambio-nombre').value = '';
  document.getElementById('dev-diferencia').value = '0';
  document.getElementById('dev-monto').value = '0';
  document.getElementById('dev-notas').value = '';
  cargarDevoluciones();
}
