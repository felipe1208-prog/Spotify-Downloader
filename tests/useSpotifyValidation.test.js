import { describe, expect, it } from 'vitest'
import { useSpotifyValidation } from '../src/composables/useSpotifyValidation'

describe('useSpotifyValidation', () => {
  const {
    extractSpotifyUrl,
    validateSpotifyUrl,
    formatDuration,
    formatEstimatedTime
  } = useSpotifyValidation()

  it('extrae la URL limpia cuando se pega con texto adicional', () => {
    const raw =
      'Escucha esto https://open.spotify.com/playlist/1po70NcPzcjBnPxIyuKO40?si=123 genial'
    expect(extractSpotifyUrl(raw)).toBe(
      'https://open.spotify.com/playlist/1po70NcPzcjBnPxIyuKO40?si=123'
    )
  })

  it('acepta enlaces de canciones, playlists, user/playlist, álbumes y enlaces cortos', () => {
    expect(
      validateSpotifyUrl('https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT')
        .valid
    ).toBe(true)
    expect(
      validateSpotifyUrl(
        'https://open.spotify.com/intl-es/playlist/0yGGDHrVTc4TWOLxMNTHhC'
      ).valid
    ).toBe(true)
    expect(
      validateSpotifyUrl(
        'https://open.spotify.com/user/felipe/playlist/0yGGDHrVTc4TWOLxMNTHhC'
      ).valid
    ).toBe(true)
    expect(
      validateSpotifyUrl('https://open.spotify.com/album/4aawyAB9vmqN3uQ7FjRGTy')
        .valid
    ).toBe(true)
    expect(validateSpotifyUrl('https://spotify.link/abc123').valid).toBe(true)
  })

  it('rechaza enlaces vacíos, de otros sitios o rutas no soportadas', () => {
    expect(validateSpotifyUrl('').valid).toBe(false)
    expect(validateSpotifyUrl('https://example.com/track/123').valid).toBe(
      false
    )
    expect(
      validateSpotifyUrl('https://open.spotify.com/artist/123456').valid
    ).toBe(false)
    expect(validateSpotifyUrl('texto sin enlace').valid).toBe(false)
  })

  it('formatea duraciones en milisegundos correctamente', () => {
    expect(formatDuration(0)).toBe('0:00')
    expect(formatDuration(-500)).toBe('0:00')
    expect(formatDuration(190000)).toBe('3:10')
    expect(formatDuration(65000)).toBe('1:05')
  })

  it('formatea el tiempo estimado en español legible', () => {
    expect(formatEstimatedTime(0)).toBe('')
    expect(formatEstimatedTime(45)).toBe('~45 seg')
    expect(formatEstimatedTime(500)).toBe('~8 min 20 seg')
    expect(formatEstimatedTime(4320)).toBe('~1 h 12 min')
  })
})
