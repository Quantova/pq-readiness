#!/usr/bin/env node
export * from './types.ts'
export { SCHEMES, getScheme } from './schemes.ts'
export {
  scoreChain,
  scoreAll,
  SIGNATURE_WEIGHTS,
  PROOF_OF_WORK_WEIGHTS,
} from './score.ts'
export { CHAINS } from './dataset.ts'

import { CHAINS } from './dataset.ts'
import { scoreAll, scoreChain } from './score.ts'
import type { ChainScore } from './types.ts'

export function scoreById(id: string): ChainScore {
  const profile = CHAINS.find((c) => c.id === id)
  if (!profile) throw new Error(`unknown chain ${id}`)
  return scoreChain(profile)
}

function printOne(s: ChainScore): void {
  console.log(`${s.name}  ${s.score}  ${s.level}`)
  for (const r of s.reasons) console.log(`  ${r}`)
  console.log('  sources')
  for (const url of s.sources) console.log(`    ${url}`)
}

function printTable(rows: ChainScore[]): void {
  const width = Math.max(...rows.map((r) => r.name.length))
  for (const r of rows) {
    console.log(`${r.name.padEnd(width)}  ${String(r.score).padStart(5)}  ${r.level}`)
  }
}

// Minimal CLI. With no argument it prints the ranked table, with a chain id it prints
// the full breakdown and sources for that chain.
function main(argv: string[]): void {
  const arg = argv[2]
  if (!arg) {
    printTable(scoreAll(CHAINS))
    return
  }
  if (arg === '--json') {
    console.log(JSON.stringify(scoreAll(CHAINS), null, 2))
    return
  }
  const profile = CHAINS.find((c) => c.id === arg)
  if (!profile) {
    console.error(`unknown chain ${arg}`)
    console.error(`known: ${CHAINS.map((c) => c.id).join(', ')}`)
    process.exitCode = 1
    return
  }
  printOne(scoreChain(profile))
}

// import.meta.main is available at runtime on Node 24 and up. The cast keeps the
// source type checking on TypeScript versions whose lib does not yet declare it.
if ((import.meta as { main?: boolean }).main) main(process.argv)
