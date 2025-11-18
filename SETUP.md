# OpenVote Setup Checklist

Follow these steps to get OpenVote running:

## ✅ Prerequisites Checklist

- [ ] Docker installed and running
- [ ] Node.js 18+ installed
- [ ] Lace wallet extension installed in browser
- [ ] Midnight testnet tokens in wallet

## 🚀 Setup Steps

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Proof Server
```bash
docker-compose up -d
```

**Verify:**
```bash
curl http://localhost:6300/health
```
Should return `{"status":"ok"}`

### 3. Configure Environment
```bash
cp .env.example .env
```

Edit `.env` file:
- Set `DEPLOYER_PRIVATE_KEY` from Lace wallet
- Keep other defaults

### 4. Get Testnet Tokens
1. Open Lace wallet
2. Copy your wallet address
3. Visit https://faucet.midnight.network
4. Request tokens
5. Wait for confirmation

### 5. Compile Contract
```bash
npm run build:contract
```

**Expected output:**
- `dist/contract/voting.json` created
- No compilation errors

### 6. Generate TypeScript Bindings
```bash
npm run build:bindings
```

**Expected output:**
- `src/generated/` folder created
- TypeScript types generated

### 7. Deploy to Testnet
```bash
npm run deploy
```

**Expected output:**
```
🚀 Deploying OpenVote to Midnight Testnet...
✅ Contract loaded
✅ Providers initialized
✅ Contract deployed!
📋 Contract Address: mid1...
```

**Important:** Copy the contract address!

### 8. Update Frontend Config
Edit `.env` and add:
```
VITE_CONTRACT_ADDRESS=<your_contract_address>
```

### 9. Start Frontend
```bash
npm run dev
```

Open http://localhost:3000

### 10. Connect Wallet
1. Click "Connect Lace Wallet"
2. Approve connection in Lace
3. Confirm you see "Connected: 0x..."

### 11. Create Test Proposal
1. Fill in proposal form
2. Set duration to 100 blocks (~33 minutes)
3. Click "Create Proposal"
4. Confirm transaction in Lace

### 12. Cast a Vote
1. Find your proposal
2. Click "Vote Yay" or "Vote Nay"
3. Wait for ZK proof generation (~10-30 seconds)
4. Confirm transaction
5. See tally update!

## 🎉 Success!

You should now see:
- Your proposal listed
- Vote tallies updating
- "Individual votes are private via ZK proofs" message

## 🐛 Common Issues

### Proof server not responding
```bash
docker-compose logs -f midnight-proof-server
```

### Out of gas / Transaction failed
- Get more testnet tokens from faucet
- Wait a few minutes and try again

### "Already voted" error
- This is correct! Each wallet can only vote once
- Try from a different wallet

### Module not found errors
```bash
npm install
```

## 📊 Testing the Privacy

### To verify votes are private:
1. Vote from multiple wallets
2. Check that tallies increase
3. Note that you CANNOT see:
   - Who voted what
   - Individual vote records
   - Wallet addresses associated with votes

### You CAN see:
- Total yay count
- Total nay count
- Proposal details
- When voting opens/closes

This proves the ZK implementation is working! 🔐

## 🎓 Next Steps

- Create more proposals
- Test with friends using different wallets
- Experiment with different voting durations
- Deploy your own instance
- Modify the contract for your use case

---

**Need help?** Check the main README.md or Midnight documentation.
