# AGROCRISTAL — Redes sociales

Piezas para Instagram (@agrocristal.cba) y Facebook. Esta carpeta **no se publica en el sitio**, porque GitHub Pages sirve solo `docs/`. Igual el repositorio es público: acá no va nada con precios, proveedor, teléfono ni dirección web.

## Reglas de todas las piezas
- Siempre "cristales", nunca "vidrio".
- Sin precios, sin nombrar al proveedor y sin prometer stock.
- Sin teléfono ni web, porque van a cambiar. El contacto es "Cotizá por WhatsApp".
- Al nombrar marcas, aclarar en el texto de la publicación: "Cristales compatibles: no somos concesionarios oficiales de las marcas."
- Colores: carbón `#0c100b`, lima `#86d508`, blanco. Tipografía Barlow / Barlow Semi Condensed, la misma del sitio.

## Contenido
- `tanda1/`: primera tanda, tal como se entregó en `agrocristal-redes-v2.zip`.
  - Publicaciones (1080×1350): `01-logo.png` · `02-como-cotizar.png` · `03-croquis-y-medidas.png` · `04-envios.png`.
  - Foto de perfil (1080×1080): `perfil-logo-verde.png` (recomendada) y `perfil-logo-negro.png` (alternativa).
  - Portada de Facebook (1640×624): `portada-facebook.png`.
  - `textos-publicaciones.txt`: textos originales, solo como archivo. Para publicar, usar los de `tanda2/textos-para-publicar.txt`, que son más nuevos.
  - **Antes de publicar la 04:** la imagen dice que el retiro por fábrica es solo en Córdoba (también es en Buenos Aires) y no aclara que la entrega a domicilio está sujeta a evaluación.
- `tanda2/publicaciones/`: publicaciones 05 a 12 (1080×1350).
  - 05 Marcas · 06 Búsqueda por foto · 07 Particulares y mayoristas · 08 Formas de pago · 09 Embalaje · 10 Tipos de cristales · 11 Por qué elegirnos · 12 Parabrisas para camiones.
- `destacados/`: tapas de las historias destacadas (1080×1920), 5 globitos en este orden:
  - 1 Marcas · 2 Cómo cotizar · 3 Envíos · 4 Preguntas · 5 Nosotros (la tapa de Nosotros está pendiente).
  - Más adelante, Nosotros puede pasar a ser Reseñas, solo con capturas reales de clientes.
- `historias/`: contenido de cada destacado (1080×1920). Abajo queda espacio para el sticker de enlace o de WhatsApp.
  - Marcas: `marcas-historia.png` (los 27 logos, con la aclaración de compatibles).
  - Cómo cotizar: `como-cotizar-historia.png` (3 pasos y el tip de la foto).
  - Envíos, en este orden: `formas-de-envio-historia.png`, `cajon-madera-historia.png`, `caja-carton-historia.png`.
  - Preguntas: `preguntas-historia.png` (stock, venta por unidad, pagos y "si no sé el código").
- `fotos/`: fotos reales del embalaje, ya limpias. Se borraron la escritura de pedidos, el logo y el nombre del proveedor y los carteles internos.
  - Las fotos donde el nombre del proveedor aparece grande, o donde hay personas, no se usan.
- `tanda2/textos-para-publicar.txt`: textos y hashtags de las publicaciones 01 a 12, más el orden sugerido.
- `guia-perfil-y-whatsapp.md`: textos del perfil y los pasos para Android (cuenta profesional, WhatsApp Business y botón de WhatsApp en Instagram y Facebook).
- `productos/`: publicaciones por producto, una por código.
  - `liebherr-kr-60715.jpg`: parabrisas del conductor Liebherr KR, código 60715.
- `fondos/`: fotos reales para usar de fondo, de Pexels (licencia gratuita para uso comercial).
  - `obra-pexels-38520038.png`: obra en construcción, para grúas y maquinaria vial.
- `herramientas/`: los scripts en Python (cairo + Pillow + OpenCV + rembg) que generaron las piezas. Las rutas están escritas para el entorno donde se armaron.

## Formato de publicación por producto
1. Nico manda la foto de la máquina y el código.
2. Se verifica el código en `docs/data/catalogo.js` para sacar el tipo de cristal y el modelo.
3. La máquina se recorta y se monta sobre un fondo real del lugar donde trabaja: el campo para las agrícolas, una obra para las grúas y las viales. Se ajustan la luz y la sombra, sin inventar nada de la máquina.
4. Se borran nombres, teléfonos, webs y patentes de otras empresas que aparezcan en la foto.
5. Diseño de la pieza:
   - Sello AGROCRISTAL arriba.
   - Etiqueta lima con el tipo de cristal y el código, unida con una línea al cristal, que va marcado con punteado.
   - Categoría, título "PARABRISAS PARA" y "MARCA MODELO" en cursiva.
   - Pastillas: Código · Fabricación nacional · Envíos a todo el país.
   - "Consultá disponibilidad y precio" y el botón "Cotizá por WhatsApp".
