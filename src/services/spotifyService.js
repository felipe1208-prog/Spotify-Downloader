import apiClient from './apiClient'

/**
 * Envía el enlace de Spotify al backend para obtener portada, título y canciones.
 */
export async function analyzeSpotifyLink(url) {
  const { data } = await apiClient.post('/api/spotify/analyze', { url })
  return data
}

/**
 * Crea un trabajo de descarga en segundo plano para las canciones elegidas.
 */
export async function startDownloadJob(folderName, tracks) {
  const { data } = await apiClient.post('/api/downloads/jobs', {
    folderName,
    tracks
  })
  return data
}

/**
 * Consulta el estado actual de un trabajo de descarga.
 */
export async function getDownloadJobStatus(jobId) {
  const { data } = await apiClient.get(`/api/downloads/jobs/${jobId}`)
  return data
}

/**
 * Descarga el archivo de audio binario de una canción ya procesada.
 */
export async function downloadTrackBlob(
  jobId,
  trackId,
  fallbackTitle,
  onProgress = null
) {
  const response = await apiClient.get(
    `/api/downloads/jobs/${jobId}/tracks/${trackId}/file`,
    {
      responseType: 'blob',
      onDownloadProgress: (progressEvent) => {
        if (typeof onProgress === 'function' && progressEvent.total > 0) {
          onProgress(Math.min(1, progressEvent.loaded / progressEvent.total))
        }
      }
    }
  )

  const fileName = extractFileName(
    response.headers['content-disposition'],
    fallbackTitle
  )

  return {
    blob: response.data,
    fileName
  }
}

/**
 * Elimina del servidor el archivo temporal de una canción ya guardada.
 */
export async function deleteTempTrackFile(jobId, trackId) {
  await apiClient.delete(`/api/downloads/jobs/${jobId}/tracks/${trackId}/file`)
}

/**
 * Cancela un trabajo de descarga en curso.
 */
export async function cancelDownloadJob(jobId) {
  const { data } = await apiClient.post(`/api/downloads/jobs/${jobId}/cancel`)
  return data
}

/**
 * Verifica si el backend y yt-dlp están disponibles.
 */
export async function checkBackendHealth() {
  const { data } = await apiClient.get('/api/downloads/health')
  return data
}

function extractFileName(contentDisposition, fallbackTitle) {
  if (contentDisposition) {
    const utfMatch = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i)
    if (utfMatch && utfMatch[1]) {
      return decodeURIComponent(utfMatch[1])
    }

    const basicMatch = contentDisposition.match(/filename="?([^";]+)"?/i)
    if (basicMatch && basicMatch[1]) {
      return basicMatch[1]
    }
  }

  return `${fallbackTitle || 'cancion'}.m4a`
}
