import fs from 'fs'
import path from 'path'
import type { Rule } from './types'

// RULES is evaluated in array order; the first matching rule wins.
// To add a new rule, append an object to this array — no other files need to change.
export const RULES: Rule[] = [
  {
    name: 'wbsp-override',
    tag: '@wbsp-override',
    handler(file, rule, ctx) {
      const dest = path.join(ctx.layersDir, 'overrides', file.path)
      try {
        fs.mkdirSync(path.dirname(dest), { recursive: true })
        fs.copyFileSync(file.absPath, dest)
        console.log(rule.name.padEnd(16) + file.path + ' → ' + dest)
      } catch (err) {
        console.log(rule.name.padEnd(16) + file.path + '  [copy failed: ' + (err as Error).message + ']')
        throw err
      }
    },
  },

  // Example: adding a second rule requires only this block — nothing else changes.
  // {
  //   name: 'wbsp-generated',
  //   tag: '@wbsp-generated',
  //   handler(file, rule, ctx) {
  //     console.log(rule.name.padEnd(16) + file.path)
  //   },
  // },
]
