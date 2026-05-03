export type ChangeType = 'modified' | 'added' | 'deleted' | 'renamed' | 'untracked' | 'unknown'

export interface ChangedFile {
  path: string
  changeType: ChangeType
  absPath: string
}

export interface ActionContext {
  targetDir: string
  layersDir: string
  baseDir?: string
}

export interface Rule {
  name: string
  tag: string
  handler: (file: ChangedFile, rule: Rule, ctx: ActionContext) => void
}

export interface AnalysisResult {
  file: ChangedFile
  matchedRule: Rule | null
  skipped: boolean
  skipReason?: string
}

export interface CLIOptions {
  targetDir: string
  layersDir: string
  baseDir?: string
}
