export const privacyEs = {
  title: 'Política de privacidad',
  updated: 'Última actualización: 2026',
  intro:
    'CVify está diseñado para funcionar enteramente en tu navegador. Esta página explica, en términos claros, qué información se procesa y qué no.',
  sections: [
    {
      heading: '1. Qué datos introduces',
      body: [
        'Los datos de tu currículum o carta de presentación (nombre, contacto, experiencia, formación, fotografía si la añades, y el resto de campos del editor) se guardan únicamente en el almacenamiento local de tu navegador (IndexedDB), en este dispositivo.',
        'Esos datos no se envían a ningún servidor de CVify. No existe una base de datos remota con tu información: si limpias los datos de este navegador o usas otro dispositivo, esos documentos no estarán disponibles a menos que los hayas exportado antes.',
      ],
    },
    {
      heading: '2. Exportación e importación',
      body: [
        'Cuando exportas un CV o una carta como archivo .json, o generas un PDF, ese archivo se crea en tu propio navegador y se descarga directamente a tu dispositivo. CVify no conserva copia de esos archivos.',
      ],
    },
    {
      heading: '3. Analítica',
      body: [
        'Usamos Vercel Web Analytics para entender de forma agregada y anónima cómo se usa el sitio (por ejemplo, qué páginas se visitan y qué funciones se usan: elegir una plantilla, descargar un PDF, importar un archivo). Nunca registramos el contenido de tus documentos ni datos personales. Este servicio no usa cookies, no identifica a usuarios individuales y se desactiva si tu navegador envía la señal «No rastrear».',
      ],
    },
    {
      heading: '4. Cuentas y terceros',
      body: [
        'CVify no requiere ni ofrece cuentas de usuario. No compartimos, vendemos ni cedemos tus datos a terceros, porque no los recibimos: nunca salen de tu navegador salvo que tú decidas exportarlos.',
      ],
    },
    {
      heading: '5. Tus derechos',
      body: [
        'Como todos los datos viven en tu navegador, tienes control total: puedes editarlos, exportarlos o eliminarlos en cualquier momento borrando un documento en la aplicación o limpiando los datos del sitio desde la configuración de tu navegador.',
      ],
    },
    {
      heading: '6. Contacto',
      body: ['Si tienes preguntas sobre esta política, puedes escribir a [CONTACTO].'],
    },
  ],
}
