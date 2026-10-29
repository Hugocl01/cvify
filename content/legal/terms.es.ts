import { LEGAL_UPDATED, OWNER } from './owner'

export const termsEs = {
  title: 'Términos de uso y aviso legal',
  updated: LEGAL_UPDATED,
  intro: 'Al usar CVify aceptas estos términos. Léelos con atención; si no estás de acuerdo, no uses el servicio.',
  sections: [
    {
      heading: '1. Titular del servicio',
      body: [
        `En cumplimiento del artículo 10 de la Ley 34/2002 (LSSI-CE), se informa de que el titular de CVify es ${OWNER.name}, con NIF/CIF ${OWNER.taxId}, domicilio en ${OWNER.address} y correo de contacto ${OWNER.email}.`,
      ],
    },
    {
      heading: '2. El servicio',
      body: [
        'CVify es una herramienta gratuita para crear currículums y cartas de presentación que funciona en tu navegador. No requiere registro ni cuenta. Incluye funciones opcionales como la exportación a PDF, Word o JSON, la importación de documentos, la revisión orientativa para sistemas ATS, el seguimiento de candidaturas y los enlaces para compartir.',
      ],
    },
    {
      heading: '3. Tu contenido',
      body: [
        'El contenido que introduces es tuyo. CVify no reclama ningún derecho sobre él: se procesa en tu navegador para generar la vista previa y los archivos que descargas.',
        'Eres responsable de que sea exacto y lícito, de tener derecho a usar las imágenes y los textos que incluyas, y de contar con la autorización de las personas cuyos datos incluyas (por ejemplo, referencias). Una persona que reciba tu enlace de compartir puede leer, copiar y reenviar lo que contiene: comparte solo lo que quieras que vea.',
      ],
    },
    {
      heading: '4. Uso permitido',
      body: [
        'Puedes usar CVify para crear tus propios documentos personales o profesionales. No debes usar el servicio para actividades ilegales, para suplantar a otras personas, para difundir contenido ilícito u ofensivo a través de los enlaces cortos, ni para dañar, sobrecargar, automatizar masivamente o eludir las limitaciones técnicas del servicio.',
        'Podemos retirar enlaces cortos o limitar el acceso si detectamos un uso abusivo o ilícito.',
      ],
    },
    {
      heading: '5. Propiedad intelectual y licencia',
      body: [
        'El código fuente de CVify, incluidas las plantillas, se distribuye bajo la licencia MIT (archivo LICENSE). Quien reciba una copia puede usarla, copiarla, modificarla y distribuirla, también con fines comerciales, siempre que conserve el aviso de copyright y el texto de la licencia. El software se ofrece sin garantía de ningún tipo, como indica la propia licencia.',
        'La licencia cubre el código, no tus contenidos (que son tuyos) ni los nombres de terceros. Las dependencias de CVify conservan sus propias licencias. El nombre y el logotipo de CVify identifican este servicio: puedes usarlos para referirte a él, pero no para dar a entender que una versión modificada es el servicio oficial.',
      ],
    },
    {
      heading: '6. Disponibilidad y garantía',
      body: [
        'CVify se ofrece «tal cual», sin garantía de disponibilidad continua ni de ausencia de errores. Los resultados de la revisión automática, la comparación con ofertas y los borradores de carta son orientativos: no garantizan que un sistema ATS real procese tu documento de una forma determinada, ni que consigas una entrevista o un empleo.',
        'Tus documentos se guardan solo en tu navegador. Te recomendamos exportar copias de los importantes: no podemos recuperarlos si se borran.',
      ],
    },
    {
      heading: '7. Responsabilidad',
      body: [
        'En la medida permitida por la ley, el titular no responde de los daños derivados del uso del servicio, de la pérdida de datos guardados en tu dispositivo ni de decisiones que tomes basándote en sus resultados. Esto no limita la responsabilidad que no pueda excluirse legalmente, ni los derechos que te corresponden como consumidor.',
      ],
    },
    {
      heading: '8. Datos personales y cookies',
      body: ['El tratamiento de datos se describe en la política de privacidad y el uso del almacenamiento del navegador en la política de cookies.'],
    },
    {
      heading: '9. Cambios',
      body: [
        'Podemos actualizar el servicio o estos términos. La fecha de arriba indica la última revisión y los cambios importantes se reflejarán en esta página. Seguir usando CVify después de un cambio implica aceptarlo.',
      ],
    },
    {
      heading: '10. Ley aplicable y jurisdicción',
      body: [
        'Estos términos se rigen por la legislación española. Si eres consumidor, se aplican los tribunales de tu domicilio y conservas los derechos que te reconozca la normativa de protección de consumidores de tu país de residencia.',
      ],
    },
    {
      heading: '11. Contacto',
      body: [`Para cualquier duda o reclamación, escribe a ${OWNER.email}.`],
    },
  ],
}
