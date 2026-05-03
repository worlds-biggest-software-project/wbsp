import path from 'path'
import fs from 'fs'
import ignore, { type Ignore } from 'ignore'

export const SCRIPTS_DIR = path.join(__dirname, '..')
export const WBSP_ROOT = path.join(__dirname, '../../..')
export const WBSP_IGNORE_FILE = path.join(SCRIPTS_DIR, 'wbsp-ignore')
export const LAYER_WBSPIGNORE = path.join(WBSP_ROOT, 'layer', '.wbspignore')
export const VERIFY_GITIGNORE = path.join(WBSP_ROOT, 'verify', '.gitignore')

export const DEFAULT_WBSP_IGNORE_CONTENT = `# wbsp default ignore patterns
# Directory names (excluded at any depth)
**/node_modules/
**/prisma/
**/.next/
**/.claude/
**/.git
**/.specify/
**/specs/
**/.skills/

# Filenames (excluded at any location)
**/CLAUDE.md
`

export function ensureWbspIgnoreExists(): void {
  if (!fs.existsSync(WBSP_IGNORE_FILE)) {
    fs.writeFileSync(WBSP_IGNORE_FILE, DEFAULT_WBSP_IGNORE_CONTENT, 'utf8')
  }
}

export function loadIgnoreSet(sources: Array<string | undefined>): Ignore {
  const ig = ignore()
  for (const src of sources) {
    if (!src) continue
    if (!fs.existsSync(src)) continue
    try {
      const content = fs.readFileSync(src, 'utf8')
      ig.add(content)
    } catch {
      // skip unreadable sources silently
    }
  }
  return ig
}
