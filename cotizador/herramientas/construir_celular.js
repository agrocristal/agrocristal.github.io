/* Arma el cotizador del celular: docs/cotizador/ (la página) y datos.bin (valores de venta CIFRADOS).
   Los datos privados se leen de una carpeta FUERA del repositorio, con config.json, lista.json y productos.json.
   Usa las cuentas del propio sistema (dist/index.html), así los valores coinciden siempre.
   Uso: node herramientas/construir_celular.js <carpeta-privada> <carpeta-salida>
   La clave se lee de <carpeta-privada>/clave.txt; si no existe, se crea una nueva. Nunca subir esa carpeta. */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const R = path.resolve(__dirname, '..'), [priv, out] = process.argv.slice(2).map(x => path.resolve(x));
if (!priv || !out) throw new Error('Faltan las carpetas');
if (priv.startsWith(path.resolve(R, '..'))) throw new Error('Los datos privados no pueden estar dentro del repositorio');
const J = f => JSON.parse(fs.readFileSync(path.join(priv, f), 'utf8'));
(async () => {
  const cfg = J('config.json'), lista = J('lista.json'), prods = J('productos.json');
  const store = {'config/general':cfg, 'listas/ultima':lista}; for (const [k, v] of Object.entries(prods)) store['productos/' + k] = v;
  const b = await chromium.launch(), p = await b.newPage();
  await p.route('http*://**', r => r.abort());
  await p.addInitScript(S => { const sn = (id, d) => ({id, exists:!!d, data:() => d, metadata:{fromCache:false}});
    window.claude = {use:async n => n !== 'db' ? null : {doc:k => ({onSnapshot:f => setTimeout(() => f(sn(k, S[k]))), set:async () => {}, delete:async () => {}}), collection:k => ({onSnapshot:f => setTimeout(() => f({metadata:{fromCache:false}, docs:Object.keys(S).filter(x => x.startsWith(k + '/')).map(x => sn(x.split('/')[1], S[x]))}))})}}; }, store);
  // El código del sistema es privado de su bloque: en esta copia en memoria se exponen las cuentas que hacen falta
  const fin = '}\n</script>\n</body>', html = fs.readFileSync(path.join(R, 'dist/index.html'), 'utf8');
  if (!html.includes(fin)) throw new Error('Cambió el final de sistema.html');
  await p.route('http://sistema.local/', r => r.fulfill({contentType:'text/html; charset=utf-8', body:html.replace(fin, 'window.SIS = {D, CAL, precioLista, ocultarTxt, findCat, limpiarLista, marcaDeDesc};\n' + fin)}));
  await p.goto('http://sistema.local/'); await p.waitForTimeout(1500);
  const items = await p.evaluate(() => {
    const {D, CAL, precioLista, ocultarTxt, findCat, limpiarLista, marcaDeDesc} = window.SIS;
    if (!D.lista || !D.prods.size) throw new Error('No cargaron los datos');
    const V = new Map(), v = (c, iva, m, r) => { const x = precioLista(c, iva, m, r || {}).p; return x > 0 ? x : 0; };
    const pon = (cod, color, desc, marca, pp, pm) => { const k = cod + '|' + color; if (V.has(k)) return;
      // agujeros y medidas: distinguen cristales con la misma descripción
      const r = D.lista.items.find(x => String(x[0]) === cod && (CAL[x[1]] || '') === color), cat = findCat(cod, r ? r[1] : ''), ag = r && String(r[2]).match(/C\/\s*(\d+)\s*AG/i);
      V.set(k, [cod, color, ocultarTxt(desc), pp, pm, marca || '', [ag && !/agujero/i.test(desc) ? ag[1] + ' agujeros' : '', (cat && cat[4]) || ''].filter(Boolean).join(' · ')]); };
    for (const x of D.prods.values()) pon(x.codigo, x.color || '', x.descripcion, x.marca, v(x.costo, x.iva, 'particular', x.reglas), v(x.costo, x.iva, 'mayorista', x.reglas));
    const refs = String(D.cfg.listaCliente || D.lista.ref).split(/[^0-9A-Za-z]+/).filter(Boolean);
    for (const r of D.lista.items){ const color = CAL[r[1]] || '', cat = findCat(String(r[0]), r[1]), n = refs.map(c => (r[3] || {})[c]).find(x => x > 0);
      pon(String(r[0]), color, cat ? cat[2] : limpiarLista(r[2], color), cat ? cat[1] : marcaDeDesc(r[2]), n > 0 ? v(n, 21, 'particular') : 0, n > 0 ? v(n, 21, 'mayorista') : 0); }
    return [...V.values()];
  });
  await b.close();
  const e = cfg.empresa, P = {fecha:lista.fecha, dias:cfg.costoDias, validez:cfg.validez, min:cfg.mayorista.minimo, items,
    emp:{nombre:e.nombre, rubro:e.rubro, direccion:e.direccion, telefono:e.telefono, web:e.web}, pago:{p:cfg.pago.particular, m:cfg.pago.mayorista},
    cond:cfg.condiciones.split('\n').map(x => x.trim()).filter(Boolean), leyenda:cfg.leyenda,
    logo:'data:image/png;base64,' + fs.readFileSync(path.join(R, 'assets/logo-presupuesto.png')).toString('base64')};
  const claro = JSON.stringify(P);
  if (cfg.ocultar && claro.toLowerCase().includes(cfg.ocultar.toLowerCase())) throw new Error('Aparece el nombre del proveedor');
  const kf = path.join(priv, 'clave.txt'); if (!fs.existsSync(kf)) fs.writeFileSync(kf, crypto.randomBytes(16).toString('hex'));
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-128-gcm', Buffer.from(fs.readFileSync(kf, 'utf8').trim(), 'hex'), iv);
  const bin = Buffer.concat([iv, c.update(zlib.gzipSync(claro)), c.final(), c.getAuthTag()]);
  fs.mkdirSync(path.join(out, 'lib'), {recursive:true});
  for (const f of ['index.html', 'app.js', 'app.webmanifest']) fs.copyFileSync(path.join(R, 'celular', f), path.join(out, f));
  for (const f of ['jspdf.umd.min.js', 'jspdf.plugin.autotable.min.js']) fs.copyFileSync(path.join(R, 'lib', f), path.join(out, 'lib', f));
  fs.writeFileSync(path.join(out, 'datos.bin'), bin);
  console.log(items.length, 'códigos,', items.filter(x => x[3]).length, 'con valor;', bin.length, 'bytes');
})();
