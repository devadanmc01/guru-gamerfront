# GuruGamer 🎮

**Encuentra tu próximo juego ideal.** Plataforma web interactiva que recomienda videojuegos según tu estado de ánimo, tiempo disponible, plataforma y preferencias mecánicas, con una estética *cyber-minimalista monocromática* (dark glassmorphism + starfield en canvas).

## Arquitectura

```
Quiz (5 pasos)
   │
   ▼
GET /api/recommendations?platform&rhythm ──► guru-gamer-cms → IGDB (caché 24 h)
   │                                              │
   │                              Hasta 500 candidatos (fichas mínimas)
   │                              Scoring vectorial en el cliente (ver tabla abajo)
   │                              Top 3 = joyas ocultas · Comodín = mainstream
   │                                              │
   │                              GET /api/recommendations/details?ids
   │                              (sinopsis en español, desarrollador y tiendas)
   ▼                                              ▼
Fallback local (src/data/games.ts) ◄── solo si error / timeout (8s) / 0 resultados
```

- **Fuente principal:** [IGDB](https://www.igdb.com) a través del CMS hermano [`guru-gamer-cms`](../guru-gamer-cms) (Payload CMS + Next.js). El CMS solo acepta las opciones del quiz y hasta 4 IDs de juego; nunca consultas libres.
- **Fallback:** base de datos local de 40 juegos curados (`src/data/games.ts`), solo cuando el backend no está disponible.

### Motor de recomendación

**Afinidad (matchScore, 0-100):**

| Factor | Puntos |
|---|---|
| Género (20 por la 1ª coincidencia, 15 por la 2ª) | 35 |
| Tiempo (exacto 20 / bracket adyacente 8) | 20 |
| Mood | 15 |
| Dificultad (exacta 15 / "any" 8) | 15 |
| Plataforma elegida (además filtra los candidatos, en IGDB y en local) | 15 |

**Selección final:**

- **Top 3 → joyas ocultas:** se ordena por `matchScore + (10 − popularidad)`, así que a igualdad de afinidad ganan los juegos menos conocidos. La popularidad se normaliza 0-10: en IGDB desde `rating_count` (escala logarítmica), en local de un campo curado por juego.
- **Comodín → mainstream:** el juego *más conocido* entre el resto de candidatos con afinidad ≥ 40 (badge `⚡ ELECCIÓN POPULAR`).
- El `matchPercent` mostrado en la tarjeta es siempre la afinidad pura (el bonus de joya oculta solo reordena, no maquilla el %).

## Stack

React 19 · Vite 8 · TypeScript · Tailwind CSS 3 · GSAP (animaciones) · Lucide (iconos) · Vitest (tests) · Oxlint

## Puesta en marcha

```bash
# 1. Backend (terminal 1): arranca el CMS y MongoDB
cd ../guru-gamer-cms
pnpm dev          # http://localhost:3000 (requiere IGDB_CLIENT_ID/SECRET en su .env)

# 2. Frontend (terminal 2)
npm install
npm run dev       # http://localhost:5173
```

El dev server de Vite proxifica `/api/*` → `http://localhost:3000` (ver `vite.config.ts`), por lo que no hay problemas de CORS en desarrollo. Si el CMS no está levantado, la app funciona igualmente en **modo local** (el header lo indica: `SYSTEM: MODO LOCAL`).

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Dev server con HMR |
| `npm run build` | Type-check + build de producción |
| `npm run preview` | Sirve el build de producción |
| `npm run lint` | Oxlint |
| `npm run test` | Tests unitarios (Vitest) |

## Variables de entorno

Copia `.env.example` → `.env`:

| Variable | Descripción |
|---|---|
| `VITE_API_BASE_URL` | URL base del CMS. Vacío (por defecto) = rutas relativas `/api/*` usando el proxy de Vite. En producción, el origen del CMS (p. ej. `https://cms.tudominio.com`). |

## Estructura

```
src/
├── components/        # UI: Hero, Quiz, Oráculo, Resultados, Starfield, Header...
├── data/
│   ├── games.ts       # BD local de fallback + tipos del dominio
│   └── copy.ts        # Todos los textos de la aplicación
├── engine/
│   ├── igdb.ts        # Cliente HTTP del CMS (candidatos y detalles)
│   ├── taxonomy.ts    # Mapeos IGDB → géneros, moods, tiempo y dificultad
│   ├── stores.ts      # Enlace a la tienda de la plataforma elegida
│   └── recommender.ts # Motor de scoring + selección top 3 + comodín
├── hooks/             # Prefetch, juegos ocultos (localStorage), animaciones
└── lib/               # Enlaces compartidos, motion, logger
```

## Tests

```bash
npm run test
```

Cubre: mapeos de taxonomía, motor de scoring, selección top 3 + comodín, exclusiones, enlaces compartidos, tiendas, teclado del quiz y el flujo IGDB → fallback local (fetch mockeado).
