/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL base del CMS proxy de IGDB. Vacío = rutas relativas (proxy Vite). */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
