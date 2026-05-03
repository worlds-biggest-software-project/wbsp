import fs from 'fs'
import type { AnalysisResult, ChangedFile, Rule } from './types'

export function analyzeFiles(files: ChangedFile[], rules: Rule[]): AnalysisResult[] {
  return files.map(file => classify(file, rules))
}

function classify(file: ChangedFile, rules: Rule[]): AnalysisResult {
  if (file.changeType === 'deleted') {
    return { file, matchedRule: null, skipped: true, skipReason: 'deleted' }
  }

  let header: string[]
  try {
    const content = fs.readFileSync(file.absPath, { encoding: 'utf8' })
    header = content.split('\n').slice(0, 5)
    // Replacement character (U+FFFD) indicates binary-content — tag cannot be read.
    // Route to 'unauthorised' by returning unclassified (not skipped) so the
    // orchestrator can still copy the file.
    if (header.some(line => line.includes('�'))) {
      return { file, matchedRule: null, skipped: false }
    }
  } catch {
    // True I/O failure — file cannot be read or copied
    return { file, matchedRule: null, skipped: true, skipReason: 'unreadable' }
  }

  for (const rule of rules) {
    if (header.some(line => line.includes(rule.tag))) {
      return { file, matchedRule: rule, skipped: false }
    }
  }

  return { file, matchedRule: null, skipped: false }
}
