import path from 'path'
import fs from 'fs'
import { spawnSync } from 'child_process'
import { runGitStatus } from './src/git'
import { RULES } from './src/rules'
import { analyzeFiles } from './src/analyzer'
import type { ActionContext, ChangedFile } from './src/types'

const USAGE = `Usage: check-changes <targetDir> <layersDir> [baseDir]

Analyzes changed and untracked files in a git repository and classifies them by rule.
@wbsp-override files are copied to layersDir/overrides/.
All other changed files are copied to layersDir/unauthorised/.

Arguments:
  targetDir    Path to the git repository to analyze
  layersDir    Path to the layers directory (overrides/ and unauthorised/ subdirs are created here)
  baseDir      Optional base directory path (for future use)

Options:
  --help       Show this help message

Rules applied (in order):
  wbsp-override   File header contains @wbsp-override tag; file is copied to layersDir/overrides/`

// T005: shared helper — copy file to a named subdirectory under layersDir
function copyToLayer(file: ChangedFile, subdir: 'overrides' | 'unauthorised', ctx: ActionContext): string {
  const dest = path.join(ctx.layersDir, subdir, file.path)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.copyFileSync(file.absPath, dest)
  return dest
}

function main(): void {
  const args = process.argv.slice(2)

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
  const layersDir = path.resolve(positional[1])
  const baseDir = positional[2] ? path.resolve(positional[2]) : undefined

  // Verify git is available
  const gitVersion = spawnSync('git', ['--version'], { encoding: 'utf8' })
  if (gitVersion.error || gitVersion.status !== 0) {
    process.stderr.write('Error: git is not available in PATH\n')
    process.exit(1)
  }

  // Verify targetDir exists
  if (!fs.existsSync(targetDir)) {
    process.stderr.write(`Error: targetDir does not exist: ${targetDir}\n`)
    process.exit(1)
  }

  // Verify targetDir is a git repository
  const repoCheck = spawnSync('git', ['-C', targetDir, 'rev-parse', '--is-inside-work-tree'], {
    encoding: 'utf8',
  })
  if (repoCheck.error || repoCheck.status !== 0) {
    process.stderr.write(`Error: targetDir is not a git repository: ${targetDir}\n`)
    process.exit(1)
  }

  // Validate baseDir if provided
  if (baseDir !== undefined && !fs.existsSync(baseDir)) {
    process.stderr.write(`Error: baseDir does not exist: ${baseDir}\n`)
    process.exit(1)
  }

  const actionContext: ActionContext = { targetDir, layersDir, baseDir }

  let files: ReturnType<typeof runGitStatus>
  try {
    files = runGitStatus(targetDir)
  } catch (err) {
    process.stderr.write(`Error: ${(err as Error).message}\n`)
    process.exit(1)
    return
  }

  if (files.length === 0) {
    console.log('0 file(s) changed: 0 classified, 0 unclassified')
    process.exit(0)
  }

  const results = analyzeFiles(files, RULES)

  let classified = 0
  let unclassified = 0
  let skipped = 0
  let copyFailures = 0

  for (const result of results) {
    if (result.skipped) {
      // T007: deleted and unreadable files — pad to 24 chars to accommodate longest label
      console.log(`[skipped: ${result.skipReason}]`.padEnd(24) + result.file.path)
      skipped++
    } else if (result.matchedRule) {
      // Handler copies to overrides/ and prints; catch propagated errors
      try {
        result.matchedRule.handler(result.file, result.matchedRule, actionContext)
      } catch {
        copyFailures++
      }
      classified++
    } else {
      // T006: unclassified files (including binary-content) → copy to unauthorised/
      try {
        const dest = copyToLayer(result.file, 'unauthorised', actionContext)
        console.log('unauthorised'.padEnd(16) + result.file.path + ' → ' + dest)
      } catch (err) {
        console.log('unauthorised'.padEnd(16) + result.file.path + '  [copy failed: ' + (err as Error).message + ']')
        copyFailures++
      }
      unclassified++
    }
  }

  const total = files.length
  const skippedSuffix = skipped > 0 ? `, ${skipped} skipped` : ''
  console.log(`\n${total} file(s) changed: ${classified} classified, ${unclassified} unclassified${skippedSuffix}`)

  if (copyFailures > 0) {
    console.log(`WARNING: ${copyFailures} copy failure(s) — see output above`)
    process.exit(1)
  }
}

main()
