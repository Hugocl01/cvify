import { LEGAL_UPDATED, OWNER } from './owner'

export const cookiesEs = {
  title: 'Política de cookies',
  updated: LEGAL_UPDATED,
  intro:
    'Esta página explica qué información guarda CVify en tu dispositivo y por qué no mostramos un aviso de consentimiento, conforme al artículo 22.2 de la Ley 34/2002 (LSSI-CE) y a la guía de la Agencia Española de Protección de Datos sobre el uso de cookies.',
  sections: [
    {
      heading: '1. No usamos cookies',
      body: [
        'CVify no instala cookies propias ni de terceros: ni de análisis, ni de publicidad, ni de seguimiento. Tampoco usamos huellas del dispositivo ni píxeles de seguimiento.',
      ],
    },
    {
      heading: '2. Almacenamiento local del navegador',
      body: [
        'Sí usamos tecnologías equivalentes que guardan datos únicamente en tu dispositivo y no se envían a ningún servidor: IndexedDB, localStorage y la caché del navegador.',
        'Documentos (IndexedDB «cvify»): tus currículums, cartas, candidaturas y versiones anteriores. Es lo que hace que tu trabajo siga ahí al volver. Al cerrar la página, localStorage guarda además una copia momentánea del documento abierto («cvify-pending-document») para no perder el último cambio, y se borra al volver a abrir; «cvify-documents» es el formato antiguo, que solo se lee si existe.',
        'Preferencias (localStorage): el tema claro u oscuro («theme»), el modo de vista de la galería («cvify-gallery-view»), el documento activo («cvify-active-id») y las fechas de tu última copia de seguridad y primer uso («cvify-last-backup-at», «cvify-first-seen-at»), que sirven para recordarte que exportes una copia.',
        'Enlaces cortos («cvify-short-links»): los códigos que te permiten revocar los enlaces que has creado. Copia de seguridad automática («cvify-backup»): el acceso al archivo que elijas, si activas esa función en un navegador compatible.',
        'Sincronización entre dispositivos («cvify-sync-code», «cvify-sync-last», «cvify-sync-deleted», «cvify-sync-deleted-applications»): el código con el que tu navegador se sincroniza con tus otros dispositivos si activas esa función, la fecha de la última sincronización y los documentos y candidaturas que has borrado, para no recuperarlos desde otro dispositivo. El código no se envía a ningún servidor.',
        'Uso sin conexión (caché del navegador): copia de las páginas y recursos de la aplicación para que funcione sin internet. No contiene tus documentos.',
      ],
    },
    {
      heading: '3. Por qué no pedimos consentimiento',
      body: [
        'El artículo 22.2 de la LSSI-CE exige consentimiento para almacenar o acceder a información en el dispositivo, salvo que sea estrictamente necesario para prestar un servicio que has solicitado. Todo lo anterior se usa solo para que la aplicación funcione y recuerde tus datos y preferencias a petición tuya, por lo que queda exento y no mostramos banner.',
        'Si en el futuro añadiéramos cookies o tecnologías no exentas (por ejemplo, de publicidad o analítica con identificadores), pediremos tu consentimiento antes de usarlas y actualizaremos esta página.',
      ],
    },
    {
      heading: '4. Analítica',
      body: [
        'Usamos Vercel Web Analytics para medir el uso de forma agregada. No usa cookies ni guarda información en tu dispositivo. Encontrarás más detalle en la política de privacidad.',
      ],
    },
    {
      heading: '5. Cómo borrar estos datos',
      body: [
        'Puedes borrar un documento desde «Mis documentos», o eliminar todo lo que CVify guarda desde los ajustes de tu navegador (datos del sitio o «borrar datos de navegación» para este dominio). Al hacerlo perderás los documentos que no hayas exportado antes.',
      ],
    },
    {
      heading: '6. Contacto',
      body: [`Si tienes preguntas sobre esta política, escribe a ${OWNER.email}.`],
    },
  ],
}
