/**
 * Mantiene la pantalla/equipo despierto durante descargas largas usando Wake Lock API.
 * Si el navegador no lo soporta, falla en silencio sin afectar la descarga.
 */
export function useWakeLock() {
  let wakeLockSentinel = null
  let isActive = false

  async function requestLock() {
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
      return
    }

    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
      return
    }

    try {
      wakeLockSentinel = await navigator.wakeLock.request('screen')
    } catch {
      wakeLockSentinel = null
    }
  }

  function handleVisibilityChange() {
    if (isActive && document.visibilityState === 'visible' && !wakeLockSentinel) {
      requestLock()
    }
  }

  async function acquireWakeLock() {
    isActive = true
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange)
    }
    await requestLock()
  }

  async function releaseWakeLock() {
    isActive = false
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }

    if (!wakeLockSentinel) {
      return
    }

    try {
      await wakeLockSentinel.release()
    } catch {
      // El navegador ya liberó el bloqueo previamente.
    } finally {
      wakeLockSentinel = null
    }
  }

  return {
    acquireWakeLock,
    releaseWakeLock
  }
}
