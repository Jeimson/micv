/**
 * FUENTE DE VERDAD del CV de Jeimson Lanz Almedo.
 * Contenido reescrito (orientado a resultados, palabras clave ATS y claridad)
 * a partir del PDF "CV JEIMSON 2026 P.pdf". No inventar métricas ni datos:
 * este archivo es el único origen de contenido del CV.
 */

export interface NavItem {
  id: string;
  label: string;
}

export interface Metric {
  value: string;
  label: string;
}

export interface Pillar {
  title: string;
  description: string;
}

export interface AtsMatch {
  keyword: string;
  evidence: string;
}

export interface Experience {
  id: string;
  company: string;
  companyUrl?: string;
  client?: string;
  role: string;
  period: string;
  location: string;
  current?: boolean;
  summary: string;
  achievements: string[];
  stack: string[];
}

export interface Project {
  id: string;
  name: string;
  kicker: string;
  client: string;
  focus: string;
  problem: string;
  solution: string;
  results: string[];
  stack: string[];
  tags: string[];
}

export interface SkillGroup {
  id: string;
  title: string;
  description: string;
  skills: string[];
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  level: string;
  year: string;
  location: string;
}

export interface LanguageItem {
  name: string;
  level: string;
  detail: string;
}

export interface TrainingItem {
  id: string;
  title: string;
  hours: string;
  year: string;
  institution: string;
}

export interface Reference {
  name: string;
  role: string;
  company: string;
  phone: string;
  phoneHref: string;
  email: string;
}

export interface PhoneContact {
  label: string;
  href: string;
}

/* ------------------------------------------------------------------ */
/* Identidad y contacto                                                */
/* ------------------------------------------------------------------ */

export const profile = {
  name: "Jeimson Lanz Almedo",
  firstName: "Jeimson",
  lastName: "Lanz Almedo",
  role: "Desarrollador Full Stack",
  roles: ["Desarrollador Full Stack", "Consultor de Sistemas de Gestión", "IT Project Manager"],
  headline:
    "Construyo plataformas web que convierten procesos manuales en operaciones escalables.",
  subheadline:
    "Desarrollador Full Stack con 20 años de experiencia diseñando y optimizando sistemas de gestión empresarial. Especialista en React, JavaScript (ES6+), Node.js, PHP y SQL, con experiencia liderando soluciones SaaS, ERP/Intranet y e-commerce de extremo a extremo.",
  availability: "Disponible para nuevos retos · Remoto / Híbrido",
  location: "Puerto Ordaz, Estado Bolívar, Venezuela",
  email: "jeimson.lanz@gmail.com",
  phones: [
    { label: "+58 286 961.52.92", href: "tel:+582869615292" },
    { label: "+58 424 953.15.19", href: "tel:+584249531519" },
  ] satisfies PhoneContact[],
  summary:
    "Desarrollador Full Stack con 20 años de trayectoria diseñando, construyendo y optimizando sistemas de gestión para los sectores industrial, automotriz, funerario y de servicios. Combino backend y bases de datos (Node.js, PHP, SQL, APIs REST) con frontend moderno (React, JavaScript ES6+, HTML5, CSS3, UI/UX) para automatizar procesos críticos y convertir flujos manuales en plataformas escalables. He liderado una plataforma SaaS de citas con expansión nacional, un ERP/Intranet de compras y RRHH, un sistema de gestión de activos funerarios que reemplazó por completo el trabajo en Excel y un e-commerce con control de inventarios en tiempo real. Mi formación como Licenciado en Administración, mención Informática, me permite traducir objetivos de negocio en arquitectura, entregables y resultados medibles.",
  terminal: [
    { key: "rol", value: "Desarrollador Full Stack" },
    { key: "enfoque", value: "SaaS · ERP/CRM · Automatización" },
    { key: "stack", value: "React · Node.js · PHP · SQL · APIs REST" },
    { key: "formacion", value: "Lic. en Administración, mención Informática" },
    { key: "idiomas", value: "Español nativo · Inglés C1–C2" },
    { key: "ubicacion", value: "Puerto Ordaz, Venezuela" },
    { key: "modalidad", value: "Remoto · Híbrido" },
  ],
};

export const navItems: NavItem[] = [
  { id: "inicio", label: "Inicio" },
  { id: "perfil", label: "Perfil" },
  { id: "experiencia", label: "Experiencia" },
  { id: "proyectos", label: "Proyectos" },
  { id: "habilidades", label: "Habilidades" },
  { id: "formacion", label: "Formación" },
  { id: "entrevista", label: "Entrevista" },
  { id: "contacto", label: "Contacto" },
];

export const metrics: Metric[] = [
  { value: "20 años", label: "de experiencia construyendo software de gestión" },
  { value: "4 sectores", label: "industrial, automotriz, funerario y servicios" },
  { value: "4+ sistemas", label: "plataformas y sistemas empresariales diseñados" },
  { value: "Full Stack", label: "React · Node.js · PHP · SQL · APIs REST" },
];

/* ------------------------------------------------------------------ */
/* Perfil y propuesta de valor                                         */
/* ------------------------------------------------------------------ */

export const about = {
  eyebrow: "Perfil profesional",
  title: "Visión de negocio, ejecución técnica y foco en resultados",
  paragraphs: [
    "Soy Desarrollador Full Stack y consultor de sistemas de gestión con 20 años de experiencia conectando la operación real de las empresas con infraestructura de software confiable. Diseño aplicaciones web, integraciones y bases de datos que automatizan procesos críticos y eliminan la dependencia de hojas de cálculo y tareas repetitivas.",
    "Mi diferencial es híbrido: soy Licenciado en Administración, mención Informática, y T.S.U. en Informática. Eso me permite sentarme con gerencia, compras o Recursos Humanos, entender el proceso, traducirlo a requerimientos técnicos y entregar soluciones medibles en React, JavaScript (ES6+), Node.js, PHP y SQL.",
    "Trabajo con autonomía, comunicación clara y aprendizaje continuo. En 2024 completé 180 horas de formación intensiva de inglés hasta nivel avanzado (C1–C2) para colaborar con equipos y documentación técnica en entornos globales.",
  ] satisfies string[],
  pillars: [
    {
      title: "De procesos manuales a plataformas",
      description:
        "Reemplacé flujos heredados en Excel por sistemas con validaciones, trazabilidad y reportes instantáneos en procesos de gestión funeraria, compras, RRHH e inventarios.",
    },
    {
      title: "Producto completo, no solo código",
      description:
        "He cubierto el ciclo completo: descubrimiento del proceso, arquitectura, desarrollo frontend y backend, datos, despliegue, marketing digital y soporte a usuarios.",
    },
    {
      title: "Escala y confiabilidad",
      description:
        "Experiencia en SaaS multiinquilino, agendas y disponibilidad en tiempo real, ERP/Intranet, dashboards multi-rol y automatización de alertas y aprobaciones.",
    },
  ] satisfies Pillar[],
};

export const atsMatch: AtsMatch[] = [
  {
    keyword: "React",
    evidence: "Frontend y UI con React, JavaScript ES6+, HTML5 y CSS3; panel de tareas de este CV construido en React 19 + TypeScript.",
  },
  {
    keyword: "Node.js",
    evidence: "Backend y APIs REST con Node.js y PHP; automatización de procesos y servicios para plataformas SaaS e intranets.",
  },
  {
    keyword: "PHP / SQL",
    evidence: "Sistemas de inventario, parcelas e intranet con PHP y SQL: modelado, consultas complejas indexadas y optimización.",
  },
  {
    keyword: "APIs REST e integraciones",
    evidence: "Desarrollo y consumo de APIs REST, conexión de sistemas ERP/CRM y automatización de procesos de negocio.",
  },
  {
    keyword: "SaaS multiinquilino",
    evidence: "Plataforma Apuntemédico: agenda multiinquilino, asignación de recursos y disponibilidad en tiempo real con expansión nacional.",
  },
  {
    keyword: "ERP / CRM",
    evidence: "ERP/Intranet de procura, compras y RRHH con validación presupuestaria en tiempo real y flujos jerárquicos de aprobación.",
  },
  {
    keyword: "Transformación digital",
    evidence: "Sistema de parcelas e inhumaciones que reemplazó por completo los flujos en Excel, con reportes analíticos instantáneos.",
  },
  {
    keyword: "Tiempo real y datos críticos",
    evidence: "Control de inventarios y cadena de suministro en tiempo real, dashboards multi-rol y trazabilidad de despachos.",
  },
  {
    keyword: "Gestión de proyectos TI",
    evidence: "Liderazgo de migración a software libre, proyectos SaaS y ERP; formación en administración y control de procesos.",
  },
  {
    keyword: "Inglés C1–C2",
    evidence: "180 horas de formación intensiva de inglés en 2024 (básico, intermedio y avanzado).",
  },
];

/* ------------------------------------------------------------------ */
/* Experiencia profesional                                             */
/* ------------------------------------------------------------------ */

export const experiences: Experience[] = [
  {
    id: "american-icode",
    company: "American IcODE, C.A.",
    companyUrl: "https://www.americanicode.com.ve",
    role: "Diseñador y Desarrollador Web",
    period: "Ene 2018 — Ago 2026",
    location: "Puerto Ordaz, Estado Bolívar, Venezuela",
    summary:
      "Desarrollo de productos web y plataformas de gestión para clientes corporativos, desde la conceptualización hasta la entrega y crecimiento.",
    achievements: [
      "Desarrollé y lideré Apuntemédico, plataforma SaaS multiinquilino de citas online con gestión de agendas, asignación de recursos y control de disponibilidad en tiempo real.",
      "Implementé consultas relacionales complejas para sincronizar calendarios dinámicos, automatizar alertas por correo electrónico y almacenar registros e historiales de forma segura.",
      "Aceleré la expansión nacional del servicio combinando optimización digital con pauta analítica en Meta, ampliando la captación de usuarios activos.",
      "Digitalicé la gestión de parcelas e inhumaciones del Cementerio Jardines del Orinoco (CVG Ferrocasa): activos físicos, contratos, mantenimiento e inventario con consultas indexadas y reportes analíticos instantáneos.",
      "Reemplacé por completo los flujos heredados en hojas de cálculo Excel, elevando la precisión de los datos, la auditoría interna y la velocidad de respuesta al cliente final.",
      "Cubrí el ciclo completo de diseño y desarrollo web, UI/UX, branding, marketing digital y redes sociales para los proyectos de la firma.",
    ],
    stack: [
      "React",
      "JavaScript (ES6+)",
      "Node.js",
      "PHP",
      "SQL",
      "APIs REST",
      "Figma",
      "WordPress",
      "Meta Ads",
    ],
  },
  {
    id: "promociones-ferroca",
    company: "Promociones Ferroca, S.A. (CVG Ferrocasa)",
    companyUrl: "https://www.cvgferrocasa.com.ve",
    role: "Analista de Telemetría",
    period: "Ago 2014 — Ene 2018",
    location: "Puerto Ordaz, Estado Bolívar, Venezuela",
    summary:
      "Liderazgo del proyecto de migración a software libre y desarrollo del sistema Intranet/ERP corporativo para procura, compras y Recursos Humanos.",
    achievements: [
      "Dirigí el proyecto de migración a software libre de todos los departamentos, programando y diseñando las aplicaciones web del sistema Intranet.",
      "Diseñé la arquitectura lógica de un ERP/Intranet de procura y compras: portafolio de contratistas y proveedores, validación de partidas presupuestarias en tiempo real y flujos jerárquicos de aprobación.",
      "Desarrollé un módulo de autogestión de personal para constancias, permisos operativos y vacaciones, centralizando las solicitudes de RRHH en flujos de trabajo 100 % digitales.",
      "Establecí las bases tecnológicas para eliminar los flujos manuales en Excel en áreas críticas; ambos módulos alcanzaron un 50 % de avance antes del cierre del proyecto.",
    ],
    stack: ["PHP", "SQL", "JavaScript", "HTML5", "CSS3", "Arquitectura ERP", "Software libre", "Linux"],
  },
  {
    id: "vgautos",
    company: "Vgautos, C.A. (Grupo Vieira)",
    companyUrl: "https://www.grupovieira.com",
    role: "Gerente de Sistemas",
    period: "Oct 2013 — Ago 2014",
    location: "Puerto Ordaz, Estado Bolívar, Venezuela",
    summary:
      "Responsable de la infraestructura tecnológica y la continuidad operativa de los sistemas en todos los departamentos de la empresa.",
    achievements: [
      "Gestioné toda la infraestructura tecnológica de la empresa y su correcto funcionamiento en cada uno de los departamentos.",
      "Lideré el soporte a usuarios, el análisis y la solución de fallas y la continuidad de los sistemas involucrados.",
    ],
    stack: ["Infraestructura TI", "Gestión de sistemas", "Soporte técnico", "Continuidad operativa"],
  },
  {
    id: "tecnoweb",
    company: "Tecnoweb, C.A.",
    client: "Cliente: Autosbolivarianos, C.A.",
    role: "Diseñador y Desarrollador Web",
    period: "Jul 2006 — Mar 2015",
    location: "Puerto Ordaz, Estado Bolívar, Venezuela",
    summary:
      "Diseño y desarrollo de un e-commerce con control de inventarios y cadena de suministro en tiempo real, además de piezas gráficas y web para los proyectos de la firma.",
    achievements: [
      "Desarrollé un sistema web de control de inventarios críticos y cadena de suministro en tiempo real con backend PHP/MySQL.",
      "Construí dashboards multi-rol (clientes y vendedores) con cálculo automatizado de precios multidivisa, emisión de órdenes de compra, control de garantías de componentes mecánicos y trazabilidad de estados de despacho.",
      "Eliminé cuellos de botella en la atención comercial e incrementé significativamente la velocidad de rotación de stock y la eficiencia del almacén industrial.",
      "Diseñé y ejecuté piezas gráficas y web para los proyectos de la empresa, desde la conceptualización hasta la entrega.",
    ],
    stack: ["PHP", "MySQL", "JavaScript", "HTML5", "CSS3", "Dashboards multi-rol", "Photoshop", "Illustrator"],
  },
];

/* ------------------------------------------------------------------ */
/* Proyectos destacados                                                */
/* ------------------------------------------------------------------ */

export const projects: Project[] = [
  {
    id: "apuntemedico",
    name: "Apuntemédico",
    kicker: "Plataforma SaaS de citas online y marketing digital",
    client: "American IcODE, C.A.",
    focus: "Asignación de recursos · Agendamiento crítico · SaaS",
    problem:
      "Organizaciones con alta demanda de citas necesitaban coordinar agendas, recursos y disponibilidad sin sobrecargas ni duplicidades, mientras escalaban la captación de usuarios a nivel nacional.",
    solution:
      "Plataforma integral SaaS multiinquilino para la gestión de agendas, asignación de recursos y control de disponibilidad en tiempo real, con consultas relacionales complejas para sincronizar calendarios dinámicos.",
    results: [
      "Alertas automatizadas por correo electrónico y almacenamiento seguro de registros e historiales.",
      "Optimización digital con pauta analítica en Meta para sostener la expansión nacional del servicio.",
      "Bases tecnológicas confiables para una cartera creciente de usuarios activos.",
    ],
    stack: ["React", "JavaScript (ES6+)", "Node.js", "SQL", "APIs REST", "SaaS"],
    tags: ["SaaS", "Tiempo real", "Multiinquilino"],
  },
  {
    id: "jardines-orinoco",
    name: "Sistema de Parcelas e Inhumaciones",
    kicker: "Gestión de activos físicos, mantenimiento y consultas complejas",
    client: "Cementerio Jardines del Orinoco · CVG Ferrocasa (vía American IcODE)",
    focus: "Transformación digital · Reportes analíticos",
    problem:
      "La administración de parcelas, contratos, mantenimiento e inventario de espacios dependía de flujos heredados en hojas de cálculo Excel, lentos, propensos a errores y difíciles de auditar.",
    solution:
      "Sistema de información y control de activos físicos que automatiza asignaciones, contratos, mantenimiento e inventario de espacios, con consultas complejas e indexadas en base de datos relacional para generar reportes analíticos instantáneos.",
    results: [
      "Reemplazó por completo los flujos de trabajo heredados en hojas de cálculo Excel.",
      "Elevó los índices de precisión de datos, auditoría interna y velocidad de respuesta al cliente final.",
      "Reportes analíticos instantáneos para respaldar decisiones operativas.",
    ],
    stack: ["PHP", "SQL relacional", "JavaScript", "Reportes analíticos", "Automatización"],
    tags: ["Transformación digital", "Datos críticos"],
  },
  {
    id: "intranet-compras-rrhh",
    name: "Intranet de Compras y RRHH",
    kicker: "ERP/Intranet corporativo de procura y gestión de personal",
    client: "Promociones Ferroca, S.A. · CVG Ferrocasa",
    focus: "Procura · Gestión de proyectos TI · Flujos de aprobación",
    problem:
      "El ciclo de procura y compras y las solicitudes de personal se gestionaban con flujos manuales en Excel y documentos dispersos, sin trazabilidad ni validaciones en tiempo real.",
    solution:
      "Arquitectura lógica ERP/Intranet con dos módulos: procura y compras —portafolio de contratistas y proveedores, validación en tiempo real de partidas presupuestarias y aprobaciones jerárquicas— y autogestión de personal para constancias, permisos operativos y vacaciones.",
    results: [
      "Flujos de trabajo 100 % digitales para las solicitudes de Recursos Humanos.",
      "Validación presupuestaria en tiempo real y trazabilidad del ciclo de compras.",
      "Bases tecnológicas para eliminar los flujos manuales en Excel; ambos módulos alcanzaron un 50 % de avance antes del cierre del proyecto.",
    ],
    stack: ["PHP", "SQL", "JavaScript", "Arquitectura ERP", "Software libre"],
    tags: ["ERP/Intranet", "Procesos", "RRHH"],
  },
  {
    id: "ecommerce-inventarios",
    name: "E-commerce y Control de Inventarios",
    kicker: "Cadena de suministro y activos en tiempo real",
    client: "Autosbolivarianos, C.A. · Tecnoweb, C.A.",
    focus: "Activos · Cadena de suministro · Multidivisa",
    problem:
      "La operación comercial e industrial necesitaba controlar inventarios críticos, precios en múltiples divisas y despachos sin cuellos de botella en la atención al cliente.",
    solution:
      "Sistema web con backend PHP/MySQL y dashboards multi-rol (clientes y vendedores) con cálculo automatizado de precios multidivisa, emisión de órdenes de compra, control de garantías de componentes mecánicos y trazabilidad de estados de despacho.",
    results: [
      "Eliminó cuellos de botella en la atención comercial.",
      "Incrementó significativamente la velocidad de rotación de stock y la eficiencia del almacén industrial.",
      "Visibilidad en tiempo real de la cadena de suministro y de los estados de despacho.",
    ],
    stack: ["PHP", "MySQL", "JavaScript", "Dashboards multi-rol", "E-commerce"],
    tags: ["Tiempo real", "Inventarios", "Multi-rol"],
  },
];

/* ------------------------------------------------------------------ */
/* Habilidades                                                         */
/* ------------------------------------------------------------------ */

export const skillGroups: SkillGroup[] = [
  {
    id: "frontend",
    title: "Frontend & UI",
    description: "Interfaces modernas, accesibles y centradas en el usuario.",
    skills: ["React", "JavaScript (ES6+)", "HTML5", "CSS3", "Diseño responsive", "UI/UX", "Figma", "WordPress / CMS"],
  },
  {
    id: "backend",
    title: "Backend & Datos",
    description: "Lógica de negocio, APIs y bases de datos relacionales.",
    skills: ["Node.js", "PHP", "SQL", "MySQL", "Modelado de datos", "Consultas avanzadas", "Optimización de consultas", "APIs REST"],
  },
  {
    id: "arquitectura",
    title: "Arquitectura & Integración",
    description: "Sistemas que se conectan y escalan con el negocio.",
    skills: ["ERP / CRM", "SaaS multiinquilino", "Sistemas en tiempo real", "Automatización de procesos", "Integración de sistemas", "Reportes analíticos"],
  },
  {
    id: "gestion",
    title: "Gestión TI & Negocio",
    description: "Tecnología alineada con objetivos operativos y financieros.",
    skills: ["Gestión de proyectos tecnológicos", "Consultoría IT", "Administración de empresas", "Control de procesos e inventarios", "Liderazgo de equipos"],
  },
  {
    id: "herramientas",
    title: "Herramientas & Entornos",
    description: "Stack diario de desarrollo, diseño y productividad.",
    skills: ["Git / GitHub", "VS Code", "Sublime Text", "Linux", "Windows 10 / 11", "Microsoft Office", "Photoshop / Illustrator", "WordPress / CMS"],
  },
  {
    id: "blandas",
    title: "Habilidades blandas",
    description: "Cómo colaboro y lidero en equipos multidisciplinarios.",
    skills: ["Trabajo en equipo", "Liderazgo y responsabilidad", "Organización y proactividad", "Autodidacta", "Creatividad", "Comunicación efectiva"],
  },
];

export const keywords: string[] = [
  "React",
  "JavaScript (ES6+)",
  "Node.js",
  "PHP",
  "SQL",
  "APIs REST",
  "ERP / CRM",
  "SaaS",
  "Automatización de procesos",
  "Bases de datos relacionales",
  "Tiempo real",
  "UI/UX",
];

/* ------------------------------------------------------------------ */
/* Formación, idiomas y capacitaciones                                 */
/* ------------------------------------------------------------------ */

export const education: EducationItem[] = [
  {
    id: "unesr",
    institution: "U.N.E.S.R — Universidad Nacional Experimental Simón Rodríguez",
    degree: "Licenciado en Administración, mención Informática",
    level: "Grado universitario",
    year: "2009",
    location: "Puerto Ordaz, Estado Bolívar",
  },
  {
    id: "iutpec",
    institution: "I.U.T.P.E.C — Instituto Universitario de Tecnología Pedro Emilio Coll",
    degree: "T.S.U. en Informática",
    level: "Técnico Superior Universitario",
    year: "2006",
    location: "Puerto Ordaz, Estado Bolívar",
  },
];

export const languages: LanguageItem[] = [
  {
    name: "Español",
    level: "Nativo",
    detail: "Lengua materna.",
  },
  {
    name: "Inglés",
    level: "Avanzado C1–C2",
    detail: "180 h de formación intensiva en 2024 (básico, intermedio y avanzado).",
  },
];

export const training: TrainingItem[] = [
  {
    id: "ingles-basico",
    title: "Inglés Básico (A1–B2)",
    hours: "60 h",
    year: "2024",
    institution: "Instituto Universitario de Tecnología del Mar, Guayana",
  },
  {
    id: "ingles-intermedio",
    title: "Inglés Intermedio",
    hours: "60 h",
    year: "2024",
    institution: "Instituto Universitario de Tecnología del Mar, Guayana",
  },
  {
    id: "ingles-avanzado",
    title: "Inglés Avanzado (C1–C2)",
    hours: "60 h",
    year: "2024",
    institution: "Instituto Universitario de Tecnología del Mar, Guayana",
  },
];

export const software: string[] = [
  "Windows 10 / 11",
  "Linux",
  "VS Code",
  "Sublime Text",
  "Git & GitHub",
  "Microsoft Office",
  "Photoshop / Illustrator",
  "Figma",
  "WordPress / CMS",
];

/* ------------------------------------------------------------------ */
/* Referencias                                                         */
/* ------------------------------------------------------------------ */

export const references: Reference[] = [
  {
    name: "María Bazan",
    role: "Gerente General",
    company: "Vgautos, C.A.",
    phone: "+58 414 986.05.01",
    phoneHref: "tel:+584149860501",
    email: "mbazan@grupovieira.com",
  },
  {
    name: "Aduk Sanchez",
    role: "Analista de Telemetría",
    company: "Promociones Ferroca, S.A.",
    phone: "+58 424 970.11.91",
    phoneHref: "tel:+584249701191",
    email: "aduksanfer@gmail.com",
  },
];
