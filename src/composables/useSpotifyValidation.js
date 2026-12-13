/**
 * Valida enlaces de canciones, álbumes y playlists de Spotify en lenguaje sencillo.
 */
export function useSpotifyValidation() {
  function extractSpotifyUrl(rawText) {
    const text = (rawText || '').trim()
    if (!text) return ''

    const match = text.match(/https?:\/\/[^\s]+/i)
    return match ? match[0] : text
  }

  function validateSpotifyUrl(rawUrl) {
    const value = extractSpotifyUrl(rawUrl)

    if (!value) {
      return {
        valid: false,
        message: 'Por favor, pega primero un enlace de Spotify.'
      }
    }

    try {
      const parsed = new URL(value)
      const isShortLink =
        parsed.hostname === 'spotify.link' || parsed.hostname === 'spoti.fi'
      if (isShortLink) {
        return { valid: true, message: '' }
      }

      const hostOk =
        parsed.hostname === 'open.spotify.com' ||
        parsed.hostname === 'play.spotify.com'

      if (!hostOk) {
        return {
          valid: false,
          message: 'El enlace debe pertenecer a Spotify (por ejemplo, open.spotify.com).'
        }
      }

      const cleanPath = parsed.pathname
        .replace(/^\/intl-[a-z-]+/i, '')
        .replace(/^\/user\/[^/]+/i, '')
      const isSupported =
        /^\/(track|playlist|album)\/[a-zA-Z0-9]+/.test(cleanPath)

      if (!isSupported) {
        return {
          valid: false,
          message: 'Por ahora admitimos enlaces de canciones, álbumes o playlists de Spotify.'
        }
      }

      return { valid: true, message: '' }
    } catch {
      return {
        valid: false,
        message: 'El texto ingresado no parece ser un enlace válido.'
      }
    }
  }

  function formatDuration(durationMs) {
    if (!durationMs || durationMs <= 0) {
      return '0:00'
    }

    const totalSeconds = Math.floor(durationMs / 1000)
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60
    return `${minutes}:${String(seconds).padStart(2, '0')}`
  }

  function formatEstimatedTime(totalSeconds) {
    if (!totalSeconds || totalSeconds <= 0) {
      return ''
    }

    const rounded = Math.ceil(totalSeconds)
    if (rounded < 60) {
      return `~${rounded} seg`
    }

    const totalMinutes = Math.floor(rounded / 60)
    const remainingSeconds = rounded % 60

    if (totalMinutes < 60) {
      return remainingSeconds > 0
        ? `~${totalMinutes} min ${remainingSeconds} seg`
        : `~${totalMinutes} min`
    }

    const hours = Math.floor(totalMinutes / 60)
    const remainingMinutes = totalMinutes % 60
    return remainingMinutes > 0
      ? `~${hours} h ${remainingMinutes} min`
      : `~${hours} h`
  }

  return {
    extractSpotifyUrl,
    validateSpotifyUrl,
    formatDuration,
    formatEstimatedTime
  }
}
