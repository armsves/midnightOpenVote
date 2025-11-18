# 🚀 OpenVote Quick Reference

## Essential Commands

### Setup
```bash
npm install                    # Install dependencies
docker-compose up -d          # Start proof server
cp .env.example .env          # Configure environment
```

### Development
```bash
npm run build:contract        # Compile Compact contract
npm run build:bindings        # Generate TypeScript types
npm run build                 # Full build
npm run deploy                # Deploy to testnet
npm run dev                   # Start dev server
```

### Verification
```bash
docker ps                     # Check proof server
curl http://localhost:6300/health  # Verify proof server
```

## Contract Interface

### Create Proposal
```typescript
const proposalId = await votingService.createProposal(
  "Proposal Title",
  "Detailed description of what's being voted on",
  100  // duration in blocks (~20 sec per block)
);
```

### Vote
```typescript
// Vote Yay
await votingService.castVote(proposalId, VoteChoice.Yay);

// Vote Nay  
await votingService.castVote(proposalId, VoteChoice.Nay);
```

### Query Results
```typescript
// Get vote tally
const tally = await votingService.getVoteTally(proposalId);
console.log(`Yay: ${tally.yayCount}, Nay: ${tally.nayCount}`);

// Check if voting is open
const isOpen = await votingService.isVotingOpen(proposalId);

// Get proposal details
const proposal = await votingService.getProposal(proposalId);

// Get total proposals
const total = await votingService.getTotalProposals();
```

## File Structure

```
OpenVote/
├── src/
│   ├── contract/
│   │   └── voting.compact           # Smart contract (ZK circuits)
│   ├── services/
│   │   └── VotingService.ts         # Contract interaction layer
│   ├── components/
│   │   ├── CreateProposal.tsx       # Proposal creation form
│   │   ├── ProposalList.tsx         # Display all proposals
│   │   └── ProposalCard.tsx         # Single proposal view
│   ├── App.tsx                      # Main app + wallet connection
│   ├── main.tsx                     # React entry point
│   └── deploy.ts                    # Deployment script
├── docker-compose.yml               # Proof server config
├── package.json                     # Dependencies
├── vite.config.ts                   # Build config
├── tsconfig.json                    # TypeScript config
├── README.md                        # Main documentation
├── SETUP.md                         # Setup instructions
├── TECHNICAL.md                     # Technical deep dive
├── PITCH.md                         # Hackathon pitch
└── EXAMPLES.js                      # Usage examples
```

## Environment Variables

### Required
```bash
DEPLOYER_PRIVATE_KEY=<your_lace_wallet_key>
```

### Optional (defaults work)
```bash
MIDNIGHT_RPC=wss://rpc.testnet-02.midnight.network
PROOF_SERVER=http://localhost:6300
VITE_CONTRACT_ADDRESS=<set_after_deployment>
```

## Midnight Network Details

- **Testnet RPC**: wss://rpc.testnet-02.midnight.network
- **Faucet**: https://faucet.midnight.network
- **Explorer**: https://explorer.testnet.midnight.network
- **Docs**: https://docs.midnight.network
- **Block Time**: ~20 seconds

## Key Concepts

### Public State (Visible)
- Proposal details
- Vote counts (tallies)
- Deadlines
- Total proposals

### Private State (ZK Protected)
- Who voted on what
- Individual vote choices
- Voter addresses

### ZK Proof Flow
1. User clicks vote button
2. Browser generates ZK proof (~10-30 sec)
3. Proof proves: "I haven't voted yet" without revealing identity
4. Midnight validates proof
5. Tally increments publicly
6. Individual vote remains private

## Timing

- **Proof Generation**: 10-30 seconds (first time slower)
- **Block Confirmation**: ~20 seconds
- **Total Vote Time**: 30-50 seconds
- **Proposal Duration**: Configure in blocks (100 blocks ≈ 33 min)

## Wallet Setup

1. Install Lace wallet extension
2. Create or import wallet
3. Switch to Midnight testnet
4. Get testnet tokens from faucet
5. Connect to OpenVote dApp

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Proof server not responding | `docker-compose restart` |
| Transaction failed | Get more testnet tokens |
| "Already voted" error | Expected! One vote per wallet |
| Lace not found | Install Lace extension and refresh |
| Slow proof generation | Normal for ZK! Wait 10-30 sec |

## Testing Checklist

- [ ] Proof server running
- [ ] Wallet connected
- [ ] Create proposal succeeds
- [ ] Vote Yay works
- [ ] Vote Nay works
- [ ] Cannot vote twice
- [ ] Tallies update correctly
- [ ] Closed proposals show correctly

## Security Notes

### What's Private (ZK Protected)
✅ Your vote choice (until tallied)
✅ Your wallet address (in voting record)
✅ Vote history per wallet

### What's Public
🔓 Vote tallies (intentional)
🔓 Proposal details
🔓 Transaction timing
🔓 Total number of voters

## Performance Tips

1. **First Vote**: Allow 30+ seconds for proof generation
2. **Subsequent Votes**: Usually faster (~10-15 sec)
3. **Browser**: Chrome/Brave recommended
4. **Network**: Stable internet required for proof server

## Common Patterns

### Create Multiple Proposals
```typescript
const proposals = [
  { title: "Prop 1", desc: "...", duration: 100 },
  { title: "Prop 2", desc: "...", duration: 150 },
];

for (const p of proposals) {
  await votingService.createProposal(p.title, p.desc, p.duration);
}
```

### Load All Results
```typescript
const total = await votingService.getTotalProposals();
for (let i = 0; i < total; i++) {
  const tally = await votingService.getVoteTally(i);
  console.log(`Proposal ${i}: Yay ${tally.yayCount}, Nay ${tally.nayCount}`);
}
```

### Monitor Voting
```typescript
setInterval(async () => {
  const tally = await votingService.getVoteTally(proposalId);
  console.log(`Current: ${tally.yayCount} yay, ${tally.nayCount} nay`);
}, 10000); // Every 10 seconds
```

## Resources

- 📖 [README.md](README.md) - Overview and setup
- 🔧 [SETUP.md](SETUP.md) - Step-by-step setup
- 🔬 [TECHNICAL.md](TECHNICAL.md) - How ZK works
- 🎤 [PITCH.md](PITCH.md) - Hackathon presentation
- 💻 [EXAMPLES.js](EXAMPLES.js) - Code examples

## Support

**Need help?**
1. Check SETUP.md for common issues
2. Verify proof server is running
3. Check Midnight documentation
4. Ensure wallet has testnet tokens

## License

MIT - Free to use, modify, and learn from!

---

**Ready to vote privately? Start here:**
```bash
npm install && docker-compose up -d && npm run dev
```

**🎉 Happy private voting!**
