// Public types for the post quantum readiness model.

export type SchemeCategory = 'signature' | 'kem' | 'hash'

export type QuantumResistance = 'vulnerable' | 'resistant'

// A cryptographic primitive, classified against the quantum threat model.
export interface Scheme {
  id: string
  name: string
  category: SchemeCategory
  // Shor breaks the signature and kem families built on factoring or discrete log.
  // A hash is marked resistant when its output is at least 256 bits, since Grover
  // only halves the margin and 256 bits stays at the 128 bit floor.
  resistance: QuantumResistance
  // Output size in bits, set for hashes so the Grover margin can be read directly.
  outputBits?: number
  // Normative standard or primary specification for the scheme.
  reference: string
}

// How the schemes in a component combine to decide validity.
//   none        the component does not apply to this chain
//   vulnerable  only quantum vulnerable schemes are accepted
//   optional    a quantum resistant scheme is available but the vulnerable one is still accepted
//   hybrid      a vulnerable and a resistant scheme are both required on every validation
//   resistant   only quantum resistant schemes are accepted
export type ComponentMode =
  | 'none'
  | 'vulnerable'
  | 'optional'
  | 'hybrid'
  | 'resistant'

export interface Component {
  schemes: string[]
  mode: ComponentMode
}

// A hash is not scored by mode, only by its output size, so it needs no mode.
export interface HashInput {
  schemes: string[]
}

export type ConsensusKind = 'signature' | 'proof-of-work'

export interface ChainProfile {
  id: string
  name: string
  // Scheme that authorizes a user transaction, the primitive that protects funds.
  account: Component
  // Block production or finality. A pure proof of work chain has no forgeable long
  // term signing key, so it uses the proof of work consensus kind and leaves consensus out.
  consensusKind: ConsensusKind
  consensus?: Component
  // Node to node key exchange. Often unaudited across chains, so it is left out of the
  // default dataset and scored only when a sourced value is supplied.
  transport?: Component
  // Primary hash used for commitments or proof of work. Reported for information with
  // the Grover margin, it does not add to the readiness percentage.
  hash: HashInput
  sources: string[]
  notes?: string
}

export interface ScoredDimension {
  name: 'account' | 'consensus' | 'transport'
  present: boolean
  mode: ComponentMode
  schemes: string[]
  weight: number
  // Sub score in the range 0 to 1 before weighting.
  subScore: number
}

export interface HashReport {
  schemes: string[]
  minOutputBits: number
  // Effective preimage margin under Grover, which is half the output.
  groverMarginBits: number
  acceptable: boolean
}

export type ReadinessLevel =
  | 'classical'
  | 'partial'
  | 'hybrid'
  | 'post-quantum'

export interface ChainScore {
  id: string
  name: string
  // Readiness percentage in the range 0 to 100, over the signature bearing dimensions.
  score: number
  level: ReadinessLevel
  dimensions: ScoredDimension[]
  hash: HashReport
  reasons: string[]
  sources: string[]
}

export interface Weighting {
  account: number
  consensus: number
  transport: number
}
