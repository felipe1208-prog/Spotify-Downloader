import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import {
  sanitizeName,
  verifyDirectoryPermission,
  ensureSubdirectory,
  saveBlobToDirectory,
  buildExpectedTrackBaseName,
  listExistingFileBaseNames
} from '../src/services/fileSystemService'

describe('fileSystemService', () => {
  it('limpia caracteres inválidos, puntos finales y nombres reservados de Windows', () => {
    expect(sanitizeName('Mi Pendrive Prueba...')).toBe('Mi Pendrive Prueba')
    expect(sanitizeName('Rock: 90s / Mix*')).toBe('Rock 90s Mix')
    expect(sanitizeName('CON')).toBe('CON Musica')
    expect(sanitizeName('   ...   ', 'Por defecto')).toBe('Por defecto')
  })

  it('desenvuelve Proxy de Vue al verificar permisos y crear subcarpetas', async () => {
    let createdFolder = null
    let writtenFile = null

    const strictSubdir = {
      async getFileHandle(fileName, options) {
        expect(this).toBe(strictSubdir)
        expect(options.create).toBe(true)
        return {
          async createWritable() {
            return {
              async write(blob) {
                writtenFile = { fileName, size: blob.size }
              },
              async close() {}
            }
          }
        }
      }
    }

    const strictRoot = {
      async queryPermission(descriptor) {
        expect(this).toBe(strictRoot)
        expect(descriptor.mode).toBe('readwrite')
        return 'granted'
      },
      async getDirectoryHandle(folderName, options) {
        expect(this).toBe(strictRoot)
        createdFolder = { folderName, options }
        return strictSubdir
      }
    }

    const proxiedRoot = ref(strictRoot)

    expect(await verifyDirectoryPermission(proxiedRoot.value)).toBe(true)

    const subdir = await ensureSubdirectory(
      proxiedRoot.value,
      'Viaje en Auto...'
    )
    expect(createdFolder).toEqual({
      folderName: 'Viaje en Auto',
      options: { create: true }
    })

    await saveBlobToDirectory(
      subdir,
      'Artista - Cancion?.mp3',
      new Blob(['audio-test'])
    )
    expect(writtenFile).toEqual({
      fileName: 'Artista - Cancion .mp3',
      size: 10
    })
  })

  it('detecta canciones ya existentes en la carpeta ignorando mayúsculas y temporales', async () => {
    const fakeEntries = [
      ['Backstreet Boys - Show Me.mp3', { kind: 'file' }],
      ['Eagles - Hotel California.m4a', { kind: 'file' }],
      ['descarga.part', { kind: 'file' }],
      ['temp.crswap', { kind: 'file' }],
      ['Subcarpeta', { kind: 'directory' }]
    ]

    const dirHandle = {
      async *entries() {
        for (const entry of fakeEntries) {
          yield entry
        }
      }
    }

    const existing = await listExistingFileBaseNames(dirHandle)

    expect(
      existing.has(
        buildExpectedTrackBaseName({
          id: '1',
          artist: 'backstreet boys',
          title: 'show me'
        }).toLowerCase()
      )
    ).toBe(true)
    expect(existing.has('eagles - hotel california')).toBe(true)
    expect(existing.has('descarga')).toBe(false)
    expect(existing.has('temp')).toBe(false)
    expect(existing.has('subcarpeta')).toBe(false)
  })
})
