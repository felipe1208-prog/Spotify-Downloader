# Descargador Pendrives — Frontend PWA (`Spotify-Downloader`)

[![Frontend CI](https://github.com/felipe1208-prog/Spotify-Downloader/actions/workflows/ci.yml/badge.svg)](https://github.com/felipe1208-prog/Spotify-Downloader/actions/workflows/ci.yml)
[![Licencia: MIT](https://img.shields.io/badge/Licencia-MIT-green.svg)](./LICENSE)

Aplicación Web Progresiva (PWA) intuitiva y accesible para personas de todas las edades, diseñada para descargar canciones, álbumes y playlists de Spotify guardándolos directamente dentro de una carpeta personalizada o memoria USB (pendrive).

---

## Características principales

- **Flujo guiado en 3 pasos**:
  1. Pegar el enlace de Spotify (canción, álbum, playlist o enlace corto `spotify.link`).
  2. Ver portada, buscar por título/artista (sin sensibilidad a tildes) y seleccionar o desmarcar canciones.
  3. Escribir el nombre de la carpeta, elegir la ubicación en el equipo o pendrive y descargar.
- **Guardado inteligente según el dispositivo**:
  - **Escritorio (Chrome / Edge)**: usa *File System Access API* para crear automáticamente la subcarpeta con el nombre elegido dentro de la ubicación seleccionada.
  - **Móviles / Safari / Firefox**: empaqueta automáticamente las canciones en archivos `.zip` (en lotes de 50 para proteger la memoria en playlists grandes).
- **Gestión de playlists grandes (200–500+ canciones)**: paginación progresiva en pantalla, cancelación en curso y reintento exclusivo de canciones fallidas.
- **Tema claro y oscuro suave**: interfaz sobria en español, accesible y sin brillos ni fuentes monoespaciadas.
- **Historial local**: guarda los últimos enlaces procesados en `localStorage`.

---

## Stack tecnológico

- **Framework**: Vue 3 (`<script setup>`, Composition API) en JavaScript puro
- **Estado**: Pinia
- **Rutas**: Vue Router
- **HTTP**: Axios
- **Estilos**: Tailwind CSS v4
- **Build & PWA**: Vite + `vite-plugin-pwa`
- **Respaldo ZIP**: JSZip
- **Pruebas unitarias**: Vitest
- **Gestor de paquetes**: pnpm

---

## Estructura del proyecto

```text
src/
├── assets/main.css              # Tailwind v4 y sistema de diseño
├── components/
│   ├── common/                  # Alertas y estados vacíos
│   ├── downloader/              # Componentes del flujo de 3 pasos
│   └── layout/                  # Encabezado y pie de página
├── composables/                 # Validación de enlaces y formato de duración
├── router/                      # Rutas (/, /historial, /ayuda)
├── services/                    # Axios, API del backend y File System Access / ZIP
├── stores/                      # Stores Pinia (descargas y tema)
└── views/                       # Vistas principales
tests/                           # Pruebas unitarias con Vitest
```

---

## Requisitos previos

- Node.js 22 o superior
- `pnpm`
- Tener en ejecución el backend asociado: [Backend-Spotify-Downloader](https://github.com/felipe1208-prog/Backend-Spotify-Downloader)

---

## Instalación y uso

```bash
# 1. Clonar el repositorio
git clone https://github.com/felipe1208-prog/Spotify-Downloader.git
cd Spotify-Downloader

# 2. Instalar dependencias
pnpm install

# 3. Configurar variable de entorno
cp .env.example .env
# Ajusta VITE_API_BASE_URL si tu backend corre en otro puerto (por defecto http://localhost:5050)

# 4. Iniciar en desarrollo
pnpm dev
```

### Otros comandos

```bash
# Ejecutar pruebas unitarias
pnpm test

# Compilar versión de producción (incluye Service Worker PWA)
pnpm build

# Vista previa de producción
pnpm preview
```

---

## Integración Continua (CI)

Cada `push` o `pull_request` hacia `main` ejecuta automáticamente el flujo de GitHub Actions ([`.github/workflows/ci.yml`](./.github/workflows/ci.yml)), verificando:
1. Instalación limpia con `pnpm install --frozen-lockfile`
2. Pruebas unitarias con `pnpm test`
3. Compilación de producción con `pnpm build`

---

## Derechos de autor y licencia

Copyright © 2026 **Sócrates Felipe Ortiz Rodriguez**.  
Distribuido bajo la licencia [MIT](./LICENSE).
