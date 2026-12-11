# pq-readiness

A sourced model that scores how well a blockchain resists a quantum attack, read from the signature and key exchange schemes the chain uses on mainnet today. Shor breaks the elliptic curve and pairing schemes that secure most chains, so the score is built on the primitives, not on marketing. Every scheme carries a standard reference and every chain carries a public source.

I built this because the readiness of a chain should be something anyone can recompute, with the reasoning and the evidence in the open. The scoring is transparent and the weights are configurable. The full breakdown comes back with every score.

## Install

```
npm install pq-readiness
```

The package ships as TypeScript compiled to ES modules with type declarations. It has no runtime dependencies.

## Use as a library

```ts
import { scoreById, scoreAll, CHAINS } from 'pq-readiness'

const q = scoreById('quantova')
console.log(q.score, q.level)        // 100 post-quantum
console.log(q.reasons)               // one plain line per dimension
console.log(q.sources)               // the citations for the profile

const ranked = scoreAll(CHAINS)      // every chain, highest readiness first
```

Custom weights are passed through, and the engine returns the same breakdown so the result can be checked.

```ts
import { scoreChain, CHAINS } from 'pq-readiness'

const profile = CHAINS.find((c) => c.id === 'ethereum')!
scoreChain(profile, { account: 1, consensus: 0, transport: 0 })
```

## Use from the command line

```
npx pq-readiness            # the ranked table
npx pq-readiness quantova   # the full breakdown and sources for one chain
npx pq-readiness --json     # every chain as json
```

Example of a single chain.

```
Algorand  23.5  partial
  account offers a quantum resistant scheme but still accepts the classical one (Ed25519 and Falcon-1024)
  consensus uses a quantum vulnerable scheme (Ed25519)
  transport key exchange was not audited and is left out of the score
  hashing uses SHA-512/256 at 256 bits, which keeps a 128 bit margin under Grover and is not the quantum weak point
```

## How the score works

The short version is that Shor breaks signatures and key exchange, while Grover only halves the hash margin and a 256 bit hash stays at the 128 bit floor. So the percentage is computed over the signature bearing and key exchange dimensions, and hashing is reported for information. A fully classical chain scores zero. A chain that offers a post quantum option but still accepts the classical one scores in the partial band. A chain that accepts only post quantum schemes scores 100.

The full method, the threat model, the weights and the references are in METHODOLOGY.md.

## Coverage

The first dataset carries seventeen chains, each with its account, consensus and hash schemes and a public source. It is built to grow by pull request. A new chain needs a profile that names schemes already in the catalog, or new schemes added with their standard reference, and at least one public source. The test suite rejects a profile whose declared posture is not backed by its schemes, so a chain cannot be scored higher than its cryptography allows.

## Develop

```
npm test        # the full suite on the node test runner, no extra dependency
npm run bench   # scoring throughput over the dataset
npm run build   # type check and emit dist
```

## Author and license

Built by Paul O'Neil, founder of Quantova. Released under the Apache 2.0 license.
