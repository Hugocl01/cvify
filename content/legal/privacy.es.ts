import { LEGAL_UPDATED, OWNER } from './owner'

export const privacyEs = {
  title: 'Política de privacidad',
  updated: LEGAL_UPDATED,
  intro:
    'CVify está diseñado para funcionar en tu navegador: tus documentos no se guardan en ningún servidor nuestro, salvo que actives la sincronización opcional entre dispositivos y, entonces, solo en una forma cifrada que no podemos leer. Esta página explica qué datos se tratan, quién los trata, para qué y qué derechos tienes, conforme al Reglamento (UE) 2016/679 (RGPD) y a la Ley Orgánica 3/2018 (LOPDGDD).',
  sections: [
    {
      heading: '1. Quién es el responsable',
      body: [
        `El responsable del tratamiento es ${OWNER.name}, con NIF/CIF ${OWNER.taxId} y domicilio en ${OWNER.address}. Puedes contactar en ${OWNER.email}.`,
      ],
    },
    {
      heading: '2. Qué datos introduces y dónde se guardan',
      body: [
        'Los datos de tus currículums y cartas (nombre, contacto, experiencia, formación, fotografía si la añades y el resto de campos del editor), el seguimiento de candidaturas, el historial de versiones y tus preferencias se guardan únicamente en el almacenamiento local de tu navegador (IndexedDB y localStorage), en tu dispositivo.',
        'No se envían a ningún servidor de CVify (salvo, cifrados, si activas la sincronización entre dispositivos: véase el apartado 3) y no podemos verlos, recuperarlos ni borrarlos por ti. Si limpias los datos del sitio o cambias de dispositivo, no estarán disponibles salvo que hayas exportado una copia.',
        'La revisión del currículum (ATS), la comparación con una oferta, la importación de PDF o Word y la exportación a PDF, Word o JSON se hacen también en tu navegador.',
        'Como los datos están en tu dispositivo, tú decides qué incluyes. Evita añadir datos especialmente protegidos (salud, origen étnico, ideología, religión, afiliación sindical u orientación sexual) y datos de terceros que no necesites, como los de tus referencias, sin su conocimiento.',
      ],
    },
    {
      heading: '3. Enlaces para compartir y sincronización',
      body: [
        'Compartir sin servidor: el enlace contiene tu documento comprimido dentro del fragmento de la dirección (lo que va después de #). Los navegadores no envían el fragmento a ningún servidor, así que CVify no recibe ese contenido. Cualquiera que tenga el enlace puede leer el documento, y los servicios donde lo pegues (mensajería, correo, redes) pueden ver el enlace completo.',
        'Enlaces cortos (función opcional): tu navegador cifra el documento con AES-256-GCM y sube solo el texto cifrado, junto con un identificador aleatorio y un código para revocarlo guardado en forma de huella (hash). La clave de descifrado va en el fragmento del enlace y nunca llega al servidor, por lo que no podemos leer el contenido. Los datos cifrados se eliminan automáticamente al vencer el plazo que elijas (7, 30 o 90 días) y puedes revocar el enlace antes desde el navegador donde lo creaste, que guarda localmente el código de revocación.',
        'Sincronización entre dispositivos (función opcional): si la activas, tu navegador genera un código de sincronización que solo conoces tú y, a partir de él, calcula en tu dispositivo una clave de cifrado AES-256-GCM, un identificador y un código de escritura. Sube únicamente el texto cifrado de tus currículums, cartas y seguimiento de candidaturas (con las fotografías, si las tienes), el identificador y la huella (hash) del código de escritura. El código de sincronización y la clave nunca llegan al servidor, por lo que no podemos leer tus documentos ni recuperarlos si pierdes el código. Quien tenga el código puede leer y modificar tus documentos: guárdalo como una contraseña. Los datos cifrados se eliminan 180 días después de su última modificación, o en el momento en que desactivas la función eligiendo borrarlos del servidor.',
        'Para evitar abusos, al crear un enlace corto o al sincronizar se guarda un contador por dirección IP durante una hora como máximo. No se conserva más tiempo ni se usa para otra finalidad.',
        'Las páginas de enlaces compartidos no se indexan en buscadores y no envían información de procedencia (referer).',
      ],
    },
    {
      heading: '4. Analítica y registros del servidor',
      body: [
        'Usamos Vercel Web Analytics para conocer de forma agregada cómo se usa el sitio: páginas visitadas, país aproximado, tipo de dispositivo y navegador, y el uso de funciones (por ejemplo, elegir una plantilla o descargar un PDF). No registramos el contenido de tus documentos ni datos que te identifiquen, no usa cookies ni guarda nada en tu dispositivo, y los eventos de uso se omiten si tu navegador envía la señal «No rastrear».',
        'El servicio de alojamiento (Vercel) puede registrar datos técnicos de cada petición, como la dirección IP, la fecha y el navegador, durante un tiempo limitado y con fines de seguridad y funcionamiento.',
      ],
    },
    {
      heading: '5. Finalidad y base jurídica',
      body: [
        'Prestar el servicio, los enlaces cortos y la sincronización que solicitas: ejecución de lo que pides al usar la aplicación (art. 6.1.b RGPD).',
        'Seguridad, prevención de abusos, medición agregada del uso y mejora del servicio: interés legítimo del responsable (art. 6.1.f RGPD), con un impacto mínimo sobre tu privacidad.',
        'No usamos tus datos para publicidad, perfiles ni decisiones automatizadas.',
      ],
    },
    {
      heading: '6. Destinatarios y transferencias internacionales',
      body: [
        'No vendemos ni cedemos datos. Para ofrecer el servicio intervienen como encargados del tratamiento: Vercel Inc. (alojamiento y analítica) y, si la función de enlaces cortos o la de sincronización está activa, un proveedor de base de datos en memoria (Upstash o Vercel KV) donde se guarda el texto cifrado.',
        'Estos proveedores pueden estar en Estados Unidos. Las transferencias se apoyan en el Marco de Privacidad de Datos UE-EE. UU. o en cláusulas contractuales tipo de la Comisión Europea.',
      ],
    },
    {
      heading: '7. Conservación',
      body: [
        'Los datos de tu navegador se conservan hasta que los borres. Los enlaces cortos, hasta que caduquen o los revoques. Los datos sincronizados, hasta 180 días después de su última modificación o hasta que los borres al desactivar la sincronización. El contador de IP, una hora. Los registros del alojamiento y la analítica, el plazo que fije cada proveedor.',
      ],
    },
    {
      heading: '8. Tus derechos',
      body: [
        'Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad escribiendo a ' + OWNER.email + ', y acreditando tu identidad. Respecto a lo guardado en tu navegador tienes control directo: edítalo, expórtalo (copia .json) o bórralo desde la aplicación o desde los ajustes de datos del sitio de tu navegador.',
        'Si crees que no hemos tratado tus datos correctamente, puedes presentar una reclamación ante la Agencia Española de Protección de Datos (www.aepd.es).',
      ],
    },
    {
      heading: '9. Menores',
      body: [
        'El servicio no está dirigido a menores de 14 años. Si eres menor de esa edad, usa la aplicación con el conocimiento de tus padres o tutores.',
      ],
    },
    {
      heading: '10. Seguridad',
      body: [
        'La conexión usa HTTPS, el sitio aplica una política de seguridad de contenidos que bloquea scripts y conexiones a terceros no previstos, y el contenido de los enlaces cortos y de la sincronización se cifra antes de salir de tu navegador. Ningún sistema es infalible: exporta copias de tus documentos importantes.',
      ],
    },
    {
      heading: '11. Cambios en esta política',
      body: [
        'Podemos actualizar esta política si cambia el servicio o la normativa. La fecha de arriba indica la última revisión, y los cambios importantes se reflejarán en esta página.',
      ],
    },
  ],
}
