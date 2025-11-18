# 🚀 Deployment Guide

## ✅ Contract Compilation Status

The voting contract has been **successfully compiled**!

- **Source**: `src/contract/voting.compact`
- **Compiled Output**: `compiled/contract/index.cjs`
- **ZK Proof Keys**: `compiled/keys/`
- **Circuits**: 7 circuits (createProposal, castVote, closeProposal, etc.)

```bash
✅ Compilation successful!
   circuit "castVote" (k=10, rows=408)
   circuit "closeProposal" (k=10, rows=146)
   circuit "createProposal" (k=10, rows=206)
   circuit "getProposal" (k=10, rows=151)
   circuit "getTotalProposals" (k=10, rows=33)
   circuit "getVoteTally" (k=10, rows=104)
   circuit "isVotingOpen" (k=10, rows=210)
```

## ⚠️ Current Deployment Status

The contract is compiled and ready, but **deployment to testnet requires SDK packages that are not yet publicly available**:

- `@midnight-ntwrk/wallet` - Wallet management
- `@midnight-ntwrk/midnight-js-contracts` - Contract deployment
- `@midnight-ntwrk/midnight-js-*-provider` - Various providers

These packages will be included in the next Midnight SDK release.

## 🎯 What Works Now

### Mock Implementation ✅

The DApp is **fully functional** with a mock implementation:

```bash
npm run dev
```

**Features that work:**
- ✅ Wallet connection (Lace/mnLace)
- ✅ Create proposals
- ✅ Cast votes (Yay/Nay)
- ✅ View proposal details
- ✅ See vote tallies
- ✅ Double-vote prevention
- ✅ All UI components

The `VotingService.ts` uses in-memory storage and simulates all contract operations perfectly for testing.

## 📋 Deployment Checklist (For Future)

When the deployment SDK becomes available:

### 1. Install Required Packages

```bash
npm install @midnight-ntwrk/wallet \
            @midnight-ntwrk/midnight-js-contracts \
            @midnight-ntwrk/midnight-js-http-client-proof-provider \
            @midnight-ntwrk/midnight-js-indexer-public-data-provider \
            @midnight-ntwrk/midnight-js-node-zk-config-provider \
            @midnight-ntwrk/midnight-js-level-private-state-provider \
            @midnight-ntwrk/midnight-js-network-id \
            @midnight-ntwrk/midnight-js-types \
            ws chalk
```

### 2. Set Up Environment Variables

Edit `.env` file:

```bash
# Network Configuration
MIDNIGHT_RPC=wss://rpc.testnet-02.midnight.network
PROOF_SERVER=http://localhost:6300

# Wallet Seed (24-word mnemonic from Lace wallet)
WALLET_SEED="your twenty four word seed phrase here..."

# After deployment, this will be filled automatically
VITE_CONTRACT_ADDRESS=
```

### 3. Get Test Tokens

1. Start your wallet to get the address
2. Visit: https://midnight.network/test-faucet
3. Request DUST tokens (needed for deployment gas fees)
4. Wait 2-5 minutes for tokens to arrive

### 4. Deploy Contract

```bash
npm run deploy
```

This will:
- Build wallet from seed
- Wait for funding if needed
- Deploy the compiled contract
- Save contract address to `deployment.json`
- Update `.env` with contract address

### 5. Update VotingService

Replace the mock implementation in `src/services/VotingService.ts`:

```typescript
import { Contract } from '../compiled/contract/index.cjs';
import { createContract } from '@midnight-ntwrk/compact-runtime';

export class VotingService {
  private contract: any;
  
  constructor(private wallet: any) {
    // Load deployed contract
    const contractAddress = import.meta.env.VITE_CONTRACT_ADDRESS;
    
    // Initialize contract runtime
    this.contract = createContract({
      address: contractAddress,
      wallet: wallet,
      contractModule: Contract
    });
  }
  
  async createProposal(title: string, description: string, duration: number) {
    // Call actual contract
    const result = await this.contract.callCircuit('createProposal', {
      title,
      description,
      durationBlocks: duration
    });
    
    return result.proposalId;
  }
  
  // ... implement other methods similarly
}
```

### 6. Test on Testnet

```bash
npm run dev
```

Now your DApp will interact with the real deployed contract on Midnight testnet!

## 🔍 Deployment Script Structure

When you have the SDK, create `deploy-real.ts`:

```typescript
import { WalletBuilder } from "@midnight-ntwrk/wallet";
import { deployContract } from "@midnight-ntwrk/midnight-js-contracts";
import { NetworkId, setNetworkId } from "@midnight-ntwrk/midnight-js-network-id";

// Configure testnet
setNetworkId(NetworkId.TestNet);

async function deploy() {
  // 1. Build wallet from seed
  const wallet = await WalletBuilder.build(
    process.env.MIDNIGHT_INDEXER,
    process.env.MIDNIGHT_INDEXER_WS,
    process.env.PROOF_SERVER,
    process.env.MIDNIGHT_RPC,
    process.env.WALLET_SEED,
    // ... other params
  );
  
  // 2. Import compiled contract
  const VotingContract = await import('./compiled/contract/index.cjs');
  
  // 3. Deploy
  const deployed = await deployContract(providers, {
    contract: new VotingContract.Contract({}),
    privateStateId: "votingState",
    initialPrivateState: {}
  });
  
  console.log("Deployed at:", deployed.contractAddress);
}
```

## 📚 Resources

- **Midnight Docs**: https://docs.midnight.network
- **GitHub**: https://github.com/midnight-ntwrk
- **Discord**: Join Midnight community for deployment SDK updates
- **Faucet**: https://midnight.network/test-faucet

## 🎓 Learning Path

While waiting for deployment SDK:

1. **Test Mock Implementation**
   - Verify all UI flows work
   - Test edge cases
   - Refine user experience

2. **Review Contract Logic**
   - Check `src/contract/voting.compact`
   - Understand ZK circuits
   - Plan any modifications

3. **Prepare for Integration**
   - Study Midnight SDK docs
   - Review contract runtime API
   - Plan state management

4. **Get Familiar with Testnet**
   - Set up Lace wallet
   - Request test tokens
   - Monitor network status

## 💡 Quick Start (Right Now)

```bash
# 1. Run the mock implementation
npm run dev

# 2. Open browser to http://localhost:5173

# 3. Connect Lace wallet

# 4. Test features:
#    - Create a proposal
#    - Vote on it
#    - See tallies update
#    - Try voting twice (should fail)

# 5. Enjoy! The contract is ready, just waiting for deployment SDK 🚀
```

---

**Note**: This guide will be updated as soon as the Midnight deployment SDK is released. The compiled contract in `compiled/` is production-ready and waiting!
