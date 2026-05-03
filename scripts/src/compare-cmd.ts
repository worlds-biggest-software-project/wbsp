import path from 'path'
import fs from 'fs'
import type { Ignore } from 'ignore'
import { ensureWbspIgnoreExists, loadIgnoreSet, WBSP_IGNORE_FILE, LAYER_WBSPIGNORE, VERIFY_GITIGNORE } from './ignore'

const USAGE = `Usage: wbsp compare-directories <targetDir> <verifyDir>

Compares two directories recursively. Reports files that differ between the two directories.

Arguments:
  targetDir    Path to the directory considered the source of truth
  verifyDir    Path to the directory being verified against target

Options:
  --help       Show this help message

Output prefixes:
  +  File exists in targetDir only
  -  File exists in verifyDir only
  ~  File exists in both but content differs

Excluded paths: read from scripts/wbsp-ignore, layer/.wbspignore, and verify/.gitignore (gitignore syntax)`

function walkDir(root: string, ig: Ignore): string[] {
  if (!fs.existsSync(root)) return []
  const entries = fs.readdirSync(root, { recursive: true, withFileTypes: true })
  const result: string[] = []
  for (const entry of entries) {
    if (!entry.isFile()) continue
    const rel = path.relative(root, path.join(entry.parentPath ?? (entry as unknown as { path: string }).path, entry.name))
    const segments = rel.split(path.sep)
    const relFwd = segments.join('/')
    if (ig.ignores(relFwd)) continue
    result.push(relFwd)
  }
  return result.sort()
}

export function runCompare(args: string[]): void {
  if (args.includes('--help')) {
    console.log(USAGE)
    process.exit(0)
  }

  const positional = args.filter((a: string) => !a.startsWith('--'))
  if (positional.length < 2) {
    process.stderr.write(USAGE + '\n')
    process.exit(1)
  }

  const targetDir = path.resolve(positional[0])
  const verifyDir = path.resolve(positional[1])

  if (!fs.existsSync(targetDir)) {
    process.stderr.write(`Error: targetDir does not exist: ${targetDir}\n`)
    process.exit(1)
  }
  if (!fs.existsSync(verifyDir)) {
    process.stderr.write(`Error: verifyDir does not exist: ${verifyDir}\n`)
    process.exit(1)
  }

  ensureWbspIgnoreExists()
  const ig = loadIgnoreSet([WBSP_IGNORE_FILE, LAYER_WBSPIGNORE, VERIFY_GITIGNORE])

  const targetPaths = new Set(walkDir(targetDir, ig))
  const verifyPaths = new Set(walkDir(verifyDir, ig))

  const targetOnly: string[] = []
  const verifyOnly: string[] = []
  const modified: string[] = []

  for (const p of targetPaths) {
    if (!verifyPaths.has(p)) {
      targetOnly.push(p)
    }
  }

  for (const p of verifyPaths) {
    if (!targetPaths.has(p)) {
      verifyOnly.push(p)
    }
  }

  for (const p of targetPaths) {
    if (!verifyPaths.has(p)) continue
    const a = fs.readFileSync(path.join(targetDir, p))
    const b = fs.readFileSync(path.join(verifyDir, p))
    if (Buffer.compare(a, b) !== 0) {
      modified.push(p)
    }
  }

  const differences: Array<{ prefix: string; relPath: string }> = [
    ...targetOnly.map(p => ({ prefix: '+', relPath: p })),
    ...verifyOnly.map(p => ({ prefix: '-', relPath: p })),
    ...modified.map(p => ({ prefix: '~', relPath: p })),
  ].sort((a, b) => a.relPath.localeCompare(b.relPath))

  for (const diff of differences) {
    console.log(`${diff.prefix} ${diff.relPath}`)
  }

  const total = differences.length
  if (total === 0) {
    console.log('0 difference(s)')
  } else {
    console.log(
      `\n${total} difference(s): ${targetOnly.length} target-only, ${verifyOnly.length} verify-only, ${modified.length} modified`
    )
  }

  process.exit(total === 0 ? 0 : 1)
}
