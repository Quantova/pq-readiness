import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CHAINS } from '../src/dataset.ts'
import { SCHEMES, getScheme } from '../src/schemes.ts'
import { scoreChain } from '../src/score.ts'
import type { Component } from '../src/types.ts'

test('chain ids are unique', () => {
  const ids = CHAINS.map((c) => c.id)
  assert.equal(new Set(ids).size, ids.length)
})

test('every scheme a chain names exists in the catalog', () => {
  for (const chain of CHAINS) {
    const used = [
      ...chain.account.schemes,
      ...(chain.consensus?.schemes ?? []),
      ...(chain.transport?.schemes ?? []),
      ...chain.hash.schemes,
    ]
    for (const id of used) {
      assert.ok(SCHEMES[id], `${chain.id} names unknown scheme ${id}`)
    }
  }
})

test('every chain carries at least one http source', () => {
  for (const chain of CHAINS) {
    assert.ok(chain.sources.length > 0, `${chain.id} has no source`)
    for (const url of chain.sources) {
      assert.match(url, /^https:\/\//, `${chain.id} source ${url} is not an https url`)
    }
  }
})

test('account and consensus hold only signatures, transport only kem, hash only hashes', () => {
  for (const chain of CHAINS) {
    for (const id of chain.account.schemes) {
      assert.equal(getScheme(id).category, 'signature', `${chain.id} account ${id} is not a signature`)
    }
    for (const id of chain.consensus?.schemes ?? []) {
      assert.equal(getScheme(id).category, 'signature', `${chain.id} consensus ${id} is not a signature`)
    }
    for (const id of chain.transport?.schemes ?? []) {
      assert.equal(getScheme(id).category, 'kem', `${chain.id} transport ${id} is not a kem`)
    }
    for (const id of chain.hash.schemes) {
      assert.equal(getScheme(id).category, 'hash', `${chain.id} hash ${id} is not a hash`)
    }
  }
})

test('consensus kind matches the presence of a consensus component', () => {
  for (const chain of CHAINS) {
    if (chain.consensusKind === 'signature') {
      assert.ok(chain.consensus, `${chain.id} has signature consensus but no component`)
    } else {
      assert.equal(chain.consensus, undefined, `${chain.id} is proof of work but names a consensus component`)
    }
  }
})

function checkModeHonesty(chainId: string, component: Component): void {
  const resistant = component.schemes.some((id) => getScheme(id).resistance === 'resistant')
  const vulnerable = component.schemes.some((id) => getScheme(id).resistance === 'vulnerable')
  switch (component.mode) {
    case 'resistant':
      assert.ok(resistant && !vulnerable, `${chainId} resistant mode must name only resistant schemes`)
      break
    case 'vulnerable':
      assert.ok(vulnerable && !resistant, `${chainId} vulnerable mode must name only vulnerable schemes`)
      break
    case 'optional':
    case 'hybrid':
      assert.ok(resistant && vulnerable, `${chainId} ${component.mode} mode must name both a resistant and a vulnerable scheme`)
      break
    case 'none':
      assert.fail(`${chainId} should not use mode none in the dataset`)
  }
}

test('each declared mode is backed by the right mix of schemes', () => {
  for (const chain of CHAINS) {
    checkModeHonesty(chain.id, chain.account)
    if (chain.consensus) checkModeHonesty(chain.id, chain.consensus)
    if (chain.transport) checkModeHonesty(chain.id, chain.transport)
  }
})

test('every chain scores without throwing and stays in range', () => {
  for (const chain of CHAINS) {
    const s = scoreChain(chain)
    assert.ok(s.score >= 0 && s.score <= 100, `${chain.id} score ${s.score} out of range`)
    assert.ok(s.reasons.length > 0)
  }
})

test('the anchor chains score where the methodology puts them', () => {
  const by = (id: string) => scoreChain(CHAINS.find((c) => c.id === id)!)

  const bitcoin = by('bitcoin')
  assert.equal(bitcoin.score, 0)
  assert.equal(bitcoin.level, 'classical')

  const ethereum = by('ethereum')
  assert.equal(ethereum.score, 0)
  assert.equal(ethereum.level, 'classical')

  const algorand = by('algorand')
  assert.equal(algorand.score, Math.round(((0.4 * 0.5) / 0.85) * 1000) / 10)
  assert.equal(algorand.level, 'partial')

  const quantova = by('quantova')
  assert.equal(quantova.score, 100)
  assert.equal(quantova.level, 'post-quantum')
})
