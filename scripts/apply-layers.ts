import path from 'path'
import fs from 'fs'

const USAGE = `Usage: apply-layers <layerDir> <verifyDir>

Applies layer files back to a verify directory.
Files in layerDir/overrides/ are applied only if the verify file pre-exists and has @wbsp-override.
Files in layerDir/unauthorised/ are copied unconditionally.

Arguments:
  layerDir     Path to the layers directory (must contain overrides/ and/or unauthorised/)
  verifyDir    Path to the verify directory where files are applied

Options:
  --help       Show this help message`

interface LayerFile {
  relPath: string
  sourcePath: string
}

// T002: enumerate all files in a layer subdirectory; returns [] if the directory does not exist
function enumerateLayerFiles(subdirPath: string): LayerFile[] {
  if (!fs.existsSync(subdirPath)) return []
  const entries = fs.readdirSync(subdirPath, { recursive: true }) as string[]
  return entries
    .filter(relPath => fs.statSync(path.join(subdirPath, relPath)).isFile())
    .map(relPath => ({
      relPath,
      sourcePath: path.join(subdirPath, relPath),
    }))
}

// T003: read first 5 lines of a file for tag inspection; returns null if unreadable or binary
function readHeader(filePath: string): string[] | null {
  try {
    const content = fs.readFileSync(filePath, { encoding: 'utf8' })
    const lines = content.split('\n').slice(0, 5)
    if (lines.some(l => l.includes('�'))) return null
    return lines
  } catch {
    return null
  }
}

function main(): void {
  const args = process.argv.slice(2)

  // T001: --help flag
  if (args.includes('--help')) {
    console.log(USAGE)
    process.exit(0)
  }

  // T001: require two positional arguments
  const positional = args.filter((a: string) => !a.startsWith('--'))
  if (positional.length < 2) {
    process.stderr.write(USAGE + '\n')
    process.exit(1)
  }

  const layerDir = path.resolve(positional[0])
  const verifyDir = path.resolve(positional[1])

  // T001: validate both directories exist
  if (!fs.existsSync(layerDir)) {
    process.stderr.write(`Error: layerDir does not exist: ${layerDir}\n`)
    process.exit(1)
  }
  if (!fs.existsSync(verifyDir)) {
    process.stderr.write(`Error: verifyDir does not exist: ${verifyDir}\n`)
    process.exit(1)
  }

  let applied = 0
  let failures = 0
  let total = 0

  // T004: process overrides/ — two-gate verification (pre-existence + @wbsp-override tag)
  const overrideFiles = enumerateLayerFiles(path.join(layerDir, 'overrides'))
  for (const file of overrideFiles) {
    total++
    const verifyPath = path.join(verifyDir, file.relPath)

    if (!fs.existsSync(verifyPath)) {
      console.log('[failed: not found]'.padEnd(24) + file.relPath)
      failures++
      continue
    }

    const header = readHeader(verifyPath)
    if (header === null || !header.some(l => l.includes('@wbsp-override'))) {
      console.log('[failed: no tag]'.padEnd(24) + file.relPath)
      failures++
      continue
    }

    try {
      fs.copyFileSync(file.sourcePath, verifyPath)
      console.log('overrides'.padEnd(16) + file.relPath + ' → ' + verifyPath)
      applied++
    } catch (err) {
      console.log('[failed: ' + (err as Error).message + ']'.padEnd(24) + file.relPath)
      failures++
    }
  }

  // T006: process unauthorised/ — unconditional copy (create dirs as needed)
  const unauthorisedFiles = enumerateLayerFiles(path.join(layerDir, 'unauthorised'))
  for (const file of unauthorisedFiles) {
    total++
    const destPath = path.join(verifyDir, file.relPath)
    try {
      fs.mkdirSync(path.dirname(destPath), { recursive: true })
      fs.copyFileSync(file.sourcePath, destPath)
      console.log('unauthorised'.padEnd(16) + file.relPath + ' → ' + destPath)
      applied++
    } catch (err) {
      console.log('[failed: ' + (err as Error).message + ']'.padEnd(24) + file.relPath)
      failures++
    }
  }

  // T005: summary and exit
  console.log(`\n${total} file(s) processed: ${applied} applied, ${failures} failed`)
  if (failures > 0) {
    console.log(`WARNING: ${failures} failure(s) — see output above`)
    process.exit(1)
  }
}

main()
