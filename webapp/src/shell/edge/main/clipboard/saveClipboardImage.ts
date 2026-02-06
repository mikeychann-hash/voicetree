/**
 * IPC handler to save clipboard image to disk as a sibling file to a markdown node.
 * Uses Electron's nativeImage API to read clipboard contents.
 */

import { clipboard } from 'electron'
import type { NativeImage } from 'electron'
import { writeFileSync, realpathSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { getVaultPaths } from '@/shell/edge/main/graph/watch_folder/vault-allowlist'

/**
 * Saves the current clipboard image to disk as a sibling to the given markdown file.
 *
 * @param markdownNodeId - Path to the markdown file (used to derive save folder)
 * @returns The relative filename (e.g., "pasted-1705123456789.png") or null if no image in clipboard
 */
export async function saveClipboardImage(markdownNodeId: string): Promise<string | null> {
  const image: NativeImage = clipboard.readImage()

  if (image.isEmpty()) {
    return null
  }

  const folder: string = dirname(markdownNodeId)

  // Validate target folder is within an allowed vault directory
  const resolvedFolder: string = existsSync(folder) ? realpathSync(folder) : resolve(folder)
  const vaultPaths: readonly string[] = await getVaultPaths()
  const isAllowed: boolean = vaultPaths.some((vp: string) => resolvedFolder.startsWith(vp))
  if (!isAllowed) {
    console.warn(`[saveClipboardImage] Path outside vault directories: ${folder}`)
    return null
  }

  const pngBuffer: Buffer = image.toPNG()
  const timestamp: number = Date.now()
  const filename: string = `pasted-${timestamp}.png`

  const fullPath: string = join(resolvedFolder, filename)

  writeFileSync(fullPath, pngBuffer)

  return filename
}
