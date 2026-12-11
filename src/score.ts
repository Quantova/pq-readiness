import type {
  ChainProfile,
  ChainScore,
  Component,
  ComponentMode,
  HashInput,
  HashReport,
  ReadinessLevel,
  ScoredDimension,
  Weighting,
} from './types.ts'
import { getScheme } from './schemes.ts'

// Default weights for a chain whose consensus is signature based.
export const SIGNATURE_WEIGHTS: Weighting = {
  account: 0.5,
  consensus: 0.35,
  transport: 0.15,
}

// Weights for a proof of work chain. There is no forgeable consensus signing key, so
// that weight is removed and the account signature carries the readiness of the chain.
export const PROOF_OF_WORK_WEIGHTS: Weighting = {
  account: 0.85,
  consensus: 0,
  transport: 0.15,
}

// Sub score for a component, from how its schemes combine.
const MODE_SCORE: Record<ComponentMode, number> = {
  none: 0,
  vulnerable: 0,
  optional: 0.4,
  hybrid: 0.8,
  resistant: 1,
}

// A 256 bit hash keeps a 128 bit preimage margin under Grover, which meets the floor.
const HASH_FLOOR_BITS = 128

function componentSubScore(component: Component): number {
  const score = MODE_SCORE[component.mode]
  if (score === undefined) throw new Error(`unknown mode ${component.mode}`)
  // A component that declares a resistant mode must actually name a resistant scheme,
  // and a vulnerable mode must not be empty. This blocks a profile that scores itself
  // high without the primitive to back it.
  const resistant = component.schemes.some(
    (id) => getScheme(id).resistance === 'resistant',
  )
  const vulnerable = component.schemes.some(
    (id) => getScheme(id).resistance === 'vulnerable',
  )
  if ((component.mode === 'resistant' || component.mode === 'optional' || component.mode === 'hybrid') && !resistant) {
    throw new Error(`mode ${component.mode} requires a resistant scheme`)
  }
  if ((component.mode === 'hybrid' || component.mode === 'vulnerable' || component.mode === 'optional') && !vulnerable) {
    throw new Error(`mode ${component.mode} requires a vulnerable scheme`)
  }
  return score
}

function hashReport(hash: HashInput): HashReport {
  const bits = hash.schemes.map((id) => {
    const scheme = getScheme(id)
    if (scheme.category !== 'hash' || scheme.outputBits === undefined) {
      throw new Error(`${id} is not a hash with a declared output size`)
    }
    return scheme.outputBits
  })
  const minOutputBits = bits.length ? Math.min(...bits) : 0
  const groverMarginBits = Math.floor(minOutputBits / 2)
  return {
    schemes: hash.schemes,
    minOutputBits,
    groverMarginBits,
    acceptable: groverMarginBits >= HASH_FLOOR_BITS,
  }
}

function levelFor(score: number): ReadinessLevel {
  if (score >= 90) return 'post-quantum'
  if (score >= 50) return 'hybrid'
  if (score >= 10) return 'partial'
  return 'classical'
}

function round(value: number): number {
  return Math.round(value * 10) / 10
}

export function scoreChain(profile: ChainProfile, weights?: Weighting): ChainScore {
  const w =
    weights ??
    (profile.consensusKind === 'proof-of-work'
      ? PROOF_OF_WORK_WEIGHTS
      : SIGNATURE_WEIGHTS)

  const dimensions: ScoredDimension[] = []

  dimensions.push({
    name: 'account',
    present: true,
    mode: profile.account.mode,
    schemes: profile.account.schemes,
    weight: w.account,
    subScore: componentSubScore(profile.account),
  })

  if (profile.consensusKind === 'signature') {
    if (!profile.consensus) throw new Error(`${profile.id} has signature consensus but no consensus component`)
    dimensions.push({
      name: 'consensus',
      present: true,
      mode: profile.consensus.mode,
      schemes: profile.consensus.schemes,
      weight: w.consensus,
      subScore: componentSubScore(profile.consensus),
    })
  } else {
    dimensions.push({
      name: 'consensus',
      present: false,
      mode: 'none',
      schemes: [],
      weight: 0,
      subScore: 0,
    })
  }

  if (profile.transport) {
    dimensions.push({
      name: 'transport',
      present: true,
      mode: profile.transport.mode,
      schemes: profile.transport.schemes,
      weight: w.transport,
      subScore: componentSubScore(profile.transport),
    })
  } else {
    dimensions.push({
      name: 'transport',
      present: false,
      mode: 'none',
      schemes: [],
      weight: 0,
      subScore: 0,
    })
  }

  // Score over the dimensions that are present and carry weight, then renormalize so a
  // chain is never penalised for a dimension that was left unaudited.
  const active = dimensions.filter((d) => d.present && d.weight > 0)
  const weightSum = active.reduce((s, d) => s + d.weight, 0)
  if (weightSum <= 0) throw new Error(`${profile.id} has no scorable dimension`)
  const raw = active.reduce((s, d) => s + d.weight * d.subScore, 0) / weightSum
  const score = round(raw * 100)

  const hash = hashReport(profile.hash)

  const reasons = buildReasons(profile, dimensions, hash)

  return {
    id: profile.id,
    name: profile.name,
    score,
    level: levelFor(score),
    dimensions,
    hash,
    reasons,
    sources: profile.sources,
  }
}

function describeMode(mode: ComponentMode): string {
  switch (mode) {
    case 'resistant':
      return 'uses a quantum resistant scheme only'
    case 'hybrid':
      return 'requires a classical and a quantum resistant scheme together'
    case 'optional':
      return 'offers a quantum resistant scheme but still accepts the classical one'
    case 'vulnerable':
      return 'uses a quantum vulnerable scheme'
    case 'none':
      return 'does not apply'
  }
}

function buildReasons(
  profile: ChainProfile,
  dimensions: ScoredDimension[],
  hash: HashReport,
): string[] {
  const reasons: string[] = []
  for (const d of dimensions) {
    if (d.name === 'consensus' && profile.consensusKind === 'proof-of-work') {
      reasons.push('consensus is proof of work, so there is no long term signing key to forge')
      continue
    }
    if (!d.present) {
      reasons.push(`${d.name} key exchange was not audited and is left out of the score`)
      continue
    }
    const schemes = d.schemes.map((id) => getScheme(id).name).join(' and ')
    reasons.push(`${d.name} ${describeMode(d.mode)} (${schemes})`)
  }
  const hashNames = hash.schemes.map((id) => getScheme(id).name).join(' and ')
  if (hash.acceptable) {
    reasons.push(
      `hashing uses ${hashNames} at ${hash.minOutputBits} bits, which keeps a ${hash.groverMarginBits} bit margin under Grover and is not the quantum weak point`,
    )
  } else {
    reasons.push(
      `hashing uses ${hashNames} at ${hash.minOutputBits} bits, a ${hash.groverMarginBits} bit margin under Grover, below the 128 bit floor`,
    )
  }
  return reasons
}

export function scoreAll(profiles: ChainProfile[], weights?: Weighting): ChainScore[] {
  return profiles
    .map((p) => scoreChain(p, weights))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
}
