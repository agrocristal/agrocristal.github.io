# AGROCRISTAL — Sistema de cotizaciones (uso interno)

Herramienta interna para armar presupuestos comerciales de cristales. **No es un sistema de facturación** y **no se publica en el sitio web** (GitHub Pages solo publica la carpeta `docs/`).

La app funciona dentro de Claude (se entra con la cuenta de AGROCRISTAL). Los datos —productos, costos, listas de precios, cotizaciones, clientes y proformas— viven en la base privada de la app, **nunca en este repositorio**. Acá solo está el código. Los porcentajes de ganancia tampoco están en el código: se configuran en *Ajustes* y se guardan en la base.

## Qué hace
1. Importa la proforma PDF del proveedor y controla cantidades, importes, IVA y totales.
1. Importa la lista de precios del proveedor en Excel (Productos → Importar lista de precios): toma el precio del cliente de referencia configurado y, para los códigos que no lo tienen, pide elegir qué precio tomar. El precio de lista es el importe neto + 21 % de IVA. Solo lee la hoja con las columnas Cod.Prod. e Importe; no guarda el Excel.
2. Mantiene la base de productos con lista particular y mayorista, reglas por producto e historial de costos.
3. Arma cotizaciones desde una proforma, desde la base o con cristales cargados a mano, con descuentos, condiciones y avisos de rentabilidad.
4. Genera el PDF con logo y número correlativo, lo guarda y permite compartirlo.
5. Historial con estados, duplicado, exportación a Excel y copias de seguridad.

## Carpetas
```
cotizador/
  src/sistema.html          código de la app (HTML + CSS + JS en un archivo)
  assets/                   catálogo público, logo del presupuesto, ícono de la app y favicon
  herramientas/construir.py arma dist/index.html (lo que se sube a la app)
  herramientas/catalogo.py  regenera assets/catalogo.json desde docs/data/catalogo.js
```

## Actualizar
Desde la carpeta `cotizador`:
```
python3 herramientas/catalogo.py    # si cambió el catálogo del sitio
python3 herramientas/construir.py   # genera dist/index.html (no se versiona)
```
Después se sube `dist/index.html` a la app (lo hace Claude). Capacidades declaradas: `db` (lectura y escritura solo para dueño y editores), `assets`, `downloads` y `desktop`.

## Pasar el sistema a otra cuenta de Claude
1. En el sistema actual: *Ajustes → Descargar copia completa (.zip)*. Incluye todos los datos y los PDF guardados.
2. En la cuenta nueva: pedirle a Claude que cree el sistema con `cotizador/` de este repositorio (ejecutar `herramientas/construir.py` y subir `dist/index.html` como artifact con las capacidades `db` —reglas: lectura y escritura `admin`—, `assets`, `downloads` y `desktop`).
3. En el sistema nuevo: *Ajustes → Restaurar desde archivo* con el .zip. Sube los PDF y los vuelve a conectar con cada cotización.

## Librerías (cdnjs)
pdf.js 3.11.174, jsPDF 2.5.1, jspdf-autotable 3.8.2, SheetJS 0.18.5, JSZip 3.10.1.
