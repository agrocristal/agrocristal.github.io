# AGROCRISTAL — Catálogo de cristales (versión 2)

Sitio web estático (HTML + CSS + JavaScript, sin dependencias externas ni servidor).
Funciona en cualquier hosting de archivos estáticos: GitHub Pages, Netlify,
Cloudflare Pages, Vercel o un hosting tradicional.

```
docs/                       ← ESTA es la carpeta que se publica
  index.html                 página única (inicio, marcas, catálogo, cotización)
  assets/js/config.js        ★ configuración comercial (WhatsApp, mínimo mayorista, textos)
  data/catalogo.js           ★ catálogo público (marcas y cristales, sin información privada)
  img/croquis/               croquis de los cristales (.webp)
  assets/img/                logo, ícono y la imagen para compartir
  assets/css/estilos.css     diseño
  assets/js/app.js           funcionamiento
  marcas/                    una página por marca para Google (generadas, no editar a mano)
  assets/fuentes/            tipografía Barlow (licencia libre OFL incluida)
herramientas/
  generar_marcas.py          crea las páginas por marca y el sitemap desde el catálogo
  verificar_publicacion.py   control previo a publicar
redes/                       piezas de Instagram y Facebook (no se publica en el sitio; ver redes/LEEME.md)
cotizador/                   sistema interno de cotizaciones (no se publica en el sitio; ver cotizador/LEEME.md)
```

## 1. Cómo verlo y probarlo

- **Rápido:** abrí `docs/index.html` con doble clic. Funciona también sin internet
  (todo, incluidos los logos, está dentro del sitio).
- **Igual que publicado:** desde la carpeta `docs` ejecutá `python3 -m http.server 8000`
  y entrá a `http://localhost:8000`.

## 2. Cómo publicarlo

**GitHub Pages:** subí el *contenido* de la carpeta `docs/` a un repositorio
(o a la carpeta `/docs`) y activá *Settings → Pages*. **Importante:** ver el punto 7
sobre el repositorio anterior.

**Netlify / Cloudflare Pages:** arrastrá la carpeta `docs/` al panel de despliegue.

Antes de cada publicación ejecutá:

```
python3 herramientas/verificar_publicacion.py docs
```

Si responde `OK`, se puede publicar. Si encuentra montos, la palabra restringida
del proveedor, la palabra "vidrio" o un problema en el catálogo, lo indica y no se
debe publicar hasta corregirlo.

## 3. Configuración comercial — `docs/assets/js/config.js`

| Qué | Campo |
|---|---|
| Número comercial de WhatsApp | `whatsappNumero` (solo dígitos: `5493512694567`) y `whatsappNumeroVisible` |
| Cantidad mínima mayorista por código | `minimoMayorista` (hoy `4`) |
| Mensaje del botón flotante | `mensajeConsultaGeneral` |
| Texto de la burbuja | `burbujaWhatsapp` |
| Límite para solicitudes muy extensas | `largoMaximoEnlace` |

Cambiar un valor ahí lo actualiza en toda la aplicación (encabezado, botón
flotante, mensajes, validaciones, barra de progreso y textos).

## 4. Cómo actualizar el catálogo — `docs/data/catalogo.js`

**Agregar un cristal:** copiá un bloque existente dentro de `"cristales"` y modificalo:

```js
{
 "id": "caiman-60999-gris",          // único: marca-código-color, sin espacios ni acentos
 "marca": "caiman",                  // debe coincidir con un "id" de "marcas"
 "codigo": "60999",
 "tipo": "Puertas",                  // Parabrisas, Puertas, Lunetas, Ventanas, Ventiletes, Techos, Mirasurcos, Otros cristales
 "descripcion": "Puerta izquierda - CAIMAN ...",
 "color": "Gris",                    // opcional
 "agujeros": "9",                    // opcional
 "medidas": "1405 × 1537 mm",        // opcional
 "codigoFabricante": { "etiqueta": "Código CAIMAN", "valor": "24408" },   // opcional
 "imagen": { "archivo": "cr-nuevo.webp", "ancho": 600, "alto": 400 }      // opcional
},
```

- La imagen va en `docs/img/croquis/`. Si no hay imagen, borrá la línea `"imagen"`:
  se muestra automáticamente "Imagen no disponible".
- **Eliminar un cristal:** borrá su bloque. Si un cliente lo tenía seleccionado, la
  aplicación lo quita y le avisa.
- **Orden de las marcas:** cada marca tiene un campo `"orden"` (1 = la que se muestra primero). Hoy están ordenadas de mayor a menor demanda estimada.
- **Nueva marca:** agregá un bloque en `"marcas"`:
  `{ "id": "deutz", "nombre": "DEUTZ", "logo": "assets/marcas/deutz.webp", "fondoLogo": "claro", "orden": 25 }`.
  Con `"logo": null` se muestra el nombre en un recuadro neutro.
- **Logos:** `"logo"` acepta una dirección web o un archivo local
  (por ejemplo `"assets/marcas/deutz.svg"`, guardando el archivo en esa carpeta).
  Para logos blancos usá `"fondoLogo": "oscuro"`.
- Nunca agregues campos de precio: el verificador lo detecta y bloquea la publicación.

**Importante después de cada cambio:** en `docs/index.html`, cambiá el número `?v=...` de los archivos `.css` y `.js` (por ejemplo `?v=20261205a`). Así los navegadores descargan la versión nueva en lugar de mostrar la guardada.
Después corré `python3 herramientas/generar_marcas.py`, que actualiza las páginas por marca y el sitemap.

## 5. Qué hace la aplicación

- Catálogo con buscador (código, marca, modelo o descripción; tolera mayúsculas,
  acentos, espacios, guiones, errores de escritura, plurales y sinónimos; si el modelo
  no figura, muestra lo más parecido y lo avisa), filtros de marca y tipo/ubicación, y botón
  para limpiar filtros.
- Modalidad **particular** (desde 1 unidad) o **mayorista** (mínimo configurable
  por código, 4 hoy: cada código de la solicitud debe llegar a ese mínimo), cambiable en
  cualquier momento sin perder la selección.
- "Mi cotización" en 3 pasos: cristales → datos y entrega → WhatsApp.
- Barra de progreso mayorista, validación de CUIT/CUIL con dígito verificador
  (opcional para particulares), empresa y CUIT obligatorios solo para mayoristas.
- Envío por `https://wa.me/NUMERO?text=...` desde un enlace directo (sin ventanas
  emergentes), con protección contra doble clic, botón **Copiar solicitud** y
  alternativa para solicitudes muy extensas.
- Botón flotante de WhatsApp con burbuja cerrable, independiente de la cotización.
- La selección (modalidad, códigos y cantidades) queda guardada en el navegador.
  Los datos personales se guardan solo durante la sesión de la pestaña.

## 6. Privacidad y seguridad

- El sitio no tiene servidor ni base de datos: no registra ni envía datos a
  terceros. No usa analítica, publicidad ni acortadores.
- Política de seguridad de contenido (CSP) que impide cargar scripts externos.
- El mensaje viaja en la dirección de WhatsApp, por lo que puede quedar en el
  historial del navegador del cliente: es propio del mecanismo oficial de WhatsApp.

## 7. Pendientes que requieren acción

1. **Repositorio anterior:** la carpeta `deploy/` del repositorio original contiene
   el catálogo viejo con montos y la denominación del proveedor, y también queda en
   el historial de Git. Si el repositorio es público, publicá esta versión en un
   **repositorio nuevo** (o hacé privado el anterior y eliminalo de Pages). Borrar los
   archivos no alcanza para quitarlos del historial.
2. **Logos de marcas:** los 24 logos están alojados en `docs/assets/marcas/` (archivo `.webp` con el id de la marca). Para cambiar uno, reemplazá el archivo con el mismo nombre.
3. **Imagen al compartir:** cuando tengas el dominio definitivo, reemplazá en
   `index.html` `content="assets/img/og-agrocristal.jpg"` por la dirección completa
   (`https://tudominio/assets/img/og-agrocristal.jpg`).
4. **Pruebas en dispositivos reales:** ver el informe de pruebas.
