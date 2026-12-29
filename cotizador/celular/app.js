/* Cotizador para el celular. No contiene importes: vienen cifrados en datos.bin y la clave viaja en el enlace (después del #). */
'use strict';
const $ = id => document.getElementById(id);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const llano = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const nf = new Intl.NumberFormat('es-AR', {minimumFractionDigits:2, maximumFractionDigits:2});
const money = n => '$ ' + nf.format(n);
const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
const num = t => { const s = String(t || '').replace(/[^\d.,]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'); const n = parseFloat(s); return n > 0 ? r2(n) : 0; };
const p2 = n => String(n).padStart(2, '0');
const fDia = d => p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear();
const mem = {
  get(k, def){ try { return JSON.parse(localStorage.getItem('agc_' + k)) ?? def; } catch(e){ return def; } },
  set(k, v){ try { localStorage.setItem('agc_' + k, JSON.stringify(v)); return true; } catch(e){ return false; } }
};
let P, M = new Map(), actual = null;
const vacia = () => ({it:[], n:'', t:'', l:'', tipo:'p', ent:'A coordinar', ex:'', obs:''});
let cot = vacia();

/* ---------- abrir ---------- */
async function abrir(){
  const h = location.hash.slice(1), clave = /^[0-9a-f]{32}$/.test(h) ? h : mem.get('clave', '');
  if (!clave) return fallo('Para usar el cotizador, abrí el enlace completo que te mandaron por WhatsApp.');
  let buf;
  try { const r = await fetch('datos.bin', {cache:'no-cache'}); if (!r.ok) throw 0; buf = new Uint8Array(await r.arrayBuffer()); }
  catch(e){ return fallo('No hay conexión. Revisá internet y volvé a abrir el enlace.'); }
  try {
    const k = await crypto.subtle.importKey('raw', Uint8Array.from(clave.match(/../g), x => parseInt(x, 16)), 'AES-GCM', false, ['decrypt']);
    const z = await crypto.subtle.decrypt({name:'AES-GCM', iv:buf.slice(0, 12)}, k, buf.slice(12));
    P = JSON.parse(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  } catch(e){ return fallo('Este enlace ya no sirve. Pedí el enlace nuevo a AGROCRISTAL.'); }
  mem.set('clave', clave);
  P.items.forEach(a => { const x = {id:a[0] + '|' + a[1], cod:a[0], color:a[1], desc:a[2], p:a[3], m:a[4], det:a[6], h:llano(a.slice(0, 3).join(' ') + ' ' + a[5] + ' ' + a[6])}; M.set(x.id, x); });
  cot = {...vacia(), ...mem.get('borrador', {})}; cot.it = cot.it.filter(i => M.get(i.id)?.p);
  const dias = Math.floor((Date.now() - new Date(P.fecha + 'T12:00')) / 864e5);
  $('flista').textContent = 'Lista del ' + fDia(new Date(P.fecha + 'T12:00')) + '.';
  P.vieja = dias > P.dias;
  $('ini').hidden = true; $('vCot').hidden = $('bVista').hidden = $('pie').hidden = false;
  llenar(); pintar();
}
function fallo(t){ $('ini').textContent = t; }

/* ---------- buscar ---------- */
function buscar(){
  const w = llano($('q').value).split(/\s+/).filter(Boolean), R = $('res');
  if (!w.length || w.join('').length < 2){ R.hidden = $('nres').hidden = true; return; }
  const L = [...M.values()].filter(x => w.every(t => x.h.includes(t))).sort((a, b) => !!b.p - !!a.p);
  R.innerHTML = L.slice(0, 30).map(x => `<li><button data-id="${esc(x.id)}"><span>${esc(x.desc)}<br><span class="m">${esc(x.cod)}${x.color ? ' · ' + esc(x.color) : ''}${x.det ? '<br>' + esc(x.det) : ''}</span></span><b class="v">${x.p ? money(x[cot.tipo]) : 'Consultar'}</b></button></li>`).join('');
  R.hidden = !L.length; $('nres').hidden = L.length > 0 && L.length <= 30;
  $('nres').textContent = L.length ? `Hay ${L.length} resultados. Agregá una palabra para achicar la lista.` : 'No aparece. Probá con menos palabras o con el código.';
}
$('q').oninput = buscar;
$('res').onclick = e => {
  const b = e.target.closest('[data-id]'); if (!b) return;
  const x = M.get(b.dataset.id);
  if (!x.p){ window.open('https://wa.me/' + telWa(P.emp.telefono) + '?text=' + encodeURIComponent(`Hola, necesito cotizar el código ${x.cod}${x.color ? ' ' + x.color : ''}: ${x.desc}`), '_blank', 'noopener'); return; }
  const y = cot.it.find(i => i.id === x.id); if (y) y.c++; else cot.it.push({id:x.id, c:1});
  $('q').value = ''; buscar(); pintar();
};

/* ---------- cotización ---------- */
const lineas = () => cot.it.map(i => { const x = M.get(i.id), u = x[cot.tipo]; return {id:i.id, cod:x.cod, color:x.color, desc:x.desc, det:x.det, c:i.c, u, s:r2(u * i.c)}; });
const total = L => r2(L.reduce((a, l) => a + l.s, 0) + num(cot.ex));
function llenar(){ $('c_n').value = cot.n; $('c_t').value = cot.t; $('c_l').value = cot.l; $('ent').value = cot.ent; $('ex').value = cot.ex; $('obs').value = cot.obs; }
function pie(){
  const L = lineas(), u = L.reduce((a, l) => a + l.c, 0);
  $('nu').textContent = u ? u + (u === 1 ? ' cristal' : ' cristales') : 'Total'; $('tot').textContent = money(total(L)); $('bEnv').disabled = !L.length; $('bEnv').style.opacity = L.length ? 1 : .5;
  const A = [];
  if (cot.tipo === 'm') L.filter(l => l.c < P.min).forEach(l => A.push(`${l.cod}: el mínimo mayorista es ${P.min} unidades por código.`));
  if (P.vieja) A.push('La lista tiene más de ' + P.dias + ' días. Confirmá los valores con AGROCRISTAL antes de enviar.');
  $('avisos').innerHTML = A.map(a => `<p class="aviso">${esc(a)}</p>`).join('');
  mem.set('borrador', cot);
}
function pintar(){
  $('items').innerHTML = lineas().map((l, i) => `<div class="it" data-i="${i}">${esc(l.desc)}<br><span class="m">${esc(l.cod)}${l.color ? ' · ' + esc(l.color) : ''} · ${money(l.u)} c/u${l.det ? '<br>' + esc(l.det) : ''}</span>
    <div class="fila"><div class="cant"><button data-d="-1" aria-label="Uno menos">−</button><input inputmode="numeric" value="${l.c}" aria-label="Cantidad de ${esc(l.cod)}"><button data-d="1" aria-label="Uno más">+</button></div><strong>${money(l.s)}</strong></div><button class="quitar">Quitar</button></div>`).join('');
  document.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === cot.tipo));
  pie();
}
$('items').onclick = e => {
  const f = e.target.closest('.it'); if (!f) return; const i = +f.dataset.i, d = +e.target.dataset.d;
  if (e.target.matches('.quitar')) cot.it.splice(i, 1);
  else if (d) cot.it[i].c = Math.max(1, cot.it[i].c + d);
  else return;
  pintar();
};
$('items').onchange = e => { cot.it[+e.target.closest('.it').dataset.i].c = Math.max(1, Math.min(9999, parseInt(e.target.value, 10) || 1)); pintar(); };
[['c_n','n'],['c_t','t'],['c_l','l'],['ent','ent'],['ex','ex'],['obs','obs']].forEach(([id, k]) => $(id).addEventListener('input', e => { cot[k] = e.target.value; pie(); }));
$('ex').onchange = e => { const n = num(e.target.value); cot.ex = e.target.value = n ? nf.format(n).replace(/,00$/, '') : ''; pie(); };
document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { cot.tipo = b.dataset.t; pintar(); });
$('bNueva').onclick = () => { cot = vacia(); llenar(); pintar(); scrollTo(0, 0); };

/* ---------- enviar ---------- */
$('bEnv').onclick = () => {
  const L = lineas(); if (!L.length) return;
  const H = mem.get('hist', []), firma = JSON.stringify(cot) + P.fecha;
  let s = H.find(x => x.firma === firma && x.dia === fDia(new Date()));
  if (!s){
    const d = new Date(), v = new Date(d.getFullYear(), d.getMonth(), d.getDate() + P.validez);
    let n = 'C' + String(d.getFullYear()).slice(2) + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes()); while (H.some(x => x.num === n)) n += 'b';
    s = {firma, num:n, dia:fDia(d), vence:fDia(v), cot:JSON.parse(JSON.stringify(cot)), L, ex:num(cot.ex), total:total(L)};
    H.unshift(s); mem.set('hist', H.slice(0, 100));
  }
  mostrar(s, false);
};
function mostrar(s, vieja){
  actual = s; $('dT').textContent = 'Presupuesto ' + s.num; $('dP').textContent = (s.cot.n || 'Sin nombre de cliente') + ' · ' + money(s.total) + ' · válido hasta el ' + s.vence;
  $('dE').hidden = true; $('bEdit').hidden = !vieja; $('bWa').href = 'https://wa.me/' + telWa(s.cot.t) + '?text=' + encodeURIComponent(texto(s)); $('dlg').showModal();
}
const decir = t => { $('dE').textContent = t; $('dE').hidden = false; };
$('bCerrar').onclick = () => $('dlg').close();
$('bPdf').onclick = async () => {
  try {
    const f = archivo(actual);
    if (navigator.canShare && navigator.canShare({files:[f]})) await navigator.share({files:[f], title:f.name});
    else { bajar(f); decir('PDF descargado. Adjuntalo en el chat del cliente.'); }
  } catch(e){ if (e.name !== 'AbortError') decir('No se pudo compartir. Probá con "Descargar PDF".'); }
};
$('bBaja').onclick = () => { try { bajar(archivo(actual)); decir('PDF descargado en este teléfono.'); } catch(e){ decir('No se pudo armar el PDF. Recargá la página y probá de nuevo.'); } };
function bajar(f){ const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
/* Celular argentino en el formato de wa.me; si no se entiende, se elige el contacto en WhatsApp */
function telWa(t){
  let d = String(t || '').replace(/\D/g, '').replace(/^00/, '');
  if (d.startsWith('54') && d.length > 10) d = d.slice(2);
  if (d.startsWith('9') && d.length === 11) d = d.slice(1);
  d = d.replace(/^0/, '');
  if (d.length === 12) for (const n of [2, 3, 4]) if (d.slice(n, n + 2) === '15'){ d = d.slice(0, n) + d.slice(n + 2); break; }
  return d.length === 10 ? '549' + d : '';
}
function texto(s){
  return [`*Presupuesto ${P.emp.nombre} ${s.num}*`, `Fecha: ${s.dia} · Válido hasta: ${s.vence}`, s.cot.n && 'Cliente: ' + s.cot.n, '',
    ...s.L.map(l => `• ${l.cod} ${l.desc}${l.color ? ' (' + l.color + ')' : ''}: ${l.c} × ${money(l.u)} = ${money(l.s)}`), s.ex && `• Flete y embalaje: ${money(s.ex)}`, '',
    `*Total: ${money(s.total)}*`, 'Pago: ' + P.pago[s.cot.tipo], 'Entrega: ' + s.cot.ent, s.cot.obs && 'Observaciones: ' + s.cot.obs].filter(x => typeof x === 'string').filter((x, i, a) => x || a[i - 1]).join('\n');
}
function archivo(s){
  const pdf = new window.jspdf.jsPDF({unit:'mm', format:'a4'}), W = 210, G = 14, e = P.emp;
  pdf.setProperties({title:'Presupuesto ' + s.num});
  pdf.addImage(P.logo, 'PNG', G, 12, 70, 14.5);
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(20); pdf.setTextColor(18, 23, 17); pdf.text('PRESUPUESTO', W - G, 18, {align:'right'});
  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(10); pdf.text(['N° ' + s.num, 'Fecha: ' + s.dia, 'Válido hasta: ' + s.vence], W - G, 24, {align:'right'});
  let y = 38; pdf.setDrawColor(134, 213, 8); pdf.setLineWidth(1.2); pdf.line(G, y, W - G, y);
  pdf.setFontSize(8.5); pdf.setTextColor(91, 103, 87); pdf.text([e.rubro, e.direccion, 'Tel./WhatsApp ' + e.telefono, e.web].filter(Boolean).join(' · '), G, y + 5);
  y += 10; pdf.setFillColor(241, 244, 236); pdf.roundedRect(G, y, W - 2 * G, 16, 2, 2, 'F'); pdf.setFontSize(10); pdf.setTextColor(18, 23, 17);
  [['Cliente', s.cot.n || '—'], ['Teléfono', s.cot.t || '—'], ['Localidad', s.cot.l || '—'], ['Tipo de cliente', s.cot.tipo === 'm' ? 'Mayorista' : 'Particular']].forEach(([a, b], i) => {
    const x = i % 2 ? W / 2 + 16 : G + 4, yy = y + 6 + (i >> 1) * 5.5; pdf.setFont('helvetica', 'bold'); pdf.text(a + ':', x, yy); const w = pdf.getTextWidth(a + ': '); pdf.setFont('helvetica', 'normal'); pdf.text(pdf.splitTextToSize(b, (i % 2 ? 72 : 98) - w)[0], x + w, yy); });
  pdf.autoTable({startY:y + 21, margin:{left:G, right:G}, head:[['Código', 'Descripción', 'Color', 'Cant.', 'Unitario', 'Subtotal']],
    body:s.L.map(l => [l.cod, l.desc, l.color, String(l.c), money(l.u), money(l.s)]).concat(s.ex ? [['', 'Flete y embalaje', '', '1', money(s.ex), money(s.ex)]] : []),
    styles:{font:'helvetica', fontSize:8.8, cellPadding:2, textColor:[18, 23, 17], lineColor:[221, 227, 214], lineWidth:0.1}, headStyles:{fillColor:[21, 27, 19], textColor:255, fontStyle:'bold'}, alternateRowStyles:{fillColor:[247, 249, 244]},
    columnStyles:{0:{cellWidth:16, fontStyle:'bold'}, 2:{cellWidth:20}, 3:{cellWidth:13, halign:'right'}, 4:{cellWidth:29, halign:'right'}, 5:{cellWidth:31, halign:'right'}},
    didParseCell:h => { if (h.section === 'head' && h.column.index >= 3) h.cell.styles.halign = 'right'; }});
  y = pdf.lastAutoTable.finalY + 4; if (y > 245){ pdf.addPage(); y = 20; }
  pdf.setFillColor(21, 27, 19); pdf.roundedRect(W - G - 84, y, 84, 12, 2, 2, 'F'); pdf.setTextColor(165, 238, 44); pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10); pdf.text('TOTAL', W - G - 80, y + 7.8);
  pdf.setTextColor(255); pdf.setFontSize(15); pdf.text(money(s.total), W - G - 4, y + 8.2, {align:'right'}); y += 20; pdf.setTextColor(18, 23, 17); pdf.setFontSize(9.5);
  [['Condiciones de pago', [P.pago[s.cot.tipo]]], ['Entrega', [s.cot.ent]], s.cot.obs && ['Observaciones', [s.cot.obs]], ['Validez y condiciones', [`Presupuesto válido hasta el ${s.vence}.`, ...P.cond]]].filter(Boolean).forEach(([t, a]) => {
    if (y > 262){ pdf.addPage(); y = 20; } pdf.setFont('helvetica', 'bold'); pdf.text(t, G, y); y += 4.8; pdf.setFont('helvetica', 'normal');
    a.forEach(x => { const w = pdf.splitTextToSize(x, W - 2 * G); if (y + w.length * 4.3 > 282){ pdf.addPage(); y = 20; } pdf.text(w, G, y); y += w.length * 4.3 + 0.8; }); y += 3; });
  const n = pdf.getNumberOfPages(); for (let i = 1; i <= n; i++){ pdf.setPage(i); pdf.setFontSize(8); pdf.setTextColor(91, 103, 87); pdf.text(e.nombre + ' · ' + P.leyenda, G, 290); pdf.text(`Página ${i} de ${n}`, W - G, 290, {align:'right'}); }
  const nom = llano(s.cot.n || 'cliente').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return new File([pdf.output('blob')], `Presupuesto-AGROCRISTAL-${s.num}-${nom}.pdf`, {type:'application/pdf'});
}

/* ---------- guardadas ---------- */
$('bVista').onclick = () => {
  const v = $('vHis').hidden; $('vHis').hidden = !v; $('vCot').hidden = $('pie').hidden = v; $('bVista').textContent = v ? 'Volver a cotizar' : 'Guardadas';
  $('his').innerHTML = mem.get('hist', []).map((s, i) => `<li><button data-h="${i}"><span>${esc(s.cot.n || 'Sin nombre')}<br><span class="m">${esc(s.num)} · ${esc(s.dia)}</span></span><b class="v">${money(s.total)}</b></button></li>`).join('') || '<li style="padding:14px">Todavía no enviaste ninguna.</li>';
  scrollTo(0, 0);
};
$('his').onclick = e => { const b = e.target.closest('[data-h]'); if (b) mostrar(mem.get('hist', [])[+b.dataset.h], true); };
$('bEdit').onclick = () => { cot = {...vacia(), ...actual.cot}; cot.it = cot.it.filter(i => M.get(i.id)?.p); $('dlg').close(); $('bVista').click(); llenar(); pintar(); };
addEventListener('hashchange', () => location.reload());
abrir();
