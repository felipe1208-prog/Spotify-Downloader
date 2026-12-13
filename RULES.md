# Reglas del Proyecto — Frontend PWA (Spotify Downloader)

Este documento define las reglas obligatorias de arquitectura, diseño visual, experiencia de usuario (UX) y nivel de código para este repositorio. Todo agente o desarrollador humano debe respetarlas.

---

## 1. Stack Tecnológico Obligatorio

- **Framework UI**: Vue.js 3 con **Composition API** (`<script setup>`).
- **Lenguaje**: **JavaScript** puro (NO TypeScript, NO `.ts`).
- **Estado global**: Pinia (`src/stores/`).
- **Enrutamiento**: Vue Router (`src/router/`).
- **Cliente HTTP**: Axios (`src/services/apiClient.js`).
- **Build & PWA**: Vite + `vite-plugin-pwa`.
- **Estilos**: Tailwind CSS v4 (`@tailwindcss/vite`).
- **Gestor de paquetes**: `pnpm`.
- **Respaldo de descarga**: `jszip` para empaquetar en `.zip` cuando el navegador no soporte File System Access API.

---

## 2. Reglas de Interfaz Visual (UI) — Prohibiciones y Armonía

### Prohibiciones estrictas
1. **PROHIBIDO `font-mono`**: No usar clases `font-mono` ni fuentes monoespaciadas en ningún elemento (ni enlaces, ni códigos, ni duraciones, ni estados).
2. **PROHIBIDO colores neón**: Nada de verdes fosforescentes, cian eléctrico, fucsia neón ni acentos saturados agresivos.
3. **PROHIBIDO glows**: Nada de brillos artificiales (`shadow-[0_0_...]`, `drop-shadow` luminoso, halos alrededor de botones o tarjetas).
4. **PROHIBIDO mezclar muchos estilos diferentes**: Toda la interfaz debe compartir un sistema visual sobrio, cálido y uniforme.

### Sistema estricto de componentes tipográficos y de acción
Se utilizan únicamente las clases definidas en `src/assets/main.css`:

- **2 estilos de títulos únicamente**:
  1. `.title-primary`: Título principal de cada vista.
  2. `.title-secondary`: Título de sección o tarjeta.
- **2 estilos de botones únicamente**:
  1. `.btn-primary`: Acción principal (fondo sólido verde bosque calmado `#1D7A4E`, texto blanco, sin glow).
  2. `.btn-secondary`: Acción secundaria (fondo neutro suave con borde sutil).
- **1 estilo de descripción únicamente**:
  1. `.text-description`: Texto descriptivo legible, contraste cómodo y tamaño amigable.

### Temas
- **Tema claro por defecto**: Fondo papel cálido (`#F8F7F4`), tarjetas blancas (`#FFFFFF`), bordes sutiles (`#E5E7EB`).
- **Tema oscuro suave opcional**: Fondo pizarra profundo (`#121619`), tarjetas (`#1B2126`), sin contrastes duros ni brillos.
- Idioma de toda la interfaz: **Español**.

---

## 3. Reglas de Experiencia de Usuario (UX)

La aplicación será usada por personas de **todas las edades**:
- Flujo guiado en **3 pasos claros y visibles**:
  1. Pegar el enlace de Spotify.
  2. Ver la portada y elegir las canciones.
  3. Elegir el nombre de la carpeta, la ubicación en el equipo y descargar.
- Botones y áreas táctiles amplios (mínimo `44px` de alto).
- Mensajes de error y confirmación escritos en lenguaje cotidiano, humano y en español (sin códigos HTTP crudos ni jerga técnica).
- Soporte dual de guardado:
  - **Navegadores de escritorio compatibles (Chrome / Edge)**: `window.showDirectoryPicker()` para elegir la dirección real y crear la subcarpeta con el nombre indicado.
  - **Móviles / Safari / Firefox**: Respaldo automático transparente descargando un archivo `.zip` con el nombre de carpeta elegido.

---

## 4. Nivel de Código y Escalabilidad

- **Nivel de código MEDIO**: Prohibido usar patrones crípticos, metaprogramación compleja, abstracciones rebuscadas o código demasiado avanzado. Un desarrollador humano debe poder leer y modificar cualquier archivo rápidamente.
- Separación clara de responsabilidades:
  - `src/views/`: Páginas principales asociadas a rutas.
  - `src/components/`: Componentes visuales divididos por dominio (`layout/`, `common/`, `downloader/`).
  - `src/stores/`: Estado reactivo y flujo de negocio en Pinia.
  - `src/services/`: Llamadas HTTP (`spotifyService.js`, `apiClient.js`) y manejo de archivos (`fileSystemService.js`).
  - `src/composables/`: Validaciones o utilidades reutilizables de Vue.
- Funciones cortas, nombres descriptivos y comentarios breves solo cuando expliquen el porqué de una decisión.
