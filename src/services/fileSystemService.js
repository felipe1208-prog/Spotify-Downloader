import { toRaw } from 'vue'
import JSZip from 'jszip'

const RESERVED_WINDOWS_NAMES = new Set([
  'CON',
  'PRN',
  'AUX',
  'NUL',
  'COM1',
  'COM2',
  'COM3',
  'COM4',
  'COM5',
  'COM6',
  'COM7',
  'COM8',
  'COM9',
  'LPT1',
  'LPT2',
  'LPT3',
  'LPT4',
  'LPT5',
  'LPT6',
  'LPT7',
  'LPT8',
  'LPT9'
])

/**
 * Indica si el navegador permite elegir una carpeta real del equipo.
 */
export function supportsDirectoryPicker() {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window
}

/**
 * Limpia caracteres no permitidos en nombres de carpetas o archivos.
 */
export function sanitizeName(name, fallback = 'Mi Musica') {
  let cleaned = (name || '')
    .replace(/[\\/:*?"<>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\.+$/, '')
    .trim()

  if (!cleaned) {
    return fallback
  }

  if (RESERVED_WINDOWS_NAMES.has(cleaned.toUpperCase())) {
    cleaned = `${cleaned} Musica`
  }

  return cleaned
}

/**
 * Quita la última extensión de un nombre de archivo para comparar canciones ya guardadas.
 */
export function stripFileExtension(fileName) {
  const clean = (fileName || '').trim()
  const lastDot = clean.lastIndexOf('.')
  if (lastDot <= 0) {
    return clean
  }
  return clean.slice(0, lastDot).trim()
}

/**
 * Genera el nombre base esperado de un archivo de canción (sin extensión).
 */
export function buildExpectedTrackBaseName(track) {
  return sanitizeName(`${track?.artist || ''} - ${track?.title || ''}`, track?.id || 'cancion')
}

/**
 * Lista los nombres base (en minúsculas y sin extensión) de archivos ya existentes en la carpeta.
 */
export async function listExistingFileBaseNames(dirHandle) {
  const rawDir = toRaw(dirHandle)
  const existing = new Set()

  if (!rawDir || typeof rawDir.entries !== 'function') {
    return existing
  }

  for await (const [name, entry] of rawDir.entries()) {
    if (!entry || entry.kind !== 'file') continue

    const lowerName = (name || '').toLowerCase()
    if (lowerName.endsWith('.crswap') || lowerName.endsWith('.part')) {
      continue
    }

    const baseName = stripFileExtension(name).toLowerCase()
    if (baseName) {
      existing.add(baseName)
    }
  }

  return existing
}

/**
 * Verifica y solicita permisos de escritura sobre un handle nativo de carpeta.
 */
export async function verifyDirectoryPermission(dirHandle) {
  const rawHandle = toRaw(dirHandle)
  if (!rawHandle) return false

  if (typeof rawHandle.queryPermission === 'function') {
    const current = await rawHandle.queryPermission({ mode: 'readwrite' })
    if (current === 'granted') {
      return true
    }
  }

  if (typeof rawHandle.requestPermission === 'function') {
    const requested = await rawHandle.requestPermission({ mode: 'readwrite' })
    return requested === 'granted'
  }

  return true
}

/**
 * Abre el selector nativo de carpetas. Devuelve null si el usuario cancela.
 */
export async function pickDestinationDirectory() {
  if (!supportsDirectoryPicker()) {
    throw new Error('Tu navegador no permite elegir carpetas directamente.')
  }

  try {
    const handle = await window.showDirectoryPicker({
      id: 'descargador-pendrives',
      mode: 'readwrite'
    })

    const hasPermission = await verifyDirectoryPermission(handle)
    if (!hasPermission) {
      throw new Error('No obtuvimos permiso para guardar archivos en la carpeta elegida.')
    }

    return handle
  } catch (error) {
    if (error && error.name === 'AbortError') {
      return null
    }
    if (error && error.name === 'SecurityError') {
      throw new Error(
        'Por seguridad del navegador, no se puede guardar directamente en esa carpeta del sistema. Elige una subcarpeta (por ejemplo, dentro de Música, Documentos o tu pendrive).'
      )
    }
    if (error && error.message && error.message.includes('permiso')) {
      throw error
    }
    throw new Error('No obtuvimos permiso para escribir en la carpeta elegida.')
  }
}

/**
 * Crea o abre la subcarpeta con el nombre elegido dentro de la dirección seleccionada.
 */
export async function ensureSubdirectory(rootHandle, folderName) {
  const rawRoot = toRaw(rootHandle)
  if (!rawRoot) {
    throw new Error('Primero elige una ubicación válida en tu equipo.')
  }

  const hasPermission = await verifyDirectoryPermission(rawRoot)
  if (!hasPermission) {
    throw new Error('Necesitamos permiso de escritura en la ubicación elegida para crear la carpeta.')
  }

  const safeFolder = sanitizeName(folderName, 'Descargas Spotify')
  return await rawRoot.getDirectoryHandle(safeFolder, { create: true })
}

/**
 * Guarda un archivo binario dentro de una carpeta del sistema de archivos local.
 */
export async function saveBlobToDirectory(dirHandle, fileName, blob) {
  const rawDir = toRaw(dirHandle)
  const safeFile = sanitizeName(fileName, 'cancion.m4a')
  const fileHandle = await rawDir.getFileHandle(safeFile, { create: true })
  const writable = await fileHandle.createWritable()
  await writable.write(blob)
  await writable.close()
}

/**
 * Empaqueta los archivos en un .zip para navegadores móviles o Safari.
 */
export async function downloadAsZip(folderName, files, batchNumber = null) {
  const safeFolder = sanitizeName(folderName, 'Descargas Spotify')
  const zip = new JSZip()
  const folder = zip.folder(safeFolder)

  for (const item of files) {
    folder.file(sanitizeName(item.fileName, 'cancion.m4a'), item.blob)
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' })
  const zipName = batchNumber ? `${safeFolder} - Parte ${batchNumber}.zip` : `${safeFolder}.zip`
  triggerBrowserDownload(zipBlob, zipName)
}

function triggerBrowserDownload(blob, fileName) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
