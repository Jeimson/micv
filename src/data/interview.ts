/**
 * Preparación de entrevistas para el puesto de Desarrollador Full Stack.
 * Respuestas construidas a partir de la experiencia real de Jeimson Lanz
 * Almedo (ver `src/data/cv.ts`), con estructura STAR (Situación, Acción,
 * Resultado). No incluir logros ni métricas que no estén respaldados por el CV.
 */

export type InterviewCategory = "Técnica" | "Proyectos" | "Conductual" | "Rol y equipo";

export interface InterviewQuestion {
  id: string;
  category: InterviewCategory;
  question: string;
  /** Qué evalúa el entrevistador con esta pregunta. */
  why: string;
  /** S — Situación / contexto (STAR). */
  situation: string;
  /** A — Acciones concretas (STAR). */
  action: string[];
  /** R — Resultado medible o cualitativo (STAR). */
  result: string;
  /** Frase de cierre opcional para conectar con el puesto. */
  closing?: string;
  keywords: string[];
  tip?: string;
}

export const interviewCategories: InterviewCategory[] = [
  "Técnica",
  "Proyectos",
  "Conductual",
  "Rol y equipo",
];

export const targetRole = {
  title: "Desarrollador Full Stack",
  description:
    "Puesto orientado a diseñar, desarrollar y mantener aplicaciones web de extremo a extremo: interfaces modernas con React, servicios y APIs con Node.js/PHP, bases de datos SQL y automatización de procesos de negocio. Se valora el trabajo con equipos multidisciplinarios, la comunicación con negocio, el inglés técnico y la capacidad de convertir requerimientos en entregables medibles.",
  focus: [
    "Frontend con React, JavaScript (ES6+), HTML5 y CSS3",
    "Backend y APIs REST con Node.js y PHP",
    "Bases de datos relacionales: SQL, modelado y optimización",
    "Integraciones ERP/CRM y automatización de procesos",
    "Trabajo con negocio, liderazgo técnico y comunicación",
    "Inglés técnico y aprendizaje continuo",
  ],
};

export const starGuide = [
  { letter: "S", title: "Situación", description: "Contexto breve: empresa, proceso y reto." },
  { letter: "T", title: "Tarea", description: "Tu responsabilidad concreta en ese reto." },
  { letter: "A", title: "Acción", description: "Qué decisiones y acciones técnicas tomaste." },
  { letter: "R", title: "Resultado", description: "Impacto en el negocio, en datos o en el equipo." },
] as const;

export const elevatorPitch = {
  title: "Pitch de 30 segundos",
  subtitle: "Tu presentación para «Háblame de ti» o «¿Por qué aplicas a este puesto?»",
  script:
    "Soy Jeimson Lanz Almedo, Desarrollador Full Stack con 20 años de experiencia construyendo sistemas de gestión empresarial. Empecé en 2006 desarrollando un e-commerce con control de inventarios en PHP y MySQL; después lideré la migración a software libre y el ERP/Intranet de compras y RRHH en Promociones Ferroca; y entre 2018 y 2026 desarrollé en American IcODE una plataforma SaaS de citas con expansión nacional y un sistema de gestión de parcelas que reemplazó por completo el trabajo en Excel. Soy Licenciado en Administración, mención Informática, así que combino visión de negocio con ejecución técnica en React, JavaScript, Node.js, PHP y SQL. Busco un rol Full Stack donde aportar desde el primer día, con foco en resultados medibles y mejora continua.",
  bullets: [
    "20 años de experiencia y evolución constante: diseño web → desarrollo → arquitectura → gestión de proyectos TI.",
    "Cuatro soluciones de alto impacto: SaaS de citas, gestión de activos funerarios, ERP/Intranet de compras y RRHH, e-commerce con inventarios en tiempo real.",
    "Perfil híbrido negocio + tecnología, con inglés avanzado (C1–C2) y disponibilidad remota o híbrida.",
  ],
};

export const interviewQuestions: InterviewQuestion[] = [
  /* ----------------------------- CONDUCTUAL ----------------------------- */
  {
    id: "hablame-de-ti",
    category: "Conductual",
    question: "Háblame de ti y de tu trayectoria profesional.",
    why: "Evalúa claridad, foco y encaje del perfil con el puesto. Es normalmente la primera impresión.",
    situation:
      "Soy Desarrollador Full Stack con 20 años de experiencia y formación híbrida: T.S.U. en Informática (I.U.T.P.E.C, 2006) y Licenciado en Administración, mención Informática (U.N.E.S.R, 2009). Comencé en Tecnoweb en 2006 diseñando y desarrollando un e-commerce con control de inventarios y cadena de suministro en tiempo real sobre PHP/MySQL.",
    action: [
      "Evolucioné de desarrollo frontend y diseño UI/UX hacia backend, bases de datos y arquitectura de sistemas empresariales.",
      "En Promociones Ferroca (CVG Ferrocasa) lideré la migración a software libre y diseñé el ERP/Intranet de procura, compras y RRHH.",
      "En American IcODE (2018–2026) desarrollé una plataforma SaaS multiinquilino de citas online con expansión nacional y un sistema de gestión de parcelas e inhumaciones que reemplazó por completo los flujos en Excel.",
      "Complementé mi perfil con 180 horas de formación intensiva de inglés en 2024, alcanzando nivel avanzado C1–C2.",
    ],
    result:
      "Hoy soy un perfil completo que entiende el negocio, diseña la arquitectura, programa frontend y backend, cuida los datos y acompaña la puesta en marcha. Busco un rol Full Stack donde aplicar React, JavaScript, Node.js, PHP y SQL para entregar productos con impacto medible.",
    keywords: ["Full Stack", "React", "Node.js", "PHP", "SQL", "visión de negocio"],
    tip: "Máximo 45–60 segundos. Sigue un hilo cronológico breve y termina con el puesto al que aspiras.",
  },
  {
    id: "equipos-no-tecnicos",
    category: "Conductual",
    question: "¿Cómo trabajas con equipos no técnicos y traduces sus necesidades en requerimientos?",
    why: "El Full Stack trabaja con producto, negocio y otras áreas; buscan comunicación y empatía.",
    situation:
      "En Promociones Ferroca y American IcODE trabajé con áreas de compras, Recursos Humanos, gerencia y clientes corporativos que describían sus necesidades en términos de proceso, no de software. Por ejemplo, Recursos Humanos gestionaba constancias, permisos operativos y vacaciones con solicitudes dispersas y flujos manuales.",
    action: [
      "Levanté el proceso actual y el deseado mediante entrevistas y observación, identificando puntos de dolor, responsables y reglas de negocio.",
      "Traduje cada necesidad en requerimientos funcionales, historias de usuario y criterios de aceptación claros.",
      "Desarrollé prototipos y entregas incrementales para validar con los usuarios antes de escalar el alcance.",
      "Mantuve comunicación constante en lenguaje de negocio y documenté decisiones y flujos para evitar malentendidos.",
    ],
    result:
      "Recursos Humanos pasó a un esquema de autogestión con flujos de trabajo 100 % digitales, y en procura se logró validar partidas presupuestarias en tiempo real con flujos jerárquicos de aprobación. Mi formación en Administración me permite conversar con gerencia y con desarrolladores sin perder información.",
    keywords: ["comunicación", "requerimientos", "criterios de aceptación", "RRHH", "stakeholders"],
    tip: "Destaca que tu título en Administración es una ventaja directa para este tipo de colaboración.",
  },
  {
    id: "presion-y-prioridades",
    category: "Conductual",
    question: "¿Cómo manejas la presión, las prioridades cambiantes y el trabajo en equipo?",
    why: "Buscan madurez profesional, organización y capacidad de priorizar sin perder calidad.",
    situation:
      "En Vgautos fui Gerente de Sistemas y responsable de la infraestructura tecnológica de todos los departamentos: cualquier falla impactaba la operación comercial. En American IcODE, además, atendía en paralelo varios proyectos: la plataforma SaaS de citas, el sistema de parcelas y los proyectos de diseño y marketing digital.",
    action: [
      "Priorizo por impacto en el negocio y urgencia: primero continuidad operativa, luego entregas comprometidas y después mejoras.",
      "Divido el trabajo en bloques, documento avances y acuerdo expectativas tempranas con los involucrados cuando hay cambios de alcance.",
      "En el equipo practico la comunicación directa: reporto bloqueos a tiempo y comparto conocimiento para que nadie sea un cuello de botella.",
      "Cuando asumo un compromiso, lo hago con fechas realistas y criterios de calidad claros.",
    ],
    result:
      "Mantuve la continuidad de los sistemas en Vgautos y entregué de forma simultánea proyectos de distinta naturaleza en American IcODE, incluyendo un sistema que eliminó por completo el trabajo en Excel para la gestión de parcelas. La presión la convierto en checklist y prioridades, no en improvisación.",
    keywords: ["priorización", "continuidad operativa", "organización", "comunicación", "trabajo en equipo"],
  },
  {
    id: "por-que-contratarte",
    category: "Conductual",
    question: "¿Por qué deberíamos contratarte a ti y no a otro candidato?",
    why: "Evalúa autoconocimiento, propuesta de valor y seguridad sin arrogancia.",
    situation:
      "El puesto pide un Desarrollador Full Stack que construya de extremo a extremo y se comunique bien con negocio. Mi recorrido de 20 años cubre exactamente ese ciclo: frontend, backend, datos, arquitectura y relación con clientes internos.",
    action: [
      "Aporto resultados demostrables: plataforma SaaS con expansión nacional, sistema que reemplazó por completo procesos en Excel, ERP/Intranet de compras y RRHH con flujos 100 % digitales, y e-commerce con inventarios en tiempo real.",
      "Combino base técnica (React, JavaScript ES6+, Node.js, PHP, SQL, APIs REST) con formación en Administración, lo que acelera la comprensión del negocio.",
      "Trabajo con autonomía, soy autodidacta y tengo inglés avanzado C1–C2 para documentación y equipos globales.",
      "Aporto también visión de producto y diseño UI/UX, branding y marketing digital, útil para equipos pequeños o productivos.",
    ],
    result:
      "Puedo integrarme rápido, aportar desde el primer sprint y crecer con el equipo: no solo escribo código, ayudo a que el producto resuelva un problema real del negocio y sea sostenible en el tiempo.",
    keywords: ["propuesta de valor", "Full Stack", "resultados", "autonomía", "inglés C1–C2"],
    tip: "Conecta cada fortaleza con una necesidad explícita de la descripción del puesto.",
  },

  /* ------------------------------ TÉCNICA ------------------------------- */
  {
    id: "experiencia-react",
    category: "Técnica",
    question: "¿Qué experiencia tienes con React y cómo lo usarías en un proyecto Full Stack?",
    why: "Valida tu dominio del framework frontend y tu capacidad de integrarlo con APIs y datos reales.",
    situation:
      "He desarrollado interfaces web durante toda mi trayectoria con JavaScript (ES6+), HTML5 y CSS3, y en los últimos años he trabajado con React para construir interfaces de gestión conectadas a APIs REST. Un ejemplo verificable es el panel de tareas de este mismo CV: React 19 con TypeScript, estados de carga, error y vacío bien resueltos, y persistencia real contra una API.",
    action: [
      "Diseño la interfaz en componentes reutilizables y con estado predecible: formularios controlados, filtros derivados y listas con keys estables.",
      "Consumo APIs REST con un cliente tipado y separo la lógica de datos en hooks (por ejemplo, useTasks) para mantener los componentes limpios.",
      "Modelo explícitamente los estados de carga, error y reintento; valido en cliente y en servidor, nunca solo en la interfaz.",
      "Uso TypeScript para contratos de datos, Tailwind CSS para un sistema de diseño consistente y responsive, y pruebas con Vitest y Testing Library para flujos críticos.",
      "Cuido accesibilidad: HTML semántico, etiquetas asociadas, aria-expanded en acordeones y foco visible.",
    ],
    result:
      "Entrego interfaces mantenibles, rápidas y accesibles que reducen el retrabajo y permiten integrar nuevos módulos sin reescribir la base. En este CV puedes probar el panel de tareas y su API en #/panel para verlo en funcionamiento.",
    closing:
      "Si el equipo usa Next.js, Redux o TanStack Query, mi base de React y JavaScript me permite adaptarme rápido; la arquitectura y los fundamentos son los mismos.",
    keywords: ["React", "TypeScript", "hooks", "API REST", "estados de carga/error", "accesibilidad", "Vitest"],
    tip: "Sé honesto con el nivel: experiencia sólida en JavaScript y React aplicado a paneles de gestión; no exageres años con el framework.",
  },
  {
    id: "saas-multiinquilino",
    category: "Técnica",
    question: "¿Cómo diseñarías la arquitectura Full Stack de un SaaS multiinquilino como Apuntemédico?",
    why: "Evalúa pensamiento arquitectónico, manejo de datos y experiencia real en productos SaaS.",
    situation:
      "Apuntemédico es una plataforma SaaS multiinquilino de citas online que desarrollé en American IcODE: gestiona agendas, asignación de recursos y disponibilidad en tiempo real, con alertas por correo y almacenamiento seguro de registros e historiales.",
    action: [
      "Modelo de datos con aislamiento por inquilino (tenant_id en todas las entidades) y claves compuestas; reglas de negocio centralizadas en el backend, nunca confiando en el cliente.",
      "API REST con validación de entrada, control de acceso por rol y transacciones al reservar un cupo para evitar dobles reservas.",
      "Índices compuestos por inquilino, recurso y rango de fechas para que las consultas de disponibilidad y los calendarios dinámicos respondan en tiempo real.",
      "Procesos asíncronos para notificaciones por correo electrónico, separando la respuesta al usuario del envío de alertas.",
      "Frontend React que consume la API, con estados de carga/error, actualización optimista controlada y feedback claro cuando un horario deja de estar disponible.",
      "Observabilidad y auditoría: trazabilidad de cambios en citas e historiales y respaldo de datos críticos.",
    ],
    result:
      "La plataforma pasó de una necesidad operativa a un producto escalable que sostiene una cartera creciente de usuarios activos y acompañó la expansión nacional del servicio. Además, permitió combinar optimización digital con pauta analítica en Meta para captar nuevos usuarios.",
    closing:
      "En producción añadiría pruebas de carga, monitoreo de latencia por endpoint y una estrategia de caché para las lecturas de agenda más frecuentes.",
    keywords: ["SaaS", "multiinquilino", "arquitectura", "transacciones", "índices", "tiempo real", "APIs REST"],
  },
  {
    id: "optimizacion-sql",
    category: "Técnica",
    question: "¿Cómo optimizas consultas SQL lentas en sistemas con datos críticos?",
    why: "Evalúa profundidad en bases de datos relacionales, algo central en un Full Stack.",
    situation:
      "En el sistema de Parcelas e Inhumaciones del Cementerio Jardines del Orinoco las consultas de contratos, mantenimiento e inventario se resolvían en hojas de cálculo. En Apuntemédico, las consultas relacionales debían sincronizar calendarios dinámicos y disponibilidad en tiempo real.",
    action: [
      "Primero mido: reviso el plan de ejecución (EXPLAIN), tiempos por consulta y volumen de datos; no optimizo a ciegas.",
      "Creo índices selectivos y compuestos alineados con los filtros reales (fecha, recurso, estado) y evito índices redundantes que frenan las escrituras.",
      "Reescribo consultas: elimino SELECT *, reduzco subconsultas correlacionadas, cuido los JOIN y aplico paginación cuando el resultado es extenso.",
      "Evito el problema N+1 en el acceso a datos y, para reportes pesados, evalúo vistas materializadas o tablas resumen actualizadas por procesos programados.",
      "Valido cada cambio con datos representativos y comparo tiempos antes y después; documento el índice y la consulta para el equipo.",
    ],
    result:
      "En Parcelas e Inhumaciones logramos reportes analíticos instantáneos con consultas indexadas, lo que elevó la precisión de los datos, la auditoría interna y la velocidad de respuesta al cliente final, reemplazando por completo el trabajo en Excel. En Apuntemédico, las consultas relacionales complejas permitieron sincronizar calendarios y disponibilidad en tiempo real.",
    keywords: ["SQL", "índices", "EXPLAIN", "consultas relacionales", "reportes", "optimización"],
    tip: "Menciona que también cuidar el modelo de datos evita el 80 % de los problemas de rendimiento.",
  },
  {
    id: "seguridad-datos",
    category: "Técnica",
    question: "¿Cómo garantizas la seguridad y la integridad de datos sensibles?",
    why: "Los sistemas de gestión manejan historiales, contratos y presupuestos; buscan criterio de seguridad.",
    situation:
      "He trabajado con información sensible: registros e historiales en Apuntemédico, contratos y titularidad en el sistema de parcelas, y partidas presupuestarias y datos de personal en el ERP/Intranet de Promociones Ferroca.",
    action: [
      "Validación en dos capas: cliente para experiencia de usuario y servidor como fuente de verdad, con tipos y reglas de negocio explícitas.",
      "Consultas parametrizadas o ORM para prevenir inyección SQL y saneamiento de salidas para evitar XSS.",
      "Principio de mínimo privilegio: cada rol accede solo a lo que necesita (clientes, vendedores, RRHH, compras, administradores).",
      "Flujos de aprobación jerárquicos y registro de auditoría en operaciones críticas como presupuestos y contratos.",
      "Buenas prácticas de plataforma: HTTPS, secretos fuera del código, contraseñas con hash robusto, respaldos y mensajes de error que no filtran detalles internos.",
    ],
    result:
      "Los sistemas operan con datos íntegros y trazables: en Apuntemédico el almacenamiento seguro de registros e historiales fue un requisito del producto, y en el sistema de parcelas la auditoría interna y la precisión mejoraron al eliminar las hojas de cálculo dispersas.",
    closing:
      "Si el stack lo permite, complemento con pruebas de seguridad automatizadas y revisión de dependencias en el pipeline.",
    keywords: ["seguridad", "validación", "mínimo privilegio", "auditoría", "datos sensibles", "OWASP"],
  },
  {
    id: "integraciones-erp",
    category: "Técnica",
    question: "¿Cómo integrarías y automatizarías procesos entre un ERP/CRM y aplicaciones web?",
    why: "Muchos puestos Full Stack exigen conectar sistemas y automatizar procesos; evalúan criterio de integración.",
    situation:
      "En Promociones Ferroca diseñé la arquitectura lógica de un ERP/Intranet de procura y compras y un módulo de autogestión de personal; antes, en Tecnoweb, construí un e-commerce con inventarios y cadena de suministro en tiempo real, y en American IcODE integré marketing digital y sistemas de gestión para clientes corporativos.",
    action: [
      "Mapeo el proceso de negocio de punta a punta e identifico eventos, datos maestros y responsables antes de escribir código.",
      "Expongo y consumo APIs REST con contratos claros, validación de esquemas, códigos de estado correctos y respuestas de error consistentes.",
      "Diseño operaciones idempotentes y reintentos controlados para que una falla de red no duplique órdenes ni deje datos inconsistentes.",
      "Reemplazo flujos manuales en Excel por validaciones en tiempo real: en compras, las partidas presupuestarias se validan contra el presupuesto y las aprobaciones siguen una jerarquía definida.",
      "Automatizo notificaciones y reportes; dejo trazabilidad (logs y auditoría) y monitoreo de las integraciones.",
    ],
    result:
      "En Recursos Humanos las solicitudes de constancias, permisos operativos y vacaciones pasaron a flujos 100 % digitales; en procura se logró validación presupuestaria en tiempo real y bases tecnológicas para eliminar Excel en áreas críticas. En el e-commerce, la integración de inventario y despacho eliminó cuellos de botella comerciales e incrementó la rotación de stock.",
    keywords: ["APIs REST", "ERP", "CRM", "integración", "idempotencia", "automatización", "flujos de aprobación"],
  },
  {
    id: "calidad-y-pruebas",
    category: "Técnica",
    question: "¿Cómo garantizas la calidad y las pruebas en tus proyectos?",
    why: "Evalúan si escribes código verificable y si conoces estrategias de testing más allá de «probar a mano».",
    situation:
      "En sistemas de gestión críticos la calidad se aseguraba con validaciones estrictas, control de integridad de datos y pruebas funcionales con los usuarios. Hoy incorporo la automatización como parte natural del desarrollo: este mismo CV incluye una API de tareas y un panel en React cubiertos con pruebas automatizadas de integración y de interfaz.",
    action: [
      "TypeScript en frontend y validación robusta en el servidor: el contrato de la API es explícito y se prueba con casos felices y de error (títulos inválidos, IDs inexistentes, JSON malformado, concurrencia).",
      "Pruebas de integración de la API con un archivo de datos temporal y peticiones HTTP reales, incluyendo persistencia en disco y reinicio del servidor.",
      "Pruebas de componentes con Vitest, Testing Library y user-event priorizando queries accesibles y flujos de usuario (crear, completar, eliminar, filtrar, reintentar).",
      "Revisión de código entre pares y criterios de aceptación acordados antes de desarrollar; en un equipo con CI, quality gates en cada pull request.",
      "Pruebas manuales exploratorias y validación con usuarios al cerrar cada entrega funcional.",
    ],
    result:
      "El resultado es menos regresiones y más confianza para desplegar: en este proyecto las pruebas verifican desde la persistencia JSON hasta la interacción del usuario final en el panel de tareas.",
    closing:
      "Si el equipo usa Playwright o Cypress para E2E, la mentalidad es la misma: automatizar los flujos críticos de negocio y no solo los caminos felices.",
    keywords: ["testing", "Vitest", "Testing Library", "integración", "TypeScript", "calidad", "CI"],
    tip: "Puedes mencionar que las pruebas de este CV fueron escritas por un subagente de QA independiente como control de calidad.",
  },

  /* ------------------------------ PROYECTOS ----------------------------- */
  {
    id: "proyecto-orgullo",
    category: "Proyectos",
    question: "Háblame del proyecto del que te sientas más orgulloso y de tu rol concreto.",
    why: "Evalúan impacto real, propiedad sobre el resultado y capacidad de explicar logros con evidencia.",
    situation:
      "En American IcODE desarrollé el Sistema de Parcelas e Inhumaciones para el Cementerio Jardines del Orinoco (CVG Ferrocasa). La gestión de asignaciones, contratos, mantenimiento e inventario de espacios dependía de flujos heredados en hojas de cálculo Excel, lentos y difíciles de auditar.",
    action: [
      "Diseñé y desarrollé el sistema de información y control de activos físicos que automatiza asignaciones, contratos, mantenimiento e inventario de espacios.",
      "Modelé los datos en una base de datos relacional y programé consultas complejas e indexadas para generar reportes analíticos instantáneos.",
      "Reemplacé los flujos en Excel por reglas de negocio validadas en el sistema, cuidando la precisión de los datos y la trazabilidad para auditoría.",
      "Acompañé la adopción del sistema para que el equipo administrativo migrara su operación diaria sin perder información.",
    ],
    result:
      "El sistema reemplazó por completo los flujos de trabajo en Excel y elevó los índices de precisión de los datos, la auditoría interna y la velocidad de respuesta al cliente final. Es el proyecto que mejor resume mi enfoque: entender un proceso manual, digitalizarlo con datos confiables y entregar reportes que antes no existían.",
    closing:
      "Si quieres, puedo profundizar en el modelo de datos o en cómo se construían los reportes indexados.",
    keywords: ["transformación digital", "SQL", "reportes analíticos", "Excel", "activos", "impacto"],
  },
  {
    id: "proyecto-no-completado",
    category: "Proyectos",
    question: "Háblame de un proyecto que no se completó o de un fracaso. ¿Qué aprendiste?",
    why: "Evalúan honestidad, autocrítica y capacidad de convertir errores en aprendizajes.",
    situation:
      "En Promociones Ferroca diseñé y desarrollé la Intranet de Compras y RRHH, un ERP corporativo con dos módulos: procura y compras —contratistas, proveedores, partidas presupuestarias y aprobaciones jerárquicas— y autogestión de personal para constancias, permisos y vacaciones. Ambos módulos alcanzaron un 50 % de avance antes del cierre del proyecto y no llegaron a producción.",
    action: [
      "Asumí el aprendizaje: el alcance era muy amplio para el tiempo y el equipo disponible, y el valor no se entregó en incrementos utilizables desde temprano.",
      "Documenté y dejé las bases tecnológicas y la arquitectura para que el conocimiento no se perdiera: el diseño de validación presupuestaria en tiempo real y los flujos 100 % digitales de RRHH quedaron establecidos.",
      "Hoy trabajo con enfoque de MVP: priorizo un módulo con valor real en producción antes de ampliar alcance, con hitos cortos y validación temprana con los usuarios.",
      "Alineo expectativas con los patrocinadores desde el inicio: qué se entrega, en qué fecha y qué queda fuera, revisándolo en cada iteración.",
    ],
    result:
      "El proyecto me dejó una lección que aplico siempre: mejor un entregable pequeño en producción que un sistema grande al 50 %. Desde entonces priorizo por valor, comunico riesgos a tiempo y busco retroalimentación temprana del usuario. Las bases tecnológicas de aquella intranet sirvieron además como referencia para eliminar flujos manuales en Excel en áreas críticas.",
    keywords: ["autocrítica", "MVP", "priorización", "gestión de alcance", "aprendizaje", "ERP/Intranet"],
    tip: "No hables mal de la empresa ni de tus compañeros: céntrate en tu responsabilidad y en el cambio de método.",
  },

  /* --------------------------- ROL Y EQUIPO ----------------------------- */
  {
    id: "ingles-aprendizaje",
    category: "Rol y equipo",
    question: "¿Cuál es tu nivel de inglés y cómo te mantienes actualizado técnicamente?",
    why: "Muchos equipos Full Stack trabajan con documentación, clientes o compañeros en inglés; valoran el aprendizaje continuo.",
    situation:
      "Durante 2024 completé 180 horas de formación intensiva de inglés en el Instituto Universitario de Tecnología del Mar, Guayana: Inglés Básico (A1–B2, 60 h), Intermedio (60 h) y Avanzado C1–C2 (60 h). Vengo de una formación técnica y de gestión que exige actualización constante.",
    action: [
      "Leo documentación oficial, changelogs y artículos técnicos en inglés como parte de mi rutina de trabajo.",
      "Practico con cursos formales cuando necesito estructura y con proyectos reales cuando necesito profundidad: este CV, con React 19, TypeScript, Tailwind v4, pruebas automatizadas y API en Node.js, es un ejemplo.",
      "Me mantengo al día en mi stack principal (React, JavaScript, Node.js, PHP, SQL, APIs REST) y en buenas prácticas de arquitectura, seguridad y accesibilidad.",
      "Comparto lo aprendido con el equipo y documento decisiones para que el conocimiento quede en la organización.",
    ],
    result:
      "Puedo desenvolverme con documentación técnica y comunicación escrita en inglés a nivel avanzado (C1–C2), y tengo el hábito de aprender rápido herramientas nuevas. En un entorno remoto o global, esa combinación reduce la curva de integración.",
    closing:
      "Si el puesto requiere inglés hablado en reuniones diarias, estoy cómodo y en práctica continua.",
    keywords: ["inglés C1–C2", "aprendizaje continuo", "autodidacta", "documentación técnica", "remoto"],
  },
  {
    id: "primeros-90-dias",
    category: "Rol y equipo",
    question: "¿Qué harías en tus primeros 90 días como Desarrollador Full Stack?",
    why: "Evalúan planificación, proactividad y cómo te integras a un equipo y a un producto existente.",
    situation:
      "Llego a un equipo con un producto, un código y un negocio que entender. Mi prioridad inicial es aprender antes de proponer cambios grandes, pero entregar valor desde etapas tempranas.",
    action: [
      "Días 1–30: entender el negocio, los usuarios y la arquitectura; configurar el entorno, leer el código y la documentación, y aportar mejoras pequeñas y seguras (bugs, pruebas, documentación) para generar confianza.",
      "Días 31–60: asumir tareas de mayor alcance de principio a fin, preferiblemente con impacto visible en el usuario; alinear con el equipo estándares de revisión de código, pruebas y criterios de aceptación.",
      "Días 61–90: proponer y ejecutar una mejora concreta de impacto medible, por ejemplo optimizar consultas SQL lentas, reducir tiempos de carga, automatizar un proceso manual o elevar la cobertura de pruebas de un flujo crítico.",
      "Durante todo el proceso: comunicar avances y bloqueos a tiempo, documentar decisiones y pedir feedback de forma regular.",
    ],
    result:
      "A los 90 días espero ser un miembro totalmente productivo del equipo, con al menos una mejora medible entregada y un plan de crecimiento acordado con mi líder. Mi experiencia previa en SaaS, ERP/Intranet y gestión de proyectos me permite integrarme con velocidad y criterio de negocio.",
    keywords: ["primeros 90 días", "onboarding", "impacto", "planificación", "proactividad"],
    tip: "Personaliza esta respuesta con el nombre del producto y del equipo cuando conozcas más detalles de la empresa.",
  },
];

export interface InterviewerQuestion {
  question: string;
  why: string;
}

export const questionsForInterviewer: InterviewerQuestion[] = [
  {
    question: "¿Cómo se ve un trimestre exitoso para esta posición de Desarrollador Full Stack?",
    why: "Demuestra orientación a resultados y te ayuda a conocer las expectativas reales del rol.",
  },
  {
    question: "¿Qué stack usan hoy en frontend y backend, y hay planes de migración a corto plazo?",
    why: "Te permite evaluar el encaje técnico y mostrar interés por la evolución del producto.",
  },
  {
    question: "¿Cómo es el flujo actual desde que surge un requerimiento hasta que llega a producción?",
    why: "Revela madurez del equipo en refinamiento, revisión de código, pruebas y despliegue.",
  },
  {
    question: "¿Cuáles son los principales retos técnicos del producto en los próximos seis meses?",
    why: "Te da la oportunidad de conectar tus fortalezas (datos, rendimiento, integraciones) con sus necesidades.",
  },
  {
    question: "¿Cómo se organiza el equipo para el trabajo remoto o híbrido y cómo se comparte el conocimiento?",
    why: "Muestra interés en el trabajo en equipo y en la cultura de documentación y colaboración.",
  },
];
