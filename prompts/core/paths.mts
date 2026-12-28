import { lstatSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const toolkitRoot = realpathSync(fileURLToPath(new URL('../../', import.meta.url)))

// Resolve only individual components. Reject redirects even when the final file is missing.
function localPath(root: string, parts: string[]) {
  let path = root
  for (const part of parts) {
    if (!/^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$/.test(part)) throw new Error('Invalid path component')
    path = join(path, part)
    const stat = lstatSync(path, { throwIfNoEntry: false })
    if (stat && (stat.isSymbolicLink() || (stat.isFile() && stat.nlink !== 1))) {
      throw new Error('Redirected workspace path')
    }
  }
  return path
}

export function readAsset(group: 'templates' | 'prompts' | 'workflows', name: string) {
  return readFileSync(localPath(toolkitRoot, [group, name]), 'utf8')
}

export function projectPaths(root: string) {
  const base = realpathSync(root)
  if (!statSync(base).isDirectory()) throw new Error('Expected project directory')
  return (group: 'tasks' | 'memory' | 'knowledge' | 'reports', ...parts: string[]) =>
    localPath(base, [group, ...parts])
}
