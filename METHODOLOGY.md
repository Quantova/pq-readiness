# Methodology

This document states exactly what the readiness score measures, the threat model behind it, and every number the engine uses. Nothing in the score is hidden. The full breakdown for each chain is returned with the score so anyone can recompute it.

## What the score measures

The score is the resistance of a chain to an attacker holding a large quantum computer. It is a percentage from 0 to 100 over the cryptographic schemes the chain actually uses on mainnet today. It is not a prediction, a rating of the project, or a measure of value. It reads the primitives and nothing else.

## Threat model

Two quantum algorithms set the model.

* Shor's algorithm recovers a private key from a public key for every scheme built on integer factorization or the discrete logarithm. That covers ECDSA, EdDSA, Schnorr, sr25519, BLS, ECDH and X25519. A chain that authorizes transactions or blocks with any of these is exposed once the machine exists. See reference 1.
* Grover's algorithm gives a quadratic speedup on brute force search, which halves the effective preimage strength of a hash. A 256 bit hash keeps a 128 bit margin, which is the accepted floor, so standard chain hashes are not the weak point. See reference 2.

The practical risk is here now through harvest now and decrypt later. Public keys and signatures already sit on open ledgers, so an attacker can record them today and forge against them the day the machine arrives. This is Mosca's point about counting migration time against the arrival time. See reference 3.

## Why signatures and key exchange are scored and hashing is not

Shor breaks signatures and key exchange outright. Grover only trims the hash margin, and at 256 bits the margin still clears the floor. So the percentage is computed over the signature bearing and key exchange dimensions, and the hash is reported for information with its Grover margin. A chain never earns readiness points for using a hash, which keeps a fully classical chain at zero where it belongs. A hash below 256 bits is flagged in the report, and it still does not move the percentage.

## Component modes

Each dimension names the schemes it uses and how they combine. The mode sets the sub score from 0 to 1.

* resistant, only a quantum resistant scheme is accepted, sub score 1.0.
* hybrid, a classical and a quantum resistant scheme are both required on every validation, sub score 0.8. Forgery needs the resistant part broken, so the posture is strong, and the score sits below pure resistance because the classical scheme is still carried.
* optional, a quantum resistant scheme is available but the classical one is still accepted, sub score 0.4. Migration has started and is not enforced, so an attacker can still target the classical path.
* vulnerable, only quantum vulnerable schemes are accepted, sub score 0.0.

The engine refuses a profile whose declared mode does not match its schemes. A resistant mode must name a resistant scheme and a hybrid mode must name both a resistant and a vulnerable one. A chain cannot score itself high without the primitive to back it.

## Dimensions and weights

Three dimensions carry signatures or key exchange, so three dimensions are scored.

* account, the scheme that authorizes a user transaction. This protects funds, so it carries the most weight.
* consensus, the scheme that authorizes block production or finality. A compromise here forges the chain itself.
* transport, the node to node key exchange.

For a chain whose consensus is signature based the weights are account 0.50, consensus 0.35 and transport 0.15. For a proof of work chain there is no long term consensus signing key to forge, so that weight is removed and the account signature carries the chain, with weights account 0.85 and transport 0.15.

A dimension that was not audited is left out rather than guessed, and the score is renormalized over the dimensions that are present. Transport is held out across the default dataset because it is not audited uniformly between chains, so no chain is scored on a transport value that was assumed. The dimension stays in the engine for when a sourced value is supplied.

The weights are a judgment, so they are configurable. The engine accepts a weighting, the default is documented here, and the per dimension breakdown is always returned so a reader can apply their own weights and check the result.

## Levels

The percentage maps to a plain label.

* 90 to 100, `post-quantum`.
* 50 to 89, `hybrid`.
* 10 to 49, `partial`.
* 0 to 9, `classical`.

## Data rule

Every scheme a chain names must exist in the catalog with a standard reference, and every chain must carry at least one public source for its cryptography. The test suite enforces both, so a row cannot enter the dataset without a citation and a known primitive.

## References

1. P. W. Shor, Algorithms for quantum computation, discrete logarithms and factoring, 1994.
2. L. K. Grover, A fast quantum mechanical algorithm for database search, 1996.
3. M. Mosca, Cybersecurity in an era with quantum computers, will we be ready, 2018.
4. NIST FIPS 203, Module Lattice Based Key Encapsulation Mechanism Standard, 2024.
5. NIST FIPS 204, Module Lattice Based Digital Signature Standard, 2024.
6. NIST FIPS 205, Stateless Hash Based Digital Signature Standard, 2024.
7. NIST SP 800-208, Recommendation for Stateful Hash Based Signature Schemes, 2020.
