# Guía para Agentes — Frontend PWA (`Spotify-Downloader`)

Antes de modificar o crear archivos en este repositorio, lee obligatoriamente [RULES.md](./RULES.md).

---

## 1. Arquitectura del Proyecto

```text
src/
├── assets/
│   └── main.css                # Tailwind v4 + sistema estricto de 2 títulos, 2 botones, 1 descripción
├── components/
│   ├── common/                 # Alertas y estados vacíos reutilizables
│   ├── downloader/             # Pasos 1, 2, 3 y panel de progreso de descarga
│   └── layout/                 # Encabezado y pie de página
├── composables/
│   └── useSpotifyValidation.js # Validación amigable de enlaces de Spotify
├── router/
│   └── index.js                # Rutas: /, /historial, /ayuda
├── services/
│   ├── apiClient.js            # Instancia Axios y manejo de errores en español
│   ├── fileSystemService.js    # File System Access API + respaldo ZIP con JSZip
│   └── spotifyService.js       # Comunicación con el Backend ASP.NET 10
├── stores/
│   ├── useDownloadStore.js     # Estado completo del flujo de descarga e historial
│   └── useThemeStore.js        # Modo claro por defecto y alternancia a modo oscuro suave
├── views/
│   ├── HomeView.vue            # Flujo principal guiado en 3 pasos
│   ├── HistoryView.vue         # Historial local de enlaces descargados
│   └── HelpView.vue            # Guía sencilla de uso para cualquier edad
├── App.vue
└── main.js
```

---

## 2. Backend Asociado

Este frontend se comunica con el backend en C# (ASP.NET Core 10) ubicado en:
`C:\Users\HP\Documents\Proyectos\Backend-Spotify-Downloader`

- Variable de entorno: `VITE_API_BASE_URL` (por defecto `http://localhost:5050` en `.env`).
- Endpoints consumidos:
  - `POST /api/spotify/analyze`
  - `POST /api/downloads/jobs`
  - `GET /api/downloads/jobs/{jobId}`
  - `GET /api/downloads/jobs/{jobId}/tracks/{trackId}/file`
  - `GET /api/downloads/health`

---

## 3. Comandos con `pnpm`

- Instalar dependencias: `pnpm install`
- Servidor de desarrollo: `pnpm dev`
- Compilar para producción (y generar Service Worker PWA): `pnpm build`
- Vista previa de producción: `pnpm preview`

---

## 4. Lista de Verificación antes de Entregar Cambios

1. ¿Usaste JavaScript puro con `<script setup>` (sin TypeScript)?
2. ¿Respetaste los únicos estilos permitidos (`.title-primary`, `.title-secondary`, `.btn-primary`, `.btn-secondary`, `.text-description`)?
3. ¿Confirmaste que **NO** existe `font-mono`, neones ni glows en ningún archivo?
4. ¿Todos los textos visibles están en español claro y amigable?
5. ¿El código es de nivel medio, modular y fácil de mantener por humanos?
6. ¿Ejecutaste `pnpm build` para confirmar que compila sin errores?
