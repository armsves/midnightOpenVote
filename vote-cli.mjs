#!/usr/bin/env node

/**
 * OpenVote CLI - Test contract interactions with real wallet
 * 
 * Usage:
 *   WALLET_SEED="your seed phrase" node vote-cli.cjs
 */

import { WalletBuilder } from "@midnight-ntwrk/wallet";
import { findDeployedContract } from "@midnight-ntwrk/midnight-js-contracts";
import {
  NetworkId,
  setNetworkId,
  getZswapNetworkId,
  getLedgerNetworkId,
} from "@midnight-ntwrk/midnight-js-network-id";
import { createBalancedTx } from "@midnight-ntwrk/midnight-js-types";
import { Transaction } from "@midnight-ntwrk/ledger";
import { Transaction as ZswapTransaction } from "@midnight-ntwrk/zswap";
import { levelPrivateStateProvider } from "@midnight-ntwrk/midnight-js-level-private-state-provider";
import { FetchZkConfigProvider } from "@midnight-ntwrk/midnight-js-fetch-zk-config-provider";
import { httpClientProofProvider } from "@midnight-ntwrk/midnight-js-http-client-proof-provider";
import { indexerPublicDataProvider } from "@midnight-ntwrk/midnight-js-indexer-public-data-provider";
import * as readline from "readline/promises";
import { WebSocket } from "ws";
import * as fs from "fs";
import * as path from "path";
import * as Rx from "rxjs";

// Fix WebSocket for Node.js environment
globalThis.WebSocket = WebSocket;

// Configure for Midnight Testnet
setNetworkId(NetworkId.TestNet);

// Network configuration
const INDEXER_URI = "https://indexer.testnet-02.midnight.network/api/v1/graphql";
const INDEXER_WS_URI = "wss://indexer.testnet-02.midnight.network/api/v1/graphql";
const PROOF_SERVER = "http://127.0.0.1:6300"; // Local proof server
const NODE_URI = "https://rpc.testnet-02.midnight.network";
const CONTRACT_ADDRESS = "0200e17f9341ac24e37012a0bfb476aa7dd02bd7c4b4c8f96d923702298e07e4fde9";

// ANSI colors
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(emoji, message, color = colors.reset) {
  console.log(`${color}${emoji} ${message}${colors.reset}`);
}

async function main() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log('\n' + colors.bright + '='.repeat(60) + colors.reset);
  console.log(colors.bright + '   🗳️  OpenVote CLI' + colors.reset);
  console.log(colors.bright + '='.repeat(60) + colors.reset + '\n');

  try {
    // Check wallet seed
    const walletSeed = process.env.WALLET_SEED;
    if (!walletSeed) {
      console.error(`${colors.red}❌ WALLET_SEED environment variable not set!${colors.reset}`);
      console.error(`\nUsage: WALLET_SEED="your seed phrase" node vote-cli.cjs\n`);
      process.exit(1);
    }

    log('🌙', 'Connecting to Midnight network...', colors.cyan);
    log('📍', `Contract: ${CONTRACT_ADDRESS}`, colors.blue);

    // Build wallet
    log('🔨', 'Building wallet...', colors.cyan);
    const wallet = await WalletBuilder.buildFromSeed(
      INDEXER_URI,
      INDEXER_WS_URI,
      PROOF_SERVER,
      NODE_URI,
      walletSeed,
      getZswapNetworkId(),
      "info"
    );

    log('▶️ ', 'Starting wallet...', colors.cyan);
    wallet.start();

    // Try to get initial wallet state without waiting for full sync
    log('⏳', 'Getting wallet state...', colors.yellow);
    
    try {
      // Try with timeout - if network is slow, we'll catch it
      const walletStatePromise = Rx.firstValueFrom(
        wallet.state().pipe(
          Rx.timeout(30000), // 30 second timeout
          Rx.take(1) // Just take first emission, don't wait for sync
        )
      );
      
      const initialState = await walletStatePromise;
      log('✅', `Wallet state retrieved: ${initialState.address}`, colors.green);
      
      // Optional: Try to sync in background but don't block
      log('ℹ️ ', 'Note: Wallet may still be syncing with network in background', colors.blue);
    } catch (error) {
      log('⚠️', `Could not get wallet state: ${error.message}`, colors.yellow);
      log('💡', 'This might mean the network endpoints are unreachable', colors.blue);
      throw error;
    }

    // Load contract
    const contractPath = path.join(process.cwd(), 'compiled/contract/index.cjs');
    if (!fs.existsSync(contractPath)) {
      throw new Error(`Contract not found at: ${contractPath}`);
    }

    const ContractModule = await import('file://' + contractPath);
    const contractInstance = new ContractModule.Contract({});
    const { VoteChoice, ledger } = ContractModule;

    log('✅', 'Contract loaded', colors.green);

    // Get wallet state
    const walletState = await Rx.firstValueFrom(wallet.state());
    log('📋', `Address: ${walletState.address}`, colors.blue);

    // Create wallet provider
    const walletProvider = {
      coinPublicKey: walletState.coinPublicKey,
      encryptionPublicKey: walletState.encryptionPublicKey,
      balanceTx(tx, newCoins) {
        return wallet
          .balanceTransaction(
            ZswapTransaction.deserialize(
              tx.serialize(getLedgerNetworkId()),
              getZswapNetworkId()
            ),
            newCoins
          )
          .then((tx) => wallet.proveTransaction(tx))
          .then((zswapTx) =>
            Transaction.deserialize(
              zswapTx.serialize(getZswapNetworkId()),
              getLedgerNetworkId()
            )
          )
          .then(createBalancedTx);
      },
      submitTx(tx) {
        return wallet.submitTransaction(tx);
      },
    };

    // Configure providers
    const providers = {
      privateStateProvider: levelPrivateStateProvider({
        privateStateStoreName: 'openvote-cli-private-state',
      }),
      zkConfigProvider: new FetchZkConfigProvider(
        'http://localhost:3000',
        fetch
      ),
      proofProvider: httpClientProofProvider(PROOF_SERVER),
      publicDataProvider: indexerPublicDataProvider(INDEXER_URI, INDEXER_WS_URI),
      walletProvider,
      midnightProvider: {
        submitTx: (tx) => wallet.submitTransaction(tx),
      },
    };

    // Create deployed contract interface
    log('🔗', 'Creating contract interface...', colors.cyan);
    
    // Import the needed functions from midnight-js-contracts
    const { createCircuitCallTxInterface } = await import('@midnight-ntwrk/midnight-js-contracts');
    
    // Create the callTx interface directly
    // Note: Using null for privateStateId since this is a public contract
    const callTx = createCircuitCallTxInterface(
      providers,
      contractInstance,
      CONTRACT_ADDRESS,
      null,  // no private state needed for public voting contract
      {}  // initial private state
    );

    // Create deployed contract object manually
    const deployed = {
      callTx
    };

    log('✅', 'Contract interface ready!', colors.green);
    console.log('');

    // Main menu loop
    let running = true;
    while (running) {
      console.log(colors.cyan + '━'.repeat(60) + colors.reset);
      console.log(colors.bright + '   MENU' + colors.reset);
      console.log(colors.cyan + '━'.repeat(60) + colors.reset);
      console.log('1. Create Proposal');
      console.log('2. Cast Vote');
      console.log('3. Query Contract State');
      console.log('4. Exit');
      console.log('');

      const choice = await rl.question('Your choice: ');

      switch (choice.trim()) {
        case '1':
          console.log('\n' + colors.bright + '📝 Create Proposal' + colors.reset);
          try {
            const title = await rl.question('Proposal title: ');
            const description = await rl.question('Description: ');
            const duration = await rl.question('Duration (blocks): ');

            log('⚙️', 'Submitting transaction...', colors.yellow);
            const tx = await deployed.callTx.createProposal(
              title,
              description,
              BigInt(duration)
            );

            log('✅', 'Proposal created!', colors.green);
            console.log(`   TX ID: ${tx.public.txId || tx.public.txHash}`);
            console.log(`   Block: ${tx.public.blockHeight}`);
            console.log('');
          } catch (error) {
            log('❌', `Failed: ${error.message}`, colors.red);
            console.log('');
          }
          break;

        case '2':
          console.log('\n' + colors.bright + '🗳️  Cast Vote' + colors.reset);
          try {
            const proposalId = await rl.question('Proposal ID: ');
            const voteInput = await rl.question('Vote (y/n): ');
            
            const vote = voteInput.toLowerCase() === 'y' ? VoteChoice.Yay : VoteChoice.Nay;

            log('⚙️', 'Submitting vote...', colors.yellow);
            const tx = await deployed.callTx.castVote(
              BigInt(proposalId),
              vote
            );

            log('✅', 'Vote cast!', colors.green);
            console.log(`   TX ID: ${tx.public.txId || tx.public.txHash}`);
            console.log(`   Block: ${tx.public.blockHeight}`);
            console.log('');
          } catch (error) {
            log('❌', `Failed: ${error.message}`, colors.red);
            console.log('');
          }
          break;

        case '3':
          console.log('\n' + colors.bright + '📊 Query Contract State' + colors.reset);
          try {
            log('🔍', 'Querying blockchain...', colors.yellow);
            const state = await providers.publicDataProvider.queryContractState(
              CONTRACT_ADDRESS
            );
            
            if (state) {
              const ledgerState = ledger(state.data);
              console.log('\n📋 Ledger State:');
              console.log(JSON.stringify(ledgerState, (key, value) =>
                typeof value === 'bigint' ? value.toString() : value
              , 2));
              console.log('');
            } else {
              log('⚠️', 'No state found', colors.yellow);
              console.log('');
            }
          } catch (error) {
            log('❌', `Failed: ${error.message}`, colors.red);
            console.log('');
          }
          break;

        case '4':
          running = false;
          console.log('\n' + colors.green + '👋 Goodbye!' + colors.reset + '\n');
          break;

        default:
          log('❌', 'Invalid choice. Please enter 1, 2, 3, or 4.', colors.red);
          console.log('');
      }
    }

    // Clean up
    await wallet.close();
  } catch (error) {
    console.error(`\n${colors.red}❌ Error: ${error.message}${colors.reset}\n`);
    if (error.stack) {
      console.error(error.stack);
    }
    process.exit(1);
  } finally {
    rl.close();
  }
}

main().catch(console.error);
