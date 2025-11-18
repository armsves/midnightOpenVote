# OpenVote Architecture Diagram

## System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER INTERFACE                           │
│                                                                   │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐      │
│  │   Connect    │    │   Create     │    │    Vote      │      │
│  │   Wallet     │───▶│  Proposal    │───▶│  (Yay/Nay)   │      │
│  │  (Lace UI)   │    │    Form      │    │   Button     │      │
│  └──────────────┘    └──────────────┘    └──────────────┘      │
│                                                                   │
└────────────────────────────────┬──────────────────────────────────┘
                                 │
                                 ▼
                  ┌──────────────────────────┐
                  │   VotingService.ts       │
                  │  (TypeScript Service)    │
                  │                          │
                  │  - createProposal()      │
                  │  - castVote()            │
                  │  - getVoteTally()        │
                  └────────────┬─────────────┘
                               │
                               ▼
         ┌─────────────────────────────────────────┐
         │        ZK PROOF GENERATION              │
         │                                         │
         │  Browser generates proof locally:       │
         │  "I haven't voted yet"                  │
         │  WITHOUT revealing wallet address!      │
         │                                         │
         │  ⏱️ Takes 10-30 seconds                 │
         │  🔐 Cryptographically secure            │
         └────────────┬────────────────────────────┘
                      │
                      ▼
    ┌─────────────────────────────────────────────┐
    │         PROOF SERVER (Docker)               │
    │                                             │
    │  Port: 6300                                 │
    │  Generates ZK-SNARK proofs                  │
    │  Uses Groth16 algorithm                     │
    │  BLS12-381 elliptic curve                   │
    └────────────┬────────────────────────────────┘
                 │
                 ▼
┌────────────────────────────────────────────────────┐
│         MIDNIGHT NETWORK TESTNET                   │
│                                                    │
│  RPC: wss://rpc.testnet-02.midnight.network       │
│                                                    │
│  ┌─────────────────────────────────────────┐     │
│  │    Smart Contract (voting.compact)      │     │
│  │                                          │     │
│  │  PUBLIC STATE (Visible to all):         │     │
│  │  ┌────────────────────────────────┐     │     │
│  │  │ proposals: Map<id, Proposal>   │     │     │
│  │  │ voteTallies: Map<id, Tally>    │     │     │
│  │  │ proposalCount: number          │     │     │
│  │  └────────────────────────────────┘     │     │
│  │                                          │     │
│  │  PRIVATE STATE (ZK Protected):          │     │
│  │  ┌────────────────────────────────┐     │     │
│  │  │ hasVoted: Map<[addr,id], bool> │     │     │
│  │  │         🔐 ENCRYPTED 🔐         │     │     │
│  │  └────────────────────────────────┘     │     │
│  └─────────────────────────────────────────┘     │
└────────────────────────────────────────────────────┘
```

## Data Flow - Creating a Proposal

```
User                  Frontend               Contract              Blockchain
 │                       │                      │                     │
 │  Fill form            │                      │                     │
 ├──────────────────────▶│                      │                     │
 │                       │                      │                     │
 │  Click "Create"       │                      │                     │
 ├──────────────────────▶│                      │                     │
 │                       │                      │                     │
 │                       │  createProposal()    │                     │
 │                       ├─────────────────────▶│                     │
 │                       │                      │                     │
 │                       │                      │  Store proposal     │
 │                       │                      ├────────────────────▶│
 │                       │                      │                     │
 │                       │  proposalId = 0      │                     │
 │                       │◀─────────────────────┤                     │
 │                       │                      │                     │
 │  "Proposal created!"  │                      │                     │
 │◀──────────────────────┤                      │                     │
```

## Data Flow - Casting a Vote (With ZK Proof)

```
User            Frontend         Proof Server      Contract         Blockchain
 │                 │                  │               │                 │
 │  Click "Vote    │                  │               │                 │
 │  Yay"           │                  │               │                 │
 ├────────────────▶│                  │               │                 │
 │                 │                  │               │                 │
 │                 │  Generate proof  │               │                 │
 │                 │  "I haven't      │               │                 │
 │                 │  voted yet"      │               │                 │
 │                 ├─────────────────▶│               │                 │
 │                 │                  │               │                 │
 │  ⏳ Wait        │                  │  Computing... │                 │
 │  10-30 sec      │                  │  🔐 ZK-SNARK  │                 │
 │                 │                  │               │                 │
 │                 │  Proof bytes     │               │                 │
 │                 │◀─────────────────┤               │                 │
 │                 │                  │               │                 │
 │                 │  castVote(id, Yay, proof)       │                 │
 │                 ├─────────────────────────────────▶│                 │
 │                 │                  │               │                 │
 │                 │                  │               │  Verify proof   │
 │                 │                  │               ├────────────────▶│
 │                 │                  │               │                 │
 │                 │                  │               │  ✓ Valid!       │
 │                 │                  │               │                 │
 │                 │                  │               │  Update:        │
 │                 │                  │               │  - hasVoted[X,0]│
 │                 │                  │               │    = true 🔐    │
 │                 │                  │               │  - yayCount++   │
 │                 │                  │               │                 │
 │                 │  Success         │               │                 │
 │                 │◀─────────────────────────────────┤                 │
 │                 │                  │               │                 │
 │  "Vote cast!"   │                  │               │                 │
 │  (Tally: 6)     │                  │               │                 │
 │◀────────────────┤                  │               │                 │
```

## Privacy Layer

```
┌─────────────────────────────────────────────────────────────┐
│                    WHAT'S VISIBLE                           │
│                                                             │
│  ✅ Proposal titles and descriptions                        │
│  ✅ Vote tallies (10 Yay, 5 Nay)                           │
│  ✅ Voting deadlines                                        │
│  ✅ Total number of proposals                               │
│  ✅ Transaction confirmations                               │
│                                                             │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                   WHAT'S HIDDEN (ZK)                        │
│                                                             │
│  🔐 Who voted on what proposal                              │
│  🔐 Individual vote choices                                 │
│  🔐 Voter wallet addresses                                  │
│  🔐 Vote history per wallet                                 │
│  🔐 Private state transitions                               │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## Component Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         App.tsx                             │
│                   (Main Application)                        │
│                                                             │
│  State:                                                     │
│  - wallet: WalletAPI                                        │
│  - address: string                                          │
│  - votingService: VotingService                             │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              Wallet Connection                      │   │
│  │  ┌──────────────────────────────────────────────┐   │   │
│  │  │  Connect Lace Wallet                        │   │   │
│  │  │  OR                                          │   │   │
│  │  │  Connected: 0x1234...abcd [Disconnect]      │   │   │
│  │  └──────────────────────────────────────────────┘   │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │         CreateProposal Component                    │   │
│  │                                                     │   │
│  │  [Title Input]                                      │   │
│  │  [Description Textarea]                             │   │
│  │  [Duration Input]                                   │   │
│  │  [Create Proposal Button]                           │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │          ProposalList Component                     │   │
│  │                                                     │   │
│  │  ┌─────────────────────────────────────────────┐   │   │
│  │  │       ProposalCard #1                       │   │   │
│  │  │  Title: "Should we upgrade?"                │   │   │
│  │  │  Status: 🟢 Open                            │   │   │
│  │  │  Votes: 👍 10  👎 5                         │   │   │
│  │  │  [Vote Yay] [Vote Nay]                      │   │   │
│  │  └─────────────────────────────────────────────┘   │   │
│  │                                                     │   │
│  │  ┌─────────────────────────────────────────────┐   │   │
│  │  │       ProposalCard #2                       │   │   │
│  │  │  ...                                        │   │   │
│  │  └─────────────────────────────────────────────┘   │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

## Contract State Model

```
┌────────────────────────────────────────────────────────────┐
│              SMART CONTRACT STATE                          │
│                                                            │
│  PUBLIC STATE (Everyone can read)                         │
│  ┌────────────────────────────────────────────────────┐   │
│  │                                                    │   │
│  │  proposals: {                                      │   │
│  │    0: {                                            │   │
│  │      id: 0,                                        │   │
│  │      title: "Should we upgrade?",                  │   │
│  │      description: "...",                           │   │
│  │      creator: "mid1abc...",                        │   │
│  │      deadline: 12345,                              │   │
│  │      active: true                                  │   │
│  │    },                                              │   │
│  │    1: { ... }                                      │   │
│  │  }                                                 │   │
│  │                                                    │   │
│  │  voteTallies: {                                    │   │
│  │    0: {                                            │   │
│  │      proposalId: 0,                                │   │
│  │      yayCount: 10,                                 │   │
│  │      nayCount: 5,                                  │   │
│  │      totalVotes: 15                                │   │
│  │    }                                               │   │
│  │  }                                                 │   │
│  │                                                    │   │
│  │  proposalCount: 2                                  │   │
│  │                                                    │   │
│  └────────────────────────────────────────────────────┘   │
│                                                            │
│  PRIVATE STATE (ZK Protected) 🔐                          │
│  ┌────────────────────────────────────────────────────┐   │
│  │                                                    │   │
│  │  hasVoted: {                                       │   │
│  │    ["mid1abc...", 0]: true,    🔒 ENCRYPTED       │   │
│  │    ["mid1xyz...", 0]: true,    🔒 ENCRYPTED       │   │
│  │    ["mid1def...", 1]: true,    🔒 ENCRYPTED       │   │
│  │    ...                                             │   │
│  │  }                                                 │   │
│  │                                                    │   │
│  │  ⚠️ Nobody can read individual entries            │   │
│  │  ✅ ZK proofs verify without revealing            │   │
│  │                                                    │   │
│  └────────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────────┘
```

## ZK Circuit Abstraction

```
┌─────────────────────────────────────────────────────────┐
│           WHAT COMPACT GENERATES FOR YOU                │
│                                                         │
│  Your Code:                                             │
│  ┌─────────────────────────────────────────────────┐   │
│  │ @private                                        │   │
│  │ public castVote(...) {                          │   │
│  │   assert(!hasVoted[key], "Already voted");     │   │
│  │   hasVoted[key] = true;                         │   │
│  │   tally.yayCount += 1;                          │   │
│  │ }                                               │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  Compact Generates:                                     │
│  ┌─────────────────────────────────────────────────┐   │
│  │ ZK Circuit:                                     │   │
│  │ - Constraint: hasVoted[key] == false            │   │
│  │ - Witness: key, old_value, new_value            │   │
│  │ - Public inputs: proposalId                     │   │
│  │ - Private inputs: voter address                 │   │
│  │ - Proof: π (200-400 bytes)                      │   │
│  │                                                 │   │
│  │ On-chain Verifier:                              │   │
│  │ - Verify(π, public_inputs) → bool               │   │
│  │ - If true: apply state changes                  │   │
│  │ - If false: reject transaction                  │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  You don't write circuits manually! 🎉                  │
│  Compact does the heavy lifting! 💪                     │
└─────────────────────────────────────────────────────────┘
```

## Deployment Flow

```
Developer Machine                 Midnight Testnet
       │                                │
       │  1. npm run build:contract     │
       ├───────────────────────────────▶│
       │     (Compile voting.compact)   │
       │                                │
       │  2. npm run build:bindings     │
       │     (Generate TypeScript)      │
       │                                │
       │  3. npm run deploy             │
       │     (Deploy contract)          │
       ├───────────────────────────────▶│
       │                                │
       │                                │  Contract deployed
       │                                │  Address: mid1...
       │                                │
       │  4. Update .env with address   │
       │     VITE_CONTRACT_ADDRESS=...  │
       │                                │
       │  5. npm run dev                │
       │     (Start frontend)           │
       │                                │
       │  6. Users connect & vote       │
       │◀──────────────────────────────▶│
       │     (Via RPC WebSocket)        │
```

## Security Model

```
┌─────────────────────────────────────────────────────────┐
│                    THREAT MODEL                         │
│                                                         │
│  ✅ PROTECTED AGAINST:                                  │
│  ┌─────────────────────────────────────────────────┐   │
│  │ • Vote coercion (can't prove how you voted)    │   │
│  │ • Surveillance (votes encrypted)               │   │
│  │ • Double voting (ZK prevents)                  │   │
│  │ • Manipulation (math, not trust)               │   │
│  │ • Whale intimidation (votes private)           │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  ⚠️  NOT PROTECTED AGAINST:                             │
│  ┌─────────────────────────────────────────────────┐   │
│  │ • Timing attacks (tx timing visible)           │   │
│  │ • Wallet correlation (reuse = linkable)        │   │
│  │ • Network analysis (use Tor)                   │   │
│  │ • Physical coercion (crypto can't help)        │   │
│  └─────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

---

These diagrams show how OpenVote uses real ZK proofs to ensure voting privacy while maintaining public verifiability!
