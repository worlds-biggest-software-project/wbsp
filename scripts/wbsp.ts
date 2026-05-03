/// <reference types="node" />
import { runCheck } from './src/check-cmd'
import { runApply } from './src/apply-cmd'
import { runCompare } from './src/compare-cmd'

const USAGE = `Usage: wbsp <subcommand> [args]

Subcommands:
  update-layer        Analyze changes and copy to our layer definition
  apply-layer         Apply our layer definition to a directory
  compare-directories Compare a target directory against a verify directory

Run \`wbsp <subcommand> --help\` for subcommand-specific usage.`

const subcommand = process.argv[2]

if (!subcommand || subcommand === '--help') {
  console.log(USAGE)
  process.exit(0)
}

const subcmdArgs = process.argv.slice(3)

switch (subcommand) {
  case 'update-layer':
    runCheck(subcmdArgs)
    break
  case 'apply-layer':
    runApply(subcmdArgs)
    break
  case 'compare-directories':
    runCompare(subcmdArgs)
    break
  default:
    process.stderr.write(`Error: unknown subcommand: "${subcommand}" — run with --help for usage\n`)
    process.exit(1)
}
