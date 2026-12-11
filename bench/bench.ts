import { CHAINS } from '../src/dataset.ts'
import { scoreAll } from '../src/score.ts'

// Throughput of the scoring engine over the full dataset. The engine is pure and does
// no input or output, so this reports how many full dataset passes run per second.
function bench(): void {
  const warmup = 2000
  for (let i = 0; i < warmup; i++) scoreAll(CHAINS)

  const iterations = 50_000
  const start = process.hrtime.bigint()
  for (let i = 0; i < iterations; i++) scoreAll(CHAINS)
  const end = process.hrtime.bigint()

  const ns = Number(end - start)
  const perPass = ns / iterations
  const chainsScored = iterations * CHAINS.length
  const perChain = ns / chainsScored

  console.log(`chains in dataset   ${CHAINS.length}`)
  console.log(`dataset passes      ${iterations.toLocaleString()}`)
  console.log(`per full pass       ${(perPass / 1000).toFixed(2)} us`)
  console.log(`per chain scored    ${perChain.toFixed(0)} ns`)
  console.log(`chains per second   ${Math.round(1e9 / perChain).toLocaleString()}`)
}

bench()
