import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  scoreChain,
  scoreAll,
  SIGNATURE_WEIGHTS,
  PROOF_OF_WORK_WEIGHTS,
} from '../src/score.ts'
import type { ChainProfile } from '../src/types.ts'

function sigChain(over: Partial<ChainProfile>): ChainProfile {
  return {
    id: 'x',
    name: 'X',
    account: { schemes: ['ed25519'], mode: 'vulnerable' },
    consensusKind: 'signature',
    consensus: { schemes: ['ed25519'], mode: 'vulnerable' },
    hash: { schemes: ['sha-256'] },
    sources: ['https://example.org'],
    ...over,
  }
}

test('a fully classical signature chain scores zero and reads classical', () => {
  const s = scoreChain(sigChain({}))
  assert.equal(s.score, 0)
  assert.equal(s.level, 'classical')
})

test('a fully post quantum chain scores one hundred and reads post-quantum', () => {
  const s = scoreChain(
    sigChain({
      account: { schemes: ['ml-dsa-65'], mode: 'resistant' },
      consensus: { schemes: ['ml-dsa-65'], mode: 'resistant' },
      transport: { schemes: ['ml-kem-768'], mode: 'resistant' },
    }),
  )
  assert.equal(s.score, 100)
  assert.equal(s.level, 'post-quantum')
})

test('an optional account scheme lands in the partial band', () => {
  const s = scoreChain(
    sigChain({ account: { schemes: ['ed25519', 'falcon-1024'], mode: 'optional' } }),
  )
  // account 0.4 at weight 0.5, consensus 0 at weight 0.35, renormalized over 0.85.
  const expected = Math.round(((0.4 * 0.5) / (0.5 + 0.35)) * 1000) / 10
  assert.equal(s.score, expected)
  assert.equal(s.level, 'partial')
})

test('a hybrid account and resistant consensus compute from the weights', () => {
  const s = scoreChain(
    sigChain({
      account: { schemes: ['ed25519', 'ml-dsa-65'], mode: 'hybrid' },
      consensus: { schemes: ['ml-dsa-65'], mode: 'resistant' },
    }),
  )
  const expected = Math.round(((0.8 * 0.5 + 1 * 0.35) / 0.85) * 1000) / 10
  assert.equal(s.score, expected)
})

test('a proof of work chain is scored on its account signature alone', () => {
  const classical = scoreChain(
    sigChain({ consensusKind: 'proof-of-work', consensus: undefined, account: { schemes: ['ecdsa-secp256k1'], mode: 'vulnerable' } }),
  )
  assert.equal(classical.score, 0)
  const resistant = scoreChain(
    sigChain({ consensusKind: 'proof-of-work', consensus: undefined, account: { schemes: ['ml-dsa-65'], mode: 'resistant' } }),
  )
  assert.equal(resistant.score, 100)
  const con = resistant.dimensions.find((d) => d.name === 'consensus')
  assert.equal(con?.present, false)
})

test('an unaudited transport is excluded and the score renormalizes without it', () => {
  const withoutTransport = scoreChain(
    sigChain({ account: { schemes: ['ml-dsa-65'], mode: 'resistant' } }),
  )
  // account resistant 1 at 0.5, consensus vulnerable 0 at 0.35, over 0.85.
  assert.equal(withoutTransport.score, Math.round(((1 * 0.5) / 0.85) * 1000) / 10)
  const t = withoutTransport.dimensions.find((d) => d.name === 'transport')
  assert.equal(t?.present, false)
})

test('a present transport pulls its weight into the score', () => {
  const s = scoreChain(
    sigChain({
      account: { schemes: ['ml-dsa-65'], mode: 'resistant' },
      transport: { schemes: ['x25519'], mode: 'vulnerable' },
    }),
  )
  // account 1 at 0.5, consensus 0 at 0.35, transport 0 at 0.15, over 1.0.
  assert.equal(s.score, Math.round(0.5 * 1000) / 10)
})

test('a claimed resistant mode without a resistant scheme is rejected', () => {
  assert.throws(
    () => scoreChain(sigChain({ account: { schemes: ['ed25519'], mode: 'resistant' } })),
    /requires a resistant scheme/,
  )
})

test('a claimed hybrid mode without a vulnerable scheme is rejected', () => {
  assert.throws(
    () => scoreChain(sigChain({ account: { schemes: ['ml-dsa-65'], mode: 'hybrid' } })),
    /requires a vulnerable scheme/,
  )
})

test('a signature consensus chain with no consensus component is rejected', () => {
  assert.throws(
    () => scoreChain(sigChain({ consensus: undefined })),
    /no consensus component/,
  )
})

test('a 256 bit hash is reported acceptable with a 128 bit Grover margin', () => {
  const s = scoreChain(sigChain({ hash: { schemes: ['sha-256'] } }))
  assert.equal(s.hash.minOutputBits, 256)
  assert.equal(s.hash.groverMarginBits, 128)
  assert.equal(s.hash.acceptable, true)
})

test('a 160 bit hash is reported below the floor and does not change the percentage', () => {
  const weak = scoreChain(sigChain({ hash: { schemes: ['ripemd160'] } }))
  assert.equal(weak.hash.minOutputBits, 160)
  assert.equal(weak.hash.groverMarginBits, 80)
  assert.equal(weak.hash.acceptable, false)
  // The signature dimensions are unchanged, so the percentage is unchanged.
  assert.equal(weak.score, scoreChain(sigChain({})).score)
})

test('the hash report takes the smallest output across several hashes', () => {
  const s = scoreChain(sigChain({ hash: { schemes: ['sha-256', 'ripemd160'] } }))
  assert.equal(s.hash.minOutputBits, 160)
})

test('custom weights are honoured', () => {
  const s = scoreChain(
    sigChain({ account: { schemes: ['ml-dsa-65'], mode: 'resistant' } }),
    { account: 1, consensus: 0, transport: 0 },
  )
  assert.equal(s.score, 100)
})

test('the default weights are the documented split', () => {
  assert.equal(SIGNATURE_WEIGHTS.account + SIGNATURE_WEIGHTS.consensus + SIGNATURE_WEIGHTS.transport, 1)
  assert.equal(PROOF_OF_WORK_WEIGHTS.account + PROOF_OF_WORK_WEIGHTS.transport, 1)
  assert.equal(PROOF_OF_WORK_WEIGHTS.consensus, 0)
})

test('scoreAll sorts by score then name', () => {
  const rows = scoreAll([
    sigChain({ id: 'a', name: 'Aaa' }),
    sigChain({ id: 'z', name: 'Zzz', account: { schemes: ['ml-dsa-65'], mode: 'resistant' }, consensus: { schemes: ['ml-dsa-65'], mode: 'resistant' } }),
    sigChain({ id: 'b', name: 'Bbb' }),
  ])
  assert.deepEqual(rows.map((r) => r.name), ['Zzz', 'Aaa', 'Bbb'])
})
