import type { Scheme } from './types.ts'

// Catalog of the cryptographic primitives referenced by the dataset.
// Every scheme a chain profile names must exist here, which the dataset test enforces.
export const SCHEMES: Record<string, Scheme> = {
  // Quantum vulnerable signatures. Shor recovers the private key from the public key.
  'ecdsa-secp256k1': {
    id: 'ecdsa-secp256k1',
    name: 'ECDSA over secp256k1',
    category: 'signature',
    resistance: 'vulnerable',
    reference: 'SEC 2 v2, Certicom',
  },
  'ecdsa-p256': {
    id: 'ecdsa-p256',
    name: 'ECDSA over P-256',
    category: 'signature',
    resistance: 'vulnerable',
    reference: 'FIPS 186-5',
  },
  'schnorr-secp256k1': {
    id: 'schnorr-secp256k1',
    name: 'Schnorr over secp256k1',
    category: 'signature',
    resistance: 'vulnerable',
    reference: 'BIP 340',
  },
  ed25519: {
    id: 'ed25519',
    name: 'Ed25519',
    category: 'signature',
    resistance: 'vulnerable',
    reference: 'RFC 8032',
  },
  sr25519: {
    id: 'sr25519',
    name: 'sr25519 Schnorrkel over Ristretto255',
    category: 'signature',
    resistance: 'vulnerable',
    reference: 'Ristretto255, w3f Schnorrkel',
  },
  'bls12-381': {
    id: 'bls12-381',
    name: 'BLS signatures over BLS12-381',
    category: 'signature',
    resistance: 'vulnerable',
    reference: 'draft-irtf-cfrg-bls-signature-05',
  },

  // Quantum resistant signatures.
  'ml-dsa-44': {
    id: 'ml-dsa-44',
    name: 'ML-DSA-44',
    category: 'signature',
    resistance: 'resistant',
    reference: 'FIPS 204',
  },
  'ml-dsa-65': {
    id: 'ml-dsa-65',
    name: 'ML-DSA-65',
    category: 'signature',
    resistance: 'resistant',
    reference: 'FIPS 204',
  },
  'slh-dsa-128s': {
    id: 'slh-dsa-128s',
    name: 'SLH-DSA-SHA2-128s',
    category: 'signature',
    resistance: 'resistant',
    reference: 'FIPS 205',
  },
  'falcon-1024': {
    id: 'falcon-1024',
    name: 'Falcon-1024',
    category: 'signature',
    resistance: 'resistant',
    reference: 'NIST PQC Falcon, draft FIPS 206 FN-DSA',
  },

  // Key exchange. ECDH and X25519 fall to Shor, ML-KEM does not.
  x25519: {
    id: 'x25519',
    name: 'X25519 key exchange',
    category: 'kem',
    resistance: 'vulnerable',
    reference: 'RFC 7748',
  },
  'ecdh-secp256k1': {
    id: 'ecdh-secp256k1',
    name: 'ECDH over secp256k1',
    category: 'kem',
    resistance: 'vulnerable',
    reference: 'SEC 1 v2, Certicom',
  },
  'ml-kem-768': {
    id: 'ml-kem-768',
    name: 'ML-KEM-768',
    category: 'kem',
    resistance: 'resistant',
    reference: 'FIPS 203',
  },

  // Hashes. Reported for information. Grover halves the preimage margin.
  'sha-256': {
    id: 'sha-256',
    name: 'SHA-256',
    category: 'hash',
    resistance: 'resistant',
    outputBits: 256,
    reference: 'FIPS 180-4',
  },
  'sha-256d': {
    id: 'sha-256d',
    name: 'Double SHA-256',
    category: 'hash',
    resistance: 'resistant',
    outputBits: 256,
    reference: 'FIPS 180-4, Bitcoin',
  },
  'keccak-256': {
    id: 'keccak-256',
    name: 'Keccak-256',
    category: 'hash',
    resistance: 'resistant',
    outputBits: 256,
    reference: 'Ethereum Yellow Paper, Keccak',
  },
  'blake2b-256': {
    id: 'blake2b-256',
    name: 'BLAKE2b-256',
    category: 'hash',
    resistance: 'resistant',
    outputBits: 256,
    reference: 'RFC 7693',
  },
  'sha3-256': {
    id: 'sha3-256',
    name: 'SHA3-256',
    category: 'hash',
    resistance: 'resistant',
    outputBits: 256,
    reference: 'FIPS 202',
  },
  'sha-512-256': {
    id: 'sha-512-256',
    name: 'SHA-512/256',
    category: 'hash',
    resistance: 'resistant',
    outputBits: 256,
    reference: 'FIPS 180-4',
  },
  'sha-512half': {
    id: 'sha-512half',
    name: 'SHA-512Half',
    category: 'hash',
    resistance: 'resistant',
    outputBits: 256,
    reference: 'XRP Ledger protocol',
  },
  ripemd160: {
    id: 'ripemd160',
    name: 'RIPEMD-160',
    category: 'hash',
    // A 160 bit output leaves an 80 bit preimage margin under Grover, below the floor.
    resistance: 'vulnerable',
    outputBits: 160,
    reference: 'ISO/IEC 10118-3',
  },
}

export function getScheme(id: string): Scheme {
  const scheme = SCHEMES[id]
  if (!scheme) throw new Error(`unknown scheme ${id}`)
  return scheme
}
