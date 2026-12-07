// ============================================================================
// GURUGAMER — ARCHIVO DE COPY (TEXTOS DE LA APLICACIÓN)
// ============================================================================
// Puedes modificar cualquier texto dentro de este archivo.
// Al guardar, los cambios se reflejarán automáticamente en la aplicación.

export const COPY = {
  // --------------------------------------------------------------------------
  // 1. NAVEGACIÓN Y HEADER
  // --------------------------------------------------------------------------
  header: {
    brandNameMain: 'GURU',
    brandNameSub: 'GAMER',
    systemStatus: 'SYSTEM: ONLINE',
    systemStatusLocal: 'SYSTEM: MODO LOCAL',
    engineVersion: 'VECTOR RECOMMENDATION ENGINE v2.0',
  },

  // --------------------------------------------------------------------------
  // 2. HERO / PANTALLA INICIAL
  // --------------------------------------------------------------------------
  hero: {
    badge: 'Recomendador Inteligente de Videojuegos',
    titleLine1: 'Encuentra Tu Próximo',
    titleLine2: 'Juego Ideal',
    subtitle:
      'Un análisis de tu estado de ánimo, tiempo disponible y preferencias mecánicas para sugerirte la aventura perfecta.',
    startButton: 'INICIAR CONSULTA',
    stats: [
      { value: '1000+', label: 'Juegos' },
      { value: '5', label: 'Pasos' },
      { value: 'v2.0', label: 'Vector Engine' },
    ],
  },

  // --------------------------------------------------------------------------
  // 3. BARRA DE PROGRESO Y CONTROLES DEL QUIZ
  // --------------------------------------------------------------------------
  quizControls: {
    backButton: 'ATRÁS',
    nextButton: 'SIGUIENTE',
    finishButton: 'ANALIZAR',
    shortcutHint: '[1-{count}] seleccionar · [ENTER] continuar · [0] atrás',
  },

  // --------------------------------------------------------------------------
  // 4. PASOS DEL QUIZ (PASO 01 A PASO 04)
  // --------------------------------------------------------------------------
  quizSteps: {
    // --- PASO 1 ---
    platform: {
      stepNumber: 1,
      label: 'PASO 01: PLATAFORMA',
      question: '¿En qué plataforma juegas?',
      options: {
        pc: {
          title: 'PC',
          description: 'Explora la mayor biblioteca de videojuegos para PC',
        },
        playstation: {
          title: 'PlayStation',
          description: 'Disfruta de los grandes exclusivos de Sony',
        },
        xbox: {
          title: 'Xbox',
          description: 'Descubre los mejores títulos de Microsoft',
        },
        nintendo: {
          title: 'Nintendo',
          description: 'Juega en Nintendo Switch',
        },
        mobile: {
          title: 'Móvil',
          description: 'Juegos para iOS y Android',
        }
      },
    },
    // --- PASO 2 ---
    rhythm: {
      stepNumber: 2,
      label: 'PASO 02: RITMO Y DINÁMICA',
      question: '¿Qué tipo de experiencia buscas hoy?',
      options: {
        narrative: {
          title: 'Inmersión & Historia',
          description: 'Narrativas profundas, ritmos pausados y exploración de mundos.',
        },
        action: {
          title: 'Acción & Adrenalina',
          description: 'Combate exigente, reflejos y respuesta en tiempo real.',
        },
        openworld: {
          title: 'Mundo Abierto',
          description: 'Libertad total, exploración libre y supervivencia.',
        },
        strategy: {
          title: 'Estrategia & Control',
          description: 'Gestión de recursos, táctica y resolución de acertijos.',
        },
      },
    },

    // --- PASO 3 ---
    time: {
      stepNumber: 3,
      label: 'PASO 03: VENTANA DE TIEMPO',
      question: '¿Cuánto tiempo tienes disponible hoy?',
      options: {
        quick: {
          title: 'Sesión Rápida',
          description: 'Menos de 1 hora. Partidas cortas, run-based o niveles concisos.',
        },
        afternoon: {
          title: 'Tarde Libre',
          description: 'Entre 1 y 3 horas. Aventuras medianas, misiones principales.',
        },
        marathon: {
          title: 'Maratón de Gaming',
          description: 'Más de 3 horas. RPGs épicos, mundos abiertos y quests largas.',
        },
        unlimited: {
          title: 'Sin Límite',
          description: 'Inmersión total, el día es tuyo. MMO, survival y mundos infinitos.',
        },
      },
    },

    // --- PASO 4 ---
    mood: {
      stepNumber: 4,
      label: 'PASO 04: ESTADO EMOCIONAL',
      question: '¿Cómo te sientes en este momento?',
      options: {
        energetic: {
          title: 'Energético & Enfocado',
          description: 'Listo para el reto. Shooters, combate exigente y acción pura.',
        },
        relaxed: {
          title: 'Relajado & Creativo',
          description: 'Sin presión. Construcción, simulación, farming e indie acogedor.',
        },
        curious: {
          title: 'Curioso & Analítico',
          description: 'La mente activa. Puzzles, estrategia, narrativa y misterio.',
        },
        escapist: {
          title: 'Necesito Escapar',
          description: 'Mundos tranquilos y seguros. Farming, plataformas alegres y confort.',
        },
      },
    },

    // --- PASO 5 ---
    experience: {
      stepNumber: 5,
      label: 'PASO 05: PERFIL DEL JUGADOR',
      question: '¿Cuál es tu nivel de experiencia?',
      options: {
        casual: {
          title: 'Explorador (Casual)',
          description: 'Juegos accesibles, tutoriales claros y sin frustraciones.',
        },
        intermediate: {
          title: 'Veterano (Intermedio)',
          description: 'Mecánicas profundas, reto moderado y curva de aprendizaje justa.',
        },
        hardcore: {
          title: 'Élite (Hardcore)',
          description: 'Dificultad extrema, sin guía, sin clemencia. El verdadero reto.',
        },
        any: {
          title: 'Sorpréndeme',
          description: 'El algoritmo decide. Abierto a cualquier nivel de dificultad.',
        },
      },
    },
  },

  // --------------------------------------------------------------------------
  // 5. PANTALLA DEL ORÁCULO / CUALQUIER PANTALLA DE CARGA
  // --------------------------------------------------------------------------
  oracle: {
    tagline: '// ORÁCULO VECTORIAL',
    heading: 'Analizando tu perfil gamer...',
    progressLabel: 'PROCESANDO',
    logLines: [
      '> INICIALIZANDO MOTOR VECTORIAL...',
      '> CARGANDO MATRIX DE GÉNEROS...',
      '> CALIBRANDO PARÁMETROS DE MOOD...',
      '> PROCESANDO DISPONIBILIDAD TEMPORAL...',
      '> APLICANDO FILTROS DE DIFICULTAD...',
      '> CALCULANDO DISTANCIAS COSENO...',
      '> ORDENANDO CANDIDATOS...',
      '> GENERANDO RECOMENDACIONES...',
      '> COMPILANDO RESULTADOS...',
      '> ACCESO CONCEDIDO. CARGANDO...',
    ],
  },

  // --------------------------------------------------------------------------
  // 6. PANTALLA DE RESULTADOS Y TARJETAS
  // --------------------------------------------------------------------------
  results: {
    badge: 'ANÁLISIS COMPLETADO',
    headingMain: 'Tus Juegos ',
    headingHighlight: 'Ideales',
    subtitlePrefix: 'Basado en tu perfil gamer — ',
    subtitleSuffix: ' recomendaciones generadas',
    topMatchBadge: '★ TOP MATCH',
    wildcardBadge: '⚡ ELECCIÓN POPULAR',
    openCtaHint: 'Ver detalles',
    openCtaAria: 'Ver detalles de {title}',
    emptyMessage: 'No se encontraron recomendaciones para tu perfil. Prueba con otra consulta.',
    emptyHint: 'Prueba otra ronda o reinicia el cuestionario',
    restartButton: 'Nueva Consulta',
    rerollButton: 'Otra Ronda',
    rerollLoading: 'Buscando…',
    rerollAria: 'Buscar otros juegos para el mismo perfil',
    shareButton: 'Compartir',
    shareCopied: 'Enlace copiado',
    shareFailed: 'No se pudo copiar',
    shareText: 'Mira lo que me ha recomendado GuruGamer',
    clearHidden: 'Volver a mostrar juegos ocultos ({count})',
    restartAria: 'Volver a la pantalla inicial',
    detail: {
      closeAria: 'Cerrar detalle del juego',
      backdropAria: 'Cerrar',
      matchLabel: 'Afinidad',
      platformsLabel: 'Disponible en',
      tagsLabel: 'Géneros y temáticas',
      developerLabel: 'Desarrollador',
      yearLabel: 'Año',
      ctaStore: 'Ver en {store}',
      ctaIgdb: 'Ficha en IGDB',
      whyLabel: 'Por qué encaja contigo',
      factors: {
        genre: 'Ritmo y género',
        time: 'Tiempo disponible',
        mood: 'Estado de ánimo',
        difficulty: 'Dificultad',
        platform: 'Plataforma',
      },
      hidePlayed: 'Ya lo jugué',
      hideDisliked: 'No me interesa',
      previousAria: 'Juego anterior',
      nextAria: 'Siguiente juego',
      navigationHint: 'Pulsa',
      navigateShort: 'para navegar,',
      closeShort: 'para cerrar',
    },
  },

  // --------------------------------------------------------------------------
  // 7. METADATOS Y SEO
  // --------------------------------------------------------------------------
  seo: {
    title: 'GuruGamer — Encuentra Tu Juego Ideal | Recomendador Inteligente',
    description:
      'GuruGamer analiza tu estado de ánimo, tiempo disponible y preferencias de juego para recomendarte el videojuego perfecto. Powered by Vector Recommendation Engine v2.0.',
    keywords:
      'recomendador videojuegos, qué juego jugar, recomendaciones gaming, juego ideal, GuruGamer',
  },

  // --------------------------------------------------------------------------
  // 8. ACCESIBILIDAD
  // --------------------------------------------------------------------------
  a11y: {
    skipLink: 'Saltar al contenido principal',
    oracleLiveRegion: 'Analizando tu perfil gamer',
    resultsLiveRegion: '{count} recomendaciones generadas',
    oracleCompleted: 'Análisis completado. Mostrando recomendaciones.',
    systemStatus: {
      online: 'Recomendador conectado al backend',
      local: 'Recomendador en modo local sin conexión al backend',
    },
  },
};
