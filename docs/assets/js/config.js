/*
 * ===================================================================
 *  AGROCRISTAL — CONFIGURACIÓN COMERCIAL
 *  Todo lo que puede cambiar sin tocar el resto del código está acá.
 * ===================================================================
 */
window.AGROCRISTAL_CONFIG = {

  /* Número comercial de WhatsApp en formato internacional, SOLO dígitos:
     54 (Argentina) + 9 (celular) + código de área sin 0 + número sin 15.
     Ejemplo actual: +54 9 351 296-2499  ->  "5493512962499"            */
  whatsappNumero: "5493512962499",

  /* Cómo se muestra el número a las personas (texto visible). */
  whatsappNumeroVisible: "+54 9 351 296-2499",

  /* Cantidad mínima TOTAL de unidades para una cotización mayorista.
     Se cuenta la suma de unidades, sin importar cuántos códigos distintos. */
  minimoMayorista: 6,

  /* Mensaje inicial del botón flotante de WhatsApp (consulta general). */
  mensajeConsultaGeneral:
    "¡Hola! Quisiera realizar una consulta sobre cristales para maquinaria agrícola.",

  /* Textos de la burbuja que acompaña al botón flotante. */
  burbujaWhatsapp: "¡Hola! ¿Buscás un cristal? Escribinos.",

  /* Si el enlace de WhatsApp supera esta longitud (caracteres), la app no
     precarga el mensaje: pide copiarlo y abre el chat vacío para pegarlo.
     Evita fallas con solicitudes muy extensas en algunos navegadores.   */
  largoMaximoEnlace: 3800,

  /* Cantidad de tarjetas que se muestran por tanda en el catálogo. */
  tarjetasPorTanda: 24
};
