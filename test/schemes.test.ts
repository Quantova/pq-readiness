import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SCHEMES, getScheme } from '../src/schemes.ts'

test('every catalog key matches the id inside it', () => {
  for (const [key, scheme] of Object.entries(SCHEMES)) {
    assert.equal(key, scheme.id, `key ${key} does not match id ${scheme.id}`)
  }
})

test('every scheme has a reference and a valid category and resistance', () => {
  for (const scheme of Object.values(SCHEMES)) {
    assert.ok(scheme.reference.length > 0, `${scheme.id} has no reference`)
    assert.ok(['signature', 'kem', 'hash'].includes(scheme.category))
    assert.ok(['vulnerable', 'resistant'].includes(scheme.resistance))
  }
})

test('every hash declares an output size and nothing else does', () => {
  for (const scheme of Object.values(SCHEMES)) {
    if (scheme.category === 'hash') {
      assert.equal(typeof scheme.outputBits, 'number', `${scheme.id} hash has no outputBits`)
      assert.ok((scheme.outputBits as number) > 0)
    } else {
      assert.equal(scheme.outputBits, undefined, `${scheme.id} should not carry outputBits`)
    }
  }
})

test('a hash is marked resistant exactly when it holds 256 bits or more', () => {
  for (const scheme of Object.values(SCHEMES)) {
    if (scheme.category !== 'hash') continue
    const expected = (scheme.outputBits as number) >= 256 ? 'resistant' : 'vulnerable'
    assert.equal(scheme.resistance, expected, `${scheme.id} resistance disagrees with its size`)
  }
})

test('the standardized post quantum signatures and kem are resistant', () => {
  for (const id of ['ml-dsa-44', 'ml-dsa-65', 'slh-dsa-128s', 'falcon-1024', 'ml-kem-768']) {
    assert.equal(getScheme(id).resistance, 'resistant', `${id} should be resistant`)
  }
})

test('the elliptic curve and pairing schemes are vulnerable', () => {
  for (const id of [
    'ecdsa-secp256k1',
    'ecdsa-p256',
    'schnorr-secp256k1',
    'ed25519',
    'sr25519',
    'bls12-381',
    'x25519',
    'ecdh-secp256k1',
  ]) {
    assert.equal(getScheme(id).resistance, 'vulnerable', `${id} should be vulnerable`)
  }
})

test('getScheme throws on an unknown id', () => {
  assert.throws(() => getScheme('does-not-exist'), /unknown scheme/)
})
