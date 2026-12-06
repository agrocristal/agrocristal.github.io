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

  /* Cantidad mínima de unidades POR CÓDIGO para una cotización mayorista.
     Cada código de la solicitud debe tener al menos esta cantidad. */
  minimoMayorista: 4,

  /* Mensaje inicial del botón flotante de WhatsApp (consulta general). */
  /* Mensaje que se abre en WhatsApp para enviar la foto de un cristal que no está en el catálogo. */
  mensajeFoto: '¡Hola! No encuentro mi cristal en el catálogo. Les mando una foto. Marca y modelo de la máquina: ',

  /* Mensaje que se abre en WhatsApp desde el aviso de parabrisas para camiones. */
  mensajeCamion: '¡Hola! Quería consultar por un parabrisas de camión. Marca y modelo: ',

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
