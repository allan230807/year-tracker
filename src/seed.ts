import { iso, uid, type State, type Item } from "./core.ts";
export const centers = [
  "US$1.000 al mes × 2",
  "Primer cliente recurrente",
  "Aprobar y disfrutar",
  "Cinco competencias",
];
export const branches = [
  ["Perfil", "Habilidad", "Oportunidades", "Estabilidad", "Ingresos"],
  ["Mercado", "Validación", "Solución", "Ventas", "Renovación"],
  ["Rendimiento", "Aprendizaje", "Amistades", "Oportunidades", "Experiencias"],
  ["Ventas", "Datos", "Automatización", "IA aplicada", "Despliegue"],
];
export const steps = [
  [
    "CV en español e inglés|Perfil profesional optimizado|Publicar portafolio|Dos proyectos funcionales|Presentarme en 60 segundos",
    "Tres flujos de trabajo|Integrar APIs y bases de datos|Asistente con datos verificables|Desplegar una solución|Mostrarla a tres personas",
    "Identificar 30 empresas|20 candidaturas adaptadas|15 contactos directos|Tres entrevistas|Una oferta compatible",
    "Recibir el primer pago|US$100 acumulados|Acordar trabajo estable|Primer mes de US$400|Dos meses seguidos de US$400",
    "Cobrar US$500 en un mes|Cobrar US$650 en un mes|Cobrar US$800 en un mes|Cobrar US$1.000 en un mes|Repetir US$1.000 al mes siguiente",
  ],
  [
    "Estudiar 10 nichos|Identificar 50 empresas|Analizar 10 competidores|Documentar 20 problemas|Elegir tres nichos",
    "Reunir 100 prospectos|Iniciar 30 conversaciones|15 entrevistas|Confirmar un problema con cinco dueños|Tres interesados con precio definido",
    "Definir la propuesta|Crear el prototipo|Probar el flujo completo|Observar a tres usuarios|Fijar el precio",
    "Crear una presentación comercial|Preparar el guion y seguimiento|Hacer 10 reuniones|Enviar cinco propuestas|Cobrar una venta",
    "Implementar la solución|Medir una mejora|Cobrar la primera renovación|Documentar la implementación|Tres clientes recurrentes",
  ],
  [
    "Aprobar todas las materias|Promedio semestral de 14/20|Entregar a tiempo|Simulacro antes de cada parcial|90 % de asistencia",
    "Explicar sin apuntes|Resolver ejercicios nuevos|Registrar errores|Evaluación mensual|Proyecto práctico por semestre",
    "Cuidar mis amistades|Conocer compañeros|Compartir fuera de clases|Crear un grupo de estudio|Proponer encuentros",
    "Cuatro talleres o conferencias|Una competencia|Conocer tres agrupaciones|Proyecto extracurricular|Colaborar en enseñanza",
    "12 recuerdos del año|Descubrir el campus|Proteger tiempo libre|Revisar descanso y energía|Memoria de semestre",
  ],
  [
    "Elegir sector|Preparar cinco preguntas|Simular una entrevista|Estimar el coste del problema|Explicar una oferta de una página",
    "Crear 30 pedidos ficticios|Modelar existencias|Validar datos|Escribir diez consultas SQL|Verificar diez resultados",
    "Recibir pedidos|Validar campos|Evitar duplicados|Avisar de faltantes|Reprocesar sin errores",
    "Definir límites|Acceso de solo lectura|Citar cada importe|Probar 20 preguntas|18 aciertos sin inventar importes",
    "Vista móvil|Desplegar demo|Documentar instalación|Vídeo de tres minutos|Dos pruebas sin ayuda",
  ],
].map((star) => star.map((s) => s.split("|")));
export function item(
  kind: string,
  title = "",
  goal = -1,
  status = "",
  url = "",
): Item {
  return {
    id: uid(),
    kind,
    title,
    day: iso(),
    goal,
    status,
    url,
    value: 0,
    n: 0,
    ref: "",
    branch: -1,
    extra: "",
    body: "",
  };
}
export function seed(): State {
  const all = [0, 1, 2, 3, 4, 5, 6];
  return {
    settings: {
      name: "Norte",
      color: "Ciclo",
      glass: 250,
      water: 2000,
      reduce: false,
      private: false,
      exam: false,
      contrast: false,
      week: 0,
      auto: true,
    },
    revision: 2,
    days: {},
    steps: {},
    tasks: [],
    habits: [
      ["Estirarme", 0, -1, all, "Flexibilidad"],
      ["Leer", 0, -1, all, "Lectura personal"],
      ["Conversación en inglés", 0, 4, all, "Inglés hablado"],
      ["Practicar SQL", 0, 3, [0, 2, 4, 6], "Consultas verificadas", 1],
      ["Orar", 0, -1, all, "Oración diaria"],
      ["Repasar apuntes", 0, 2, [0, 1, 2, 3, 4], "Comprender las clases", 1],
    ].map(([title, min, goal, days, why, branch]) => ({
      id: uid(),
      title,
      min,
      goal,
      start: iso(),
      days,
      why,
      branch: branch ?? -1,
    })) as State["habits"],
    items: [
      ...[
        [
          "Ventas inbound",
          "https://academy.hubspot.com/es/courses/inbound-sales",
        ],
        ["CS50 SQL", "https://cs50.harvard.edu/sql/"],
        ["n8n Foundations", "https://n8n.io/education/"],
        ["AWS Educate", "https://aws.amazon.com/es/education/awseducate/"],
      ].map(([t, url]) => item("training", t, 3, "Pendiente", url)),
      ...[
        ["GitHub Student Developer Pack", "https://education.github.com/pack"],
        ["Google Skills", "https://cloud.google.com/edu/students"],
        [
          "DataCamp",
          "https://support.datacamp.com/en-us/articles/17598830-how-to-get-3-months-of-free-access-to-datacamp-with-github-student-benefits",
        ],
        [
          "Azure for Students",
          "https://azure.microsoft.com/es-es/pricing/offers/ms-azr-0170p",
        ],
        ["MongoDB for Students", "https://www.mongodb.com/students"],
      ].map(([t, url]) => item("benefit", t, 3, "Por verificar", url)),
    ],
  };
}
