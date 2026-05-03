import { spawnSync } from 'child_process'
import path from 'path'
import type { ChangedFile, ChangeType } from './types'

export function runGitStatus(targetDir: string): ChangedFile[] {
  const result = spawnSync('git', ['status', '--porcelain', '--untracked-files=all'], {
    cwd: targetDir,
    encoding: 'utf8',
  })

  if (result.error) {
    throw new Error(`Failed to run git: ${result.error.message}`)
  }
  if (result.status !== 0) {
    throw new Error(`git status failed: ${result.stderr?.trim()}`)
  }

  return result.stdout
    .split('\n')
    .filter((line: string) => line.length > 0)
    .flatMap((line: string) => parsePorcelainLine(line, targetDir))
}

function parsePorcelainLine(line: string, targetDir: string): ChangedFile[] {
  const xy = line.substring(0, 2)
  const rawPath = line.substring(3)

  // Untracked files — include as changeType 'untracked'
  if (xy.trim() === '??') {
    return [{ path: rawPath, changeType: 'untracked' as const, absPath: path.resolve(targetDir, rawPath) }]
  }

  // Renamed files appear as "old-name -> new-name"; emit deleted + added
  if (rawPath.includes(' -> ')) {
    const parts = rawPath.split(' -> ')
    const oldPath = parts[0].trim()
    const newPath = parts[1].trim()
    return [
      { path: oldPath, changeType: 'deleted', absPath: path.resolve(targetDir, oldPath) },
      { path: newPath, changeType: 'added', absPath: path.resolve(targetDir, newPath) },
    ]
  }

  return [{
    path: rawPath,
    changeType: mapChangeType(xy),
    absPath: path.resolve(targetDir, rawPath),
  }]
}

function mapChangeType(xy: string): ChangeType {
  const x = xy[0]
  const y = xy[1]
  if (x === 'D' || y === 'D') return 'deleted'
  if (x === 'A' || y === 'A') return 'added'
  if (x === 'R' || y === 'R') return 'renamed'
  if (x === 'M' || y === 'M') return 'modified'
  return 'unknown'
}
