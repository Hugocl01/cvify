import type { ResumeData, Language } from '@/types/resume'
import { stripDiacritics } from '@/lib/document-io'

type Gender = 'f' | 'm'
type ByGender = { f: string; m: string }

interface NamedPerson {
  fullName: string
  gender: Gender
}

interface LocationOption {
  label: string
  phone: () => string
}

interface ExperienceTemplate {
  company: string
  position: ByGender
  startDate: string
  endDate: string
  description: string
}

interface EducationTemplate {
  institution: string
  degree: string
  startDate: string
  endDate: string
}

interface LanguageTemplate {
  name: string
  level: Language['level']
}

interface CertificationTemplate {
  name: string
  issuer: string
  date: string
}

interface ProjectTemplate {
  name: string
  description: string
  url: string
  technologies: string[]
}

interface ProfessionProfile {
  jobTitle: ByGender
  hasWebsite: boolean
  summary: string
  experiences: ExperienceTemplate[]
  education: EducationTemplate[]
  skills: string[]
  languages: LanguageTemplate[]
  certifications: CertificationTemplate[]
  projects: ProjectTemplate[]
}

const randDigits = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('')

function pick<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)]
}

const NAMES_ES: NamedPerson[] = [
  { fullName: 'Camila Rodriguez', gender: 'f' },
  { fullName: 'Diego Fernandez', gender: 'm' },
  { fullName: 'Valentina Torres', gender: 'f' },
  { fullName: 'Mateo Gimenez', gender: 'm' },
  { fullName: 'Sofia Alvarez', gender: 'f' },
  { fullName: 'Nicolas Herrera', gender: 'm' },
  { fullName: 'Julieta Medina', gender: 'f' },
  { fullName: 'Tomas Acosta', gender: 'm' },
  { fullName: 'Martina Sosa', gender: 'f' },
  { fullName: 'Lucas Romero', gender: 'm' },
  { fullName: 'Antonella Ferreyra', gender: 'f' },
  { fullName: 'Facundo Molina', gender: 'm' },
]

const LOCATIONS_ES: LocationOption[] = [
  { label: 'Buenos Aires, Argentina', phone: () => `+54 9 11 ${randDigits(4)} ${randDigits(4)}` },
  { label: 'Cordoba, Argentina', phone: () => `+54 9 351 ${randDigits(3)} ${randDigits(4)}` },
  { label: 'Ciudad de Mexico, Mexico', phone: () => `+52 55 ${randDigits(4)} ${randDigits(4)}` },
  { label: 'Madrid, Espana', phone: () => `+34 6${randDigits(2)} ${randDigits(3)} ${randDigits(3)}` },
  { label: 'Bogota, Colombia', phone: () => `+57 ${randDigits(3)} ${randDigits(3)} ${randDigits(4)}` },
  { label: 'Santiago, Chile', phone: () => `+56 9 ${randDigits(4)} ${randDigits(4)}` },
  { label: 'Lima, Peru', phone: () => `+51 9${randDigits(2)} ${randDigits(3)} ${randDigits(3)}` },
  { label: 'Montevideo, Uruguay', phone: () => `+598 9${randDigits(2)} ${randDigits(3)} ${randDigits(2)}` },
]

const NAMES_EN: NamedPerson[] = [
  { fullName: 'Emma Bennett', gender: 'f' },
  { fullName: 'Jack Dawson', gender: 'm' },
  { fullName: 'Olivia Turner', gender: 'f' },
  { fullName: 'Ethan Walsh', gender: 'm' },
  { fullName: 'Sophie Hayes', gender: 'f' },
  { fullName: 'Liam Carter', gender: 'm' },
  { fullName: 'Grace Coleman', gender: 'f' },
  { fullName: 'Noah Sullivan', gender: 'm' },
  { fullName: 'Charlotte Reed', gender: 'f' },
  { fullName: 'Oliver Grant', gender: 'm' },
  { fullName: 'Amelia Foster', gender: 'f' },
  { fullName: 'Henry Mitchell', gender: 'm' },
]

const LOCATIONS_EN: LocationOption[] = [
  { label: 'Austin, United States', phone: () => `+1 512 ${randDigits(3)} ${randDigits(4)}` },
  { label: 'Seattle, United States', phone: () => `+1 206 ${randDigits(3)} ${randDigits(4)}` },
  { label: 'Chicago, United States', phone: () => `+1 312 ${randDigits(3)} ${randDigits(4)}` },
  { label: 'London, United Kingdom', phone: () => `+44 7${randDigits(3)} ${randDigits(3)} ${randDigits(3)}` },
  { label: 'Manchester, United Kingdom', phone: () => `+44 7${randDigits(3)} ${randDigits(3)} ${randDigits(3)}` },
  { label: 'Toronto, Canada', phone: () => `+1 416 ${randDigits(3)} ${randDigits(4)}` },
  { label: 'Sydney, Australia', phone: () => `+61 4${randDigits(2)} ${randDigits(3)} ${randDigits(3)}` },
  { label: 'Dublin, Ireland', phone: () => `+353 8${randDigits(1)} ${randDigits(3)} ${randDigits(4)}` },
]

const PROFESSION_PROFILES_ES: ProfessionProfile[] = [
  // Software
  {
    jobTitle: { f: 'Ingeniera de Software Senior', m: 'Ingeniero de Software Senior' },
    hasWebsite: true,
    summary:
      'Ingeniera de software con más de 8 años construyendo plataformas de alto tráfico. Me especializo en performance de backend y sistemas de pagos, con foco en reducir latencia y fallos en producción.',
    experiences: [
      {
        company: 'Nimbus Data',
        position: { f: 'Ingeniera de Software Senior', m: 'Ingeniero de Software Senior' },
        startDate: '2022-03',
        endDate: '',
        description:
          'Lidero el equipo de plataforma de pagos, reduciendo la latencia p95 de checkout de 820ms a 240ms. Diseñe el sistema de reintentos que bajo los fallos de transaccion en un 63%.',
      },
      {
        company: 'Quantia Labs',
        position: { f: 'Desarrolladora Full Stack', m: 'Desarrollador Full Stack' },
        startDate: '2019-06',
        endDate: '2022-02',
        description:
          'Construi el sistema de facturacion interno usado por 40 mil comercios. Migre el backend de Express a Fastify, recortando el tiempo de respuesta promedio en 35%.',
      },
    ],
    education: [
      { institution: 'Universidad de Buenos Aires', degree: 'Ingenieria en Informatica', startDate: '2013-03', endDate: '2018-12' },
    ],
    skills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'AWS', 'Docker', 'GraphQL'],
    languages: [
      { name: 'Espanol', level: 'Nativo' },
      { name: 'Ingles', level: 'C1' },
      { name: 'Portugues', level: 'B1' },
    ],
    certifications: [{ name: 'AWS Certified Solutions Architect', issuer: 'Amazon Web Services', date: '2023-05' }],
    projects: [
      {
        name: 'OpenLedger',
        description: 'Motor de contabilidad de doble entrada open source, usado en 3 fintechs de la region.',
        url: 'https://github.com/example/openledger',
        technologies: ['Rust', 'Postgres'],
      },
    ],
  },
  // Marketing
  {
    jobTitle: { f: 'Especialista en Marketing Digital', m: 'Especialista en Marketing Digital' },
    hasWebsite: true,
    summary:
      'Especialista en marketing digital con 6 años de experiencia en retail y consumo masivo. Combino estrategia de contenido, paid media y analítica para hacer crecer audiencias y ventas de forma medible.',
    experiences: [
      {
        company: 'Bloom Retail',
        position: { f: 'Coordinadora de Marketing Digital', m: 'Coordinador de Marketing Digital' },
        startDate: '2021-04',
        endDate: '',
        description:
          'Diseñe la estrategia de contenido para redes sociales que incremento el engagement un 74% en ocho meses. Administro un presupuesto mensual de USD 18.000 en Meta Ads y Google Ads.',
      },
      {
        company: 'Ferra Cosmetica',
        position: { f: 'Analista de Marketing', m: 'Analista de Marketing' },
        startDate: '2019-02',
        endDate: '2021-03',
        description:
          'Ejecute campañas de email marketing con una tasa de apertura promedio del 32%, por encima del benchmark del sector (21%).',
      },
    ],
    education: [
      { institution: 'Universidad de Palermo', degree: 'Licenciatura en Marketing', startDate: '2014-03', endDate: '2018-12' },
    ],
    skills: ['SEO', 'Google Analytics', 'Meta Ads', 'Email Marketing', 'Copywriting', 'HubSpot'],
    languages: [
      { name: 'Espanol', level: 'Nativo' },
      { name: 'Ingles', level: 'B2' },
    ],
    certifications: [{ name: 'Google Ads Certification', issuer: 'Google', date: '2022-08' }],
    projects: [
      {
        name: "Newsletter 'Marca Propia'",
        description: 'Boletin quincenal sobre marketing para pequeños negocios, con mas de 3.400 suscriptores.',
        url: '',
        technologies: ['Substack', 'Canva'],
      },
    ],
  },
  // UX/UI Design
  {
    jobTitle: { f: 'Diseñadora UX/UI Senior', m: 'Diseñador UX/UI Senior' },
    hasWebsite: true,
    summary:
      'Diseñadora de producto con 7 años de experiencia liderando procesos de research, prototipado y sistemas de diseño. Me enfoco en reducir fricción y mejorar métricas de activación y retención.',
    experiences: [
      {
        company: 'Solva App',
        position: { f: 'Diseñadora UX/UI Senior', m: 'Diseñador UX/UI Senior' },
        startDate: '2022-01',
        endDate: '',
        description:
          'Lidere el rediseño del onboarding de la app, reduciendo el abandono en el primer uso del 41% al 19%.',
      },
      {
        company: 'Runway Studio',
        position: { f: 'Diseñadora de Producto', m: 'Diseñador de Producto' },
        startDate: '2019-03',
        endDate: '2021-12',
        description:
          'Cree el sistema de diseño usado por 4 equipos de producto, documentando mas de 120 componentes en Figma.',
      },
    ],
    education: [
      { institution: 'Universidad de Buenos Aires', degree: 'Diseño Grafico', startDate: '2014-03', endDate: '2018-12' },
    ],
    skills: ['Figma', 'Design Systems', 'User Research', 'Prototipado', 'Adobe Illustrator', 'Accesibilidad Web'],
    languages: [
      { name: 'Espanol', level: 'Nativo' },
      { name: 'Ingles', level: 'C1' },
    ],
    certifications: [{ name: 'Google UX Design Certificate', issuer: 'Google', date: '2021-11' }],
    projects: [
      {
        name: 'Rediseño de app bancaria (portfolio)',
        description: 'Estudio de caso sobre el rediseño del flujo de transferencias de una billetera virtual.',
        url: '',
        technologies: ['Figma', 'Maze'],
      },
    ],
  },
  // Nursing
  {
    jobTitle: { f: 'Enfermera Profesional', m: 'Enfermero Profesional' },
    hasWebsite: false,
    summary:
      'Enfermera profesional con 7 años de experiencia en terapia intensiva y planta. Fuerte en cuidados críticos, seguridad del paciente y coordinación con equipos médicos bajo presión.',
    experiences: [
      {
        company: 'Hospital Aliviar',
        position: { f: 'Enfermera de Terapia Intensiva', m: 'Enfermero de Terapia Intensiva' },
        startDate: '2020-06',
        endDate: '',
        description:
          'Atiendo en promedio 6 pacientes criticos por turno, coordinando con el equipo medico protocolos de sedacion y ventilacion mecanica.',
      },
      {
        company: 'Clinica Del Valle',
        position: { f: 'Enfermera de Planta', m: 'Enfermero de Planta' },
        startDate: '2017-02',
        endDate: '2020-05',
        description:
          'Reduje los errores de medicacion en mi sector un 28% tras implementar un sistema de doble verificacion.',
      },
    ],
    education: [
      { institution: 'Universidad Nacional de Cordoba', degree: 'Licenciatura en Enfermeria', startDate: '2012-03', endDate: '2016-12' },
    ],
    skills: ['Cuidados Criticos', 'RCP Avanzado', 'Farmacologia', 'Historia Clinica Electronica', 'Trabajo en Equipo'],
    languages: [
      { name: 'Espanol', level: 'Nativo' },
      { name: 'Ingles', level: 'B1' },
    ],
    certifications: [{ name: 'Soporte Vital Avanzado (ACLS)', issuer: 'American Heart Association', date: '2023-02' }],
    projects: [],
  },
  // Accounting
  {
    jobTitle: { f: 'Contadora Publica', m: 'Contador Publico' },
    hasWebsite: false,
    summary:
      'Contadora pública con 6 años en auditoría de estados contables para retail y manufactura. Experiencia en NIIF, planificación fiscal y automatización de cierres contables.',
    experiences: [
      {
        company: 'Vertice Auditores',
        position: { f: 'Contadora Senior', m: 'Contador Senior' },
        startDate: '2021-05',
        endDate: '',
        description:
          'Superviso la auditoria de estados contables de 14 clientes de retail y manufactura, con carteras de hasta USD 40 millones.',
      },
      {
        company: 'Falk & Asociados',
        position: { f: 'Contadora Junior', m: 'Contador Junior' },
        startDate: '2018-01',
        endDate: '2021-04',
        description:
          'Automatice la conciliacion bancaria mensual, reduciendo el tiempo de cierre contable de 5 a 2 dias habiles.',
      },
    ],
    education: [
      { institution: 'Universidad de Buenos Aires', degree: 'Contador Publico', startDate: '2012-03', endDate: '2017-12' },
    ],
    skills: ['NIIF', 'Auditoria', 'SAP', 'Excel Avanzado', 'Planificacion Fiscal'],
    languages: [
      { name: 'Espanol', level: 'Nativo' },
      { name: 'Ingles', level: 'B2' },
    ],
    certifications: [{ name: 'Matricula profesional CPCE', issuer: 'CPCE', date: '2017-12' }],
    projects: [],
  },
  // Law
  {
    jobTitle: { f: 'Abogada Laboralista', m: 'Abogado Laboralista' },
    hasWebsite: false,
    summary:
      'Abogada laboralista con 8 años representando a empresas medianas en litigios y negociación colectiva. Alta tasa de resolución favorable y foco en prevención de conflictos.',
    experiences: [
      {
        company: 'Reyes & Ibarra Abogados',
        position: { f: 'Abogada Senior', m: 'Abogado Senior' },
        startDate: '2020-03',
        endDate: '',
        description:
          'Represento a empresas medianas en mas de 60 causas laborales, con una tasa de resolucion favorable del 82%.',
      },
      {
        company: 'Estudio Juridico Salta',
        position: { f: 'Abogada Junior', m: 'Abogado Junior' },
        startDate: '2017-02',
        endDate: '2020-02',
        description: 'Redacte contratos y dictamenes para 30 clientes corporativos por año.',
      },
    ],
    education: [
      { institution: 'Universidad de Buenos Aires', degree: 'Abogacia', startDate: '2010-03', endDate: '2016-12' },
    ],
    skills: ['Derecho Laboral', 'Negociacion', 'Redaccion de Contratos', 'Litigio', 'Mediacion'],
    languages: [
      { name: 'Espanol', level: 'Nativo' },
      { name: 'Ingles', level: 'C1' },
      { name: 'Frances', level: 'A2' },
    ],
    certifications: [],
    projects: [],
  },
  // Teaching
  {
    jobTitle: { f: 'Profesora de Matematica', m: 'Profesor de Matematica' },
    hasWebsite: false,
    summary:
      'Profesora de matemática de nivel secundario con 8 años de experiencia. Diseño material didáctico digital y programas de olimpiadas, con resultados sostenidos en aprobación de exámenes.',
    experiences: [
      {
        company: 'Colegio San Martin',
        position: { f: 'Profesora de Matematica', m: 'Profesor de Matematica' },
        startDate: '2019-03',
        endDate: '',
        description:
          'Dicto clases a 6 divisiones de nivel secundario, con un promedio de aprobacion en examenes finales del 91%.',
      },
      {
        company: 'Instituto Belgrano',
        position: { f: 'Profesora Suplente', m: 'Profesor Suplente' },
        startDate: '2016-03',
        endDate: '2019-02',
        description: 'Diseñe material didactico digital usado por 3 colegas del departamento de exactas.',
      },
    ],
    education: [
      { institution: 'Instituto Superior del Profesorado', degree: 'Profesorado en Matematica', startDate: '2011-03', endDate: '2015-12' },
    ],
    skills: ['Planificacion Didactica', 'Google Classroom', 'Evaluacion Formativa', 'GeoGebra'],
    languages: [
      { name: 'Espanol', level: 'Nativo' },
      { name: 'Ingles', level: 'B1' },
    ],
    certifications: [],
    projects: [
      {
        name: 'Taller de Olimpiadas de Matematica',
        description: 'Programa extracurricular que prepare a 15 estudiantes; 3 de ellos clasificaron a la instancia nacional.',
        url: '',
        technologies: [],
      },
    ],
  },
  // Mechanical Engineering
  {
    jobTitle: { f: 'Ingeniera Mecanica', m: 'Ingeniero Mecanico' },
    hasWebsite: false,
    summary:
      'Ingeniera mecánica con 6 años en mantenimiento industrial y mejora de procesos. Experiencia en mantenimiento predictivo, Six Sigma y rediseño de componentes para bajar costos.',
    experiences: [
      {
        company: 'Acerika Industrial',
        position: { f: 'Ingeniera de Mantenimiento', m: 'Ingeniero de Mantenimiento' },
        startDate: '2021-06',
        endDate: '',
        description:
          'Reduje el tiempo de inactividad no planificado de la linea de produccion un 23% implementando mantenimiento predictivo.',
      },
      {
        company: 'Forja del Sur',
        position: { f: 'Ingeniera de Planta Junior', m: 'Ingeniero de Planta Junior' },
        startDate: '2018-03',
        endDate: '2021-05',
        description: 'Rediseñe 4 componentes criticos que bajaron el costo de fabricacion en un 15%.',
      },
    ],
    education: [
      { institution: 'Universidad Tecnologica Nacional', degree: 'Ingenieria Mecanica', startDate: '2012-03', endDate: '2017-12' },
    ],
    skills: ['SolidWorks', 'Mantenimiento Predictivo', 'Six Sigma', 'AutoCAD', 'Gestion de Proyectos'],
    languages: [
      { name: 'Espanol', level: 'Nativo' },
      { name: 'Ingles', level: 'B2' },
    ],
    certifications: [{ name: 'Green Belt Six Sigma', issuer: 'ASQ', date: '2022-04' }],
    projects: [],
  },
  // Culinary
  {
    jobTitle: { f: 'Chef Ejecutiva', m: 'Chef Ejecutivo' },
    hasWebsite: false,
    summary:
      'Chef con 8 años de trayectoria en cocina de autor y gestión de equipos. Experiencia en diseño de menús de temporada, costeo y operación de servicios de alto volumen.',
    experiences: [
      {
        company: 'Restaurante Umbral',
        position: { f: 'Chef Ejecutiva', m: 'Chef Ejecutivo' },
        startDate: '2020-09',
        endDate: '',
        description:
          'Dirijo una cocina de 9 personas y rediseñe el menu de temporada, aumentando el ticket promedio un 18%.',
      },
      {
        company: 'Casa Oliva',
        position: { f: 'Sous Chef', m: 'Sous Chef' },
        startDate: '2017-04',
        endDate: '2020-08',
        description: 'Supervise la linea caliente durante servicios de hasta 120 cubiertos por noche.',
      },
    ],
    education: [
      { institution: 'Instituto Argentino de Gastronomia', degree: 'Tecnicatura en Gastronomia', startDate: '2014-03', endDate: '2016-12' },
    ],
    skills: ['Gestion de Cocina', 'Costeo de Menus', 'Cocina de Autor', 'Seguridad Alimentaria', 'Liderazgo de Equipos'],
    languages: [
      { name: 'Espanol', level: 'Nativo' },
      { name: 'Ingles', level: 'B1' },
      { name: 'Italiano', level: 'B1' },
    ],
    certifications: [],
    projects: [],
  },
  // Sales
  {
    jobTitle: { f: 'Ejecutiva de Ventas B2B', m: 'Ejecutivo de Ventas B2B' },
    hasWebsite: false,
    summary:
      'Ejecutiva de ventas B2B con 6 años vendiendo software a grandes cuentas. Historial de superar objetivos anuales mediante prospección, negociación y gestión de pipeline.',
    experiences: [
      {
        company: 'Traxion Software',
        position: { f: 'Ejecutiva de Cuentas Senior', m: 'Ejecutivo de Cuentas Senior' },
        startDate: '2021-02',
        endDate: '',
        description:
          'Cerre contratos anuales por USD 620.000 en el ultimo ejercicio, superando el objetivo un 34%.',
      },
      {
        company: 'Delta Suministros',
        position: { f: 'Ejecutiva Comercial', m: 'Ejecutivo Comercial' },
        startDate: '2018-04',
        endDate: '2021-01',
        description: 'Genere una cartera de 45 clientes nuevos en tres años mediante prospeccion en frio.',
      },
    ],
    education: [
      { institution: 'Universidad de San Andres', degree: 'Licenciatura en Comercializacion', startDate: '2013-03', endDate: '2017-12' },
    ],
    skills: ['Negociacion', 'CRM (Salesforce)', 'Prospeccion', 'Cierre de Ventas', 'Forecasting'],
    languages: [
      { name: 'Espanol', level: 'Nativo' },
      { name: 'Ingles', level: 'B2' },
    ],
    certifications: [],
    projects: [],
  },
]

const PROFESSION_PROFILES_EN: ProfessionProfile[] = [
  // Software
  {
    jobTitle: { f: 'Senior Software Engineer', m: 'Senior Software Engineer' },
    hasWebsite: true,
    summary:
      'Software engineer with over 8 years building high-traffic platforms. I specialize in backend performance and payment systems, with a focus on reducing latency and production failures.',
    experiences: [
      {
        company: 'Nimbus Data',
        position: { f: 'Senior Software Engineer', m: 'Senior Software Engineer' },
        startDate: '2022-03',
        endDate: '',
        description:
          'Lead the payments platform team, reducing p95 checkout latency from 820ms to 240ms. Designed the retry system that cut transaction failures by 63%.',
      },
      {
        company: 'Quantia Labs',
        position: { f: 'Full Stack Developer', m: 'Full Stack Developer' },
        startDate: '2019-06',
        endDate: '2022-02',
        description:
          'Built the internal billing system used by 40,000 merchants. Migrated the backend from Express to Fastify, cutting average response time by 35%.',
      },
    ],
    education: [
      { institution: 'University of Texas at Austin', degree: 'B.S. in Computer Science', startDate: '2013-03', endDate: '2018-12' },
    ],
    skills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'AWS', 'Docker', 'GraphQL'],
    languages: [
      { name: 'English', level: 'Nativo' },
      { name: 'Spanish', level: 'C1' },
      { name: 'Portuguese', level: 'B1' },
    ],
    certifications: [{ name: 'AWS Certified Solutions Architect', issuer: 'Amazon Web Services', date: '2023-05' }],
    projects: [
      {
        name: 'OpenLedger',
        description: 'Open source double-entry accounting engine, used by 3 fintech companies in the region.',
        url: 'https://github.com/example/openledger',
        technologies: ['Rust', 'Postgres'],
      },
    ],
  },
  // Marketing
  {
    jobTitle: { f: 'Digital Marketing Specialist', m: 'Digital Marketing Specialist' },
    hasWebsite: true,
    summary:
      'Digital marketing specialist with 6 years of experience in retail and consumer goods. I combine content strategy, paid media, and analytics to grow audiences and sales in a measurable way.',
    experiences: [
      {
        company: 'Bloom Retail',
        position: { f: 'Digital Marketing Coordinator', m: 'Digital Marketing Coordinator' },
        startDate: '2021-04',
        endDate: '',
        description:
          'Designed the social media content strategy that increased engagement by 74% in eight months. Manage a monthly budget of USD 18,000 across Meta Ads and Google Ads.',
      },
      {
        company: 'Ferra Cosmetics',
        position: { f: 'Marketing Analyst', m: 'Marketing Analyst' },
        startDate: '2019-02',
        endDate: '2021-03',
        description:
          'Ran email marketing campaigns with an average open rate of 32%, above the industry benchmark (21%).',
      },
    ],
    education: [
      { institution: 'University of Oregon', degree: 'B.A. in Marketing', startDate: '2014-03', endDate: '2018-12' },
    ],
    skills: ['SEO', 'Google Analytics', 'Meta Ads', 'Email Marketing', 'Copywriting', 'HubSpot'],
    languages: [
      { name: 'English', level: 'Nativo' },
      { name: 'Spanish', level: 'B2' },
    ],
    certifications: [{ name: 'Google Ads Certification', issuer: 'Google', date: '2022-08' }],
    projects: [
      {
        name: "'Brand Notes' Newsletter",
        description: 'Biweekly newsletter about marketing for small businesses, with more than 3,400 subscribers.',
        url: '',
        technologies: ['Substack', 'Canva'],
      },
    ],
  },
  // UX/UI Design
  {
    jobTitle: { f: 'Senior UX/UI Designer', m: 'Senior UX/UI Designer' },
    hasWebsite: true,
    summary:
      'Product designer with 7 years of experience leading research, prototyping, and design systems. I focus on reducing friction and improving activation and retention metrics.',
    experiences: [
      {
        company: 'Solva App',
        position: { f: 'Senior UX/UI Designer', m: 'Senior UX/UI Designer' },
        startDate: '2022-01',
        endDate: '',
        description:
          'Led the redesign of the app onboarding flow, reducing first-use drop-off from 41% to 19%.',
      },
      {
        company: 'Runway Studio',
        position: { f: 'Product Designer', m: 'Product Designer' },
        startDate: '2019-03',
        endDate: '2021-12',
        description:
          'Created the design system used by 4 product teams, documenting more than 120 components in Figma.',
      },
    ],
    education: [
      { institution: 'Savannah College of Art and Design', degree: 'B.F.A. in Graphic Design', startDate: '2014-03', endDate: '2018-12' },
    ],
    skills: ['Figma', 'Design Systems', 'User Research', 'Prototyping', 'Adobe Illustrator', 'Web Accessibility'],
    languages: [
      { name: 'English', level: 'Nativo' },
      { name: 'Spanish', level: 'C1' },
    ],
    certifications: [{ name: 'Google UX Design Certificate', issuer: 'Google', date: '2021-11' }],
    projects: [
      {
        name: 'Banking App Redesign (portfolio)',
        description: 'Case study on redesigning the transfer flow of a digital wallet.',
        url: '',
        technologies: ['Figma', 'Maze'],
      },
    ],
  },
  // Nursing
  {
    jobTitle: { f: 'Registered Nurse', m: 'Registered Nurse' },
    hasWebsite: false,
    summary:
      'Registered nurse with 7 years of experience in intensive care and ward nursing. Strong in critical care, patient safety, and coordinating with medical teams under pressure.',
    experiences: [
      {
        company: 'Aliviar Hospital',
        position: { f: 'ICU Nurse', m: 'ICU Nurse' },
        startDate: '2020-06',
        endDate: '',
        description:
          'Care for an average of 6 critical patients per shift, coordinating sedation and mechanical ventilation protocols with the medical team.',
      },
      {
        company: 'Del Valle Clinic',
        position: { f: 'Ward Nurse', m: 'Ward Nurse' },
        startDate: '2017-02',
        endDate: '2020-05',
        description:
          'Reduced medication errors in my unit by 28% after implementing a double-check verification system.',
      },
    ],
    education: [
      { institution: 'University of Michigan', degree: 'B.S. in Nursing', startDate: '2012-03', endDate: '2016-12' },
    ],
    skills: ['Critical Care', 'Advanced CPR', 'Pharmacology', 'Electronic Health Records', 'Teamwork'],
    languages: [
      { name: 'English', level: 'Nativo' },
      { name: 'Spanish', level: 'B1' },
    ],
    certifications: [{ name: 'Advanced Cardiac Life Support (ACLS)', issuer: 'American Heart Association', date: '2023-02' }],
    projects: [],
  },
  // Accounting
  {
    jobTitle: { f: 'Certified Public Accountant', m: 'Certified Public Accountant' },
    hasWebsite: false,
    summary:
      'Certified public accountant with 6 years auditing financial statements for retail and manufacturing companies. Experience in IFRS, tax planning, and closing process automation.',
    experiences: [
      {
        company: 'Vertice Auditors',
        position: { f: 'Senior Accountant', m: 'Senior Accountant' },
        startDate: '2021-05',
        endDate: '',
        description:
          'Oversee the audit of financial statements for 14 retail and manufacturing clients, with portfolios of up to USD 40 million.',
      },
      {
        company: 'Falk & Associates',
        position: { f: 'Junior Accountant', m: 'Junior Accountant' },
        startDate: '2018-01',
        endDate: '2021-04',
        description:
          'Automated the monthly bank reconciliation, reducing the accounting close time from 5 to 2 business days.',
      },
    ],
    education: [
      { institution: 'University of Illinois', degree: 'B.S. in Accounting', startDate: '2012-03', endDate: '2017-12' },
    ],
    skills: ['IFRS', 'Auditing', 'SAP', 'Advanced Excel', 'Tax Planning'],
    languages: [
      { name: 'English', level: 'Nativo' },
      { name: 'Spanish', level: 'B2' },
    ],
    certifications: [{ name: 'CPA License', issuer: 'State Board of Accountancy', date: '2017-12' }],
    projects: [],
  },
  // Law
  {
    jobTitle: { f: 'Employment Lawyer', m: 'Employment Lawyer' },
    hasWebsite: false,
    summary:
      'Employment lawyer with 8 years representing mid-sized companies in litigation and collective bargaining. High rate of favorable outcomes and a focus on conflict prevention.',
    experiences: [
      {
        company: 'Whitfield & Cross Law',
        position: { f: 'Senior Attorney', m: 'Senior Attorney' },
        startDate: '2020-03',
        endDate: '',
        description:
          'Represent mid-sized companies in more than 60 employment cases, with an 82% favorable resolution rate.',
      },
      {
        company: 'Ashford Legal Group',
        position: { f: 'Junior Attorney', m: 'Junior Attorney' },
        startDate: '2017-02',
        endDate: '2020-02',
        description: 'Drafted contracts and legal opinions for 30 corporate clients per year.',
      },
    ],
    education: [
      { institution: 'University of Virginia', degree: 'J.D.', startDate: '2010-03', endDate: '2016-12' },
    ],
    skills: ['Employment Law', 'Negotiation', 'Contract Drafting', 'Litigation', 'Mediation'],
    languages: [
      { name: 'English', level: 'Nativo' },
      { name: 'Spanish', level: 'C1' },
      { name: 'French', level: 'A2' },
    ],
    certifications: [],
    projects: [],
  },
  // Teaching
  {
    jobTitle: { f: 'Math Teacher', m: 'Math Teacher' },
    hasWebsite: false,
    summary:
      'High school math teacher with 8 years of experience. I design digital learning materials and olympiad programs, with sustained results in exam pass rates.',
    experiences: [
      {
        company: 'Lincoln High School',
        position: { f: 'Math Teacher', m: 'Math Teacher' },
        startDate: '2019-03',
        endDate: '',
        description:
          'Teach 6 sections of high school students, with an average final exam pass rate of 91%.',
      },
      {
        company: 'Fairview Academy',
        position: { f: 'Substitute Teacher', m: 'Substitute Teacher' },
        startDate: '2016-03',
        endDate: '2019-02',
        description: 'Designed digital learning materials used by 3 colleagues in the math department.',
      },
    ],
    education: [
      { institution: 'State College of Education', degree: 'B.A. in Mathematics Education', startDate: '2011-03', endDate: '2015-12' },
    ],
    skills: ['Lesson Planning', 'Google Classroom', 'Formative Assessment', 'GeoGebra'],
    languages: [
      { name: 'English', level: 'Nativo' },
      { name: 'Spanish', level: 'B1' },
    ],
    certifications: [],
    projects: [
      {
        name: 'Math Olympiad Workshop',
        description: 'Extracurricular program that prepared 15 students; 3 of them qualified for the national round.',
        url: '',
        technologies: [],
      },
    ],
  },
  // Mechanical Engineering
  {
    jobTitle: { f: 'Mechanical Engineer', m: 'Mechanical Engineer' },
    hasWebsite: false,
    summary:
      'Mechanical engineer with 6 years in industrial maintenance and process improvement. Experience in predictive maintenance, Six Sigma, and component redesign to cut costs.',
    experiences: [
      {
        company: 'Ironclad Industrial',
        position: { f: 'Maintenance Engineer', m: 'Maintenance Engineer' },
        startDate: '2021-06',
        endDate: '',
        description:
          'Reduced unplanned downtime on the production line by 23% by implementing predictive maintenance.',
      },
      {
        company: 'Southgate Forge',
        position: { f: 'Junior Plant Engineer', m: 'Junior Plant Engineer' },
        startDate: '2018-03',
        endDate: '2021-05',
        description: 'Redesigned 4 critical components that cut manufacturing cost by 15%.',
      },
    ],
    education: [
      { institution: 'Georgia Institute of Technology', degree: 'B.S. in Mechanical Engineering', startDate: '2012-03', endDate: '2017-12' },
    ],
    skills: ['SolidWorks', 'Predictive Maintenance', 'Six Sigma', 'AutoCAD', 'Project Management'],
    languages: [
      { name: 'English', level: 'Nativo' },
      { name: 'Spanish', level: 'B2' },
    ],
    certifications: [{ name: 'Six Sigma Green Belt', issuer: 'ASQ', date: '2022-04' }],
    projects: [],
  },
  // Culinary
  {
    jobTitle: { f: 'Executive Chef', m: 'Executive Chef' },
    hasWebsite: false,
    summary:
      'Chef with 8 years of experience in signature cuisine and team management. Experience designing seasonal menus, cost control, and running high-volume services.',
    experiences: [
      {
        company: 'The Birchwood Restaurant',
        position: { f: 'Executive Chef', m: 'Executive Chef' },
        startDate: '2020-09',
        endDate: '',
        description:
          'Run a kitchen of 9 people and redesigned the seasonal menu, increasing the average check by 18%.',
      },
      {
        company: 'Olive House Bistro',
        position: { f: 'Sous Chef', m: 'Sous Chef' },
        startDate: '2017-04',
        endDate: '2020-08',
        description: 'Oversaw the hot line during services of up to 120 covers per night.',
      },
    ],
    education: [
      { institution: 'Culinary Institute of America', degree: 'Culinary Arts Diploma', startDate: '2014-03', endDate: '2016-12' },
    ],
    skills: ['Kitchen Management', 'Menu Costing', 'Signature Cuisine', 'Food Safety', 'Team Leadership'],
    languages: [
      { name: 'English', level: 'Nativo' },
      { name: 'Spanish', level: 'B1' },
      { name: 'Italian', level: 'B1' },
    ],
    certifications: [],
    projects: [],
  },
  // Sales
  {
    jobTitle: { f: 'B2B Sales Executive', m: 'B2B Sales Executive' },
    hasWebsite: false,
    summary:
      'B2B sales executive with 6 years selling software to enterprise accounts. Track record of exceeding annual targets through prospecting, negotiation, and pipeline management.',
    experiences: [
      {
        company: 'Traxion Software',
        position: { f: 'Senior Account Executive', m: 'Senior Account Executive' },
        startDate: '2021-02',
        endDate: '',
        description:
          'Closed USD 620,000 in annual contracts last fiscal year, exceeding target by 34%.',
      },
      {
        company: 'Delta Supply Co.',
        position: { f: 'Account Executive', m: 'Account Executive' },
        startDate: '2018-04',
        endDate: '2021-01',
        description: 'Built a portfolio of 45 new clients over three years through cold outreach.',
      },
    ],
    education: [
      { institution: 'Indiana University', degree: 'B.S. in Marketing', startDate: '2013-03', endDate: '2017-12' },
    ],
    skills: ['Negotiation', 'CRM (Salesforce)', 'Prospecting', 'Deal Closing', 'Forecasting'],
    languages: [
      { name: 'English', level: 'Nativo' },
      { name: 'Spanish', level: 'B2' },
    ],
    certifications: [],
    projects: [],
  },
]

function slugify(fullName: string): string {
  return stripDiacritics(fullName).replace(/[^a-z0-9]+/g, '')
}

export function generateSampleResume(locale: 'es' | 'en' = 'es'): ResumeData {
  const isEn = locale === 'en'
  const person = pick(isEn ? NAMES_EN : NAMES_ES)
  const profile = pick(isEn ? PROFESSION_PROFILES_EN : PROFESSION_PROFILES_ES)
  const location = pick(isEn ? LOCATIONS_EN : LOCATIONS_ES)
  const handle = slugify(person.fullName)
  const emailDomain = isEn ? 'example.com' : 'ejemplo.com'

  return {
    personalInfo: {
      fullName: person.fullName,
      jobTitle: profile.jobTitle[person.gender],
      email: `${handle}@${emailDomain}`,
      phone: location.phone(),
      location: location.label,
      website: profile.hasWebsite ? `https://${handle}.dev` : '',
      linkedin: `linkedin.com/in/${handle}`,
      photo: null,
    },
    summary: profile.summary,
    experiences: profile.experiences.map((exp) => ({
      id: crypto.randomUUID(),
      company: exp.company,
      position: exp.position[person.gender],
      startDate: exp.startDate,
      endDate: exp.endDate,
      description: exp.description,
    })),
    education: profile.education.map((edu) => ({
      id: crypto.randomUUID(),
      institution: edu.institution,
      degree: edu.degree,
      startDate: edu.startDate,
      endDate: edu.endDate,
      description: '',
    })),
    skills: profile.skills,
    languages: profile.languages.map((lang) => ({
      id: crypto.randomUUID(),
      name: lang.name,
      level: lang.level,
    })),
    certifications: profile.certifications.map((cert) => ({
      id: crypto.randomUUID(),
      name: cert.name,
      issuer: cert.issuer,
      date: cert.date,
      url: '',
    })),
    projects: profile.projects.map((proj) => ({
      id: crypto.randomUUID(),
      name: proj.name,
      description: proj.description,
      url: proj.url,
      technologies: proj.technologies,
    })),
    customSections: [],
    sectionOrder: ['experience', 'education', 'skills', 'languages', 'certifications', 'projects'],
  }
}
