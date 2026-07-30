# GuruGamer — Frontend Technical Blueprint & Development Specification

> **Versión:** 2.0.0 — *Stellar Monochromatic Edition*  
> **Estado:** Listo para Desarrollo / AI Agent Prompt  
> **Ecosistema Visual:** Dark Glassmorphism, Monocromático (Obsidian & Silver)  
> **Core Concept:** Oráculo Gamer / Algoritmo de Recomendación Vectorial

---

## 1. Visión General del Proyecto

**GuruGamer** es una plataforma web interactiva diseñada para recomendar videojuegos según el estado de ánimo, disponibilidad de tiempo y preferencias mecánicas del usuario. 

En esta versión (*v2.0.0*), la interfaz adopta una línea visual **cyber-minimalista y monocromática**. Se descartan por completo las paletas neón y las geometrías 3D complejas en favor de un fondo de estrellas en órbita (*Starfield*) y tarjetas con acabado *Glassmorphism* en escala de grises sobre un fondo negro abisal.

---

## 2. Stack Tecnológico Frontend

* **Framework Core:** React 19 + Vite + TypeScript.
* **Framework CSS:** Tailwind CSS (Modo oscuro forzado).
* **Motor 3D / Background:** Three.js (starfield monocromático).
* **Motor de Animaciones & Transiciones:** GSAP.
* **Set de Iconos:** Lucide (`lucide-react`).
* **Tests:** Vitest.
* **Tipografías:**
  * **Interconexión / UI:** `Plus Jakarta Sans` (300, 400, 600, 800)
  * **Métricas / Código / Consola:** `JetBrains Mono` (300, 400, 700)

---

## 3. Paleta de Colores & Guía de Estilos UI

La paleta se basa exclusivamente en tonos oscuros profundos, blancos puros y grises plata de alto contraste.

### 3.1 Configuración de Tokens (Tailwind)

```javascript
// tailwind.config.js
module.exports = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        mono: {
          bg: '#0A0C10',             // Fondo Obsidian Noche
          card: 'rgba(22, 27, 34, 0.65)', // Superficie Glassmorphism
          border: 'rgba(255, 255, 255, 0.12)', // Borde sutil
          hoverBorder: 'rgba(255, 255, 255, 0.4)', // Estado Hover
          text: '#F0F6FC',           // Texto primario (Blanco puro)
          subtext: '#8B949E'         // Texto secundario (Gris plata)
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      }
    }
  }
}
```

---

## 4. Motor de Recomendación (estado actual)

El quiz tiene **5 pasos**: plataforma, ritmo, tiempo, mood y experiencia.

### 4.1 Fuente principal: IGDB vía CMS

Las respuestas del quiz se traducen a una consulta **APICALYPSE** (`src/engine/taxonomy.ts`)
que se envía al proxy del CMS hermano (`guru-gamer-cms`):

```
POST /api/igdb/query   { "endpoint": "games", "query": "<APICALYPSE>" }   →   { "data": IgdbGame[] }
```

- Mapeo de plataformas a IDs IGDB (PC 6, PS5 167, PS4 48, Xbox Series 169, Xbox One 49,
  Switch 130, iOS 39, Android 34).
- Mapeo de ritmo/mood a géneros y temas IGDB, con heurísticas de tiempo y dificultad.
- Filtro de calidad en la query: `rating > 60`, `cover != null`, `sort total_rating desc`.
- En desarrollo, Vite proxifica `/api` → `http://localhost:3000` (sin CORS).
  En producción: variable `VITE_API_BASE_URL`.

### 4.2 Scoring vectorial (compartido IGDB y local)

Afinidad (matchScore, 0-100):

| Factor | Puntos |
|---|---|
| Género (20 por la 1ª coincidencia, 15 por la 2ª) | 35 |
| Tiempo (exacto 20 / adyacente 8) | 20 |
| Mood | 15 |
| Dificultad (exacta 15 / "any" 8) | 15 |
| Plataforma (en local puntúa; en IGDB filtra la query) | 15 |

Selección final:

- **Top 3 → joyas ocultas:** orden por `matchScore + (10 − popularidad)`.
  Popularidad normalizada 0-10: IGDB → `min(10, log10(rating_count+1) × 2)`;
  local → campo `popularity` curado (1-10) en `games.ts`.
- **Comodín → mainstream:** el juego MÁS popular entre el resto con afinidad ≥ 40
  (badge `⚡ ELECCIÓN POPULAR`).
- El `matchPercent` visible es la afinidad pura; el bonus de joya oculta solo reordena.

### 4.3 Fallback local

`src/data/games.ts` (~36 juegos curados) se usa **solo** si el backend falla,
supera el timeout de 8 s o devuelve 0 resultados. En ese caso el header muestra
`SYSTEM: MODO LOCAL`. Aquí la plataforma elegida **puntúa (+15)** en lugar de
filtrar, así que siempre hay recomendaciones aunque la plataforma no tenga
juegos en la BD (p. ej. Móvil).