import type { Wallet } from '@midnight-ntwrk/wallet-api';
import { firstValueFrom, filter } from 'rxjs';

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS;
const INDEXER_URI = import.meta.env.VITE_INDEXER_URI || 'https://indexer.testnet-02.midnight.network/api/v1/graphql';
const INDEXER_WS_URI = import.meta.env.VITE_INDEXER_WS_URI || 'wss://indexer.testnet-02.midnight.network/api/v1/graphql';
const PROOF_SERVER = import.meta.env.VITE_PROOF_SERVER || 'http://localhost:6300';
const PRIVATE_STATE_KEY = 'openvote-private-state';

// Will be loaded dynamically
let Contract: any;
let ledger: any;
let contractModuleLoaded = false;

export interface Proposal {
  id: number;
  title: string;
  description: string;
  creator: string;
  deadline: number;
  active: boolean;
}

export interface VoteTally {
  proposalId: number;
  yayCount: number;
  nayCount: number;
  totalVotes: number;
}

export enum VoteChoice {
  Yay = 0,
  Nay = 1
}

/**
 * VotingService - Interface to the deployed voting smart contract
 * 
 * Contract deployed at: 020036f9aa88b93ca7a0ef5b13eb44061c3a38ecd75d36fe23f47abfe93a80e27a5f
 * 
 * This service interacts with the deployed Midnight smart contract.
 * All data is stored on-chain with ZK privacy guarantees.
 */
export class VotingService {
  private wallet: Wallet;
  private userAddress: string = '';
  private providers: any = null;
  private contractInstance: any = null;
  private privateStateKey = PRIVATE_STATE_KEY;
  private initPromise: Promise<void>;

  constructor(wallet: Wallet) {
    this.wallet = wallet;
    console.log('🚀 VotingService initializing - connecting to blockchain');
    console.log('📍 Contract Address:', CONTRACT_ADDRESS);
    console.log('🔗 Indexer:', INDEXER_URI);
    console.log('⚡ Proof Server:', PROOF_SERVER);
    
    this.initPromise = this.initializeContract();
  }

  private async initializeContract(): Promise<void> {
    try {
      // 1. Load contract module
      if (!contractModuleLoaded) {
        const contractPath = '/compiled/contract/index.cjs';
        console.log('📦 Fetching contract...');
        
        const response = await fetch(contractPath);
        if (!response.ok) {
          throw new Error(`Failed to fetch contract: ${response.statusText}`);
        }
        
        const contractCode = await response.text();
        const moduleExports: any = {};
        const moduleObj = { exports: moduleExports };
        
        const executeContract = new Function('module', 'exports', 'require', contractCode);
        // @ts-ignore
        executeContract(moduleObj, moduleExports, globalThis.require);
        
        const contractModule = moduleObj.exports;
        Contract = contractModule.Contract;
        ledger = contractModule.ledger;
        contractModuleLoaded = true;
        
        console.log('✅ Contract module loaded');
      }

      // 2. Get wallet state and wait for sync
      // @ts-ignore
      const stateResult = this.wallet.state();
      let walletState: any;
      
      if (stateResult && typeof stateResult.pipe === 'function') {
        console.log('⏳ Waiting for wallet sync...');
        try {
          walletState = await firstValueFrom(
            stateResult.pipe(filter((s: any) => s?.syncProgress?.synced === true))
          );
          console.log('✅ Wallet synced');
        } catch (e) {
          console.warn('Using first wallet state:', e);
          walletState = await firstValueFrom(stateResult);
        }
      } else {
        walletState = await stateResult;
      }

      // 3. Set up Midnight.js providers for REAL blockchain interaction
      const providers = {
        privateStateProvider: levelPrivateStateProvider({
          privateStateStoreName: PRIVATE_STATE_KEY,
        }),
        zkConfigProvider: new FetchZkConfigProvider(
          window.location.origin,
          fetch.bind(window)
        ),
        proofProvider: httpClientProofProvider(PROOF_SERVER),
        publicDataProvider: indexerPublicDataProvider(INDEXER_URI, INDEXER_WS_URI),
        walletProvider: {
          coinPublicKey: walletState.coinPublicKey,
          encryptionPublicKey: walletState.encryptionPublicKey,
          balanceTx: async (tx: UnbalancedTransaction, newCoins: CoinInfo[]): Promise<BalancedTransaction> => {
            return this.wallet
              .balanceAndProveTransaction(
                ZswapTransaction.deserialize(tx.serialize(getLedgerNetworkId()), getZswapNetworkId()),
                newCoins,
              )
              .then((zswapTx) => Transaction.deserialize(zswapTx.serialize(getZswapNetworkId()), getLedgerNetworkId()))
              .then(createBalancedTx);
          },
        },
        midnightProvider: {
          submitTx: async (tx: BalancedTransaction): Promise<TransactionId> => {
            return this.wallet.submitTransaction(tx);
          },
        },
      };

      // 4. Get or create private state
      const existingPrivateState = await providers.privateStateProvider.get(PRIVATE_STATE_KEY);
      const initialPrivateState = existingPrivateState ?? {};

      // 5. Set up providers and contract for manual transaction submission
      console.log('🔗 Setting up contract interface...');
      console.log('📍 Contract address:', CONTRACT_ADDRESS);
      
      this.providers = providers;
      this.contractInstance = new Contract({});
      
      console.log('✅ Ready to submit transactions!');
    } catch (error) {
      console.error('❌ Failed to initialize:', error);
      throw error;
    }
  }

  private async ensureInitialized(): Promise<void> {
    await this.initPromise;
    if (!this.contractInstance || !this.providers) {
      throw new Error('Contract not initialized');
    }
  }

  setUserAddress(address: string) {
    this.userAddress = address;
  }

  async createProposal(title: string, description: string, durationBlocks: number): Promise<number> {
    await this.ensureInitialized();
    console.log('📝 Creating proposal on BLOCKCHAIN:', { title, description, durationBlocks });
    
    try {
      // Get current private state
      const existingPrivateState = await this.providers.privateStateProvider.get(this.privateStateKey);
      
      // Submit circuit call directly to blockchain
      console.log('⚙️ Submitting circuit call to blockchain...');
      const txData = await submitCallTx(
        this.providers,
        {
          contract: this.contractInstance,
          contractAddress: CONTRACT_ADDRESS!,
          circuitId: 'createProposal',
          args: [title, description, BigInt(durationBlocks)],
          privateStateId: this.privateStateKey,
          initialPrivateState: existingPrivateState ?? {},
        }
      );
      
      console.log('✅ Proposal created on blockchain!');
      console.log('📄 TX Hash:', txData.public.txHash);
      console.log('📦 Block:', txData.public.blockHeight);
      
      return 0; // TODO: Extract proposal ID from result
    } catch (error) {
      console.error('❌ Failed to create proposal on blockchain:', error);
      throw error;
    }
  }

  async castVote(proposalId: number, choice: VoteChoice): Promise<boolean> {
    await this.ensureInitialized();
    console.log('🗳️  Casting vote on BLOCKCHAIN:', { proposalId, choice });
    
    try {
      // @ts-ignore
      const txData = await this.deployedContract.callTx.castVote(
        BigInt(proposalId),
        choice
      );
      
      console.log('✅ Vote cast on blockchain!');
      console.log('📄 TX Hash:', txData.public.txHash);
      return true;
    } catch (error) {
      console.error('❌ Failed to cast vote:', error);
      throw error;
    }
  }

  async getProposal(proposalId: number): Promise<Proposal> {
    await this.ensureInitialized();
    // TODO: Query from blockchain ledger state
    throw new Error('getProposal: Need to implement blockchain state query');
  }

  async getVoteTally(proposalId: number): Promise<VoteTally> {
    await this.ensureInitialized();
    // TODO: Query from blockchain ledger state
    throw new Error('getVoteTally: Need to implement blockchain state query');
  }

  async getTotalProposals(): Promise<number> {
    await this.ensureInitialized();
    // TODO: Query from blockchain ledger state
    return 0;
  }

  async isVotingOpen(proposalId: number): Promise<boolean> {
    await this.ensureInitialized();
    // TODO: Query from blockchain ledger state
    return true;
  }

  async closeProposal(proposalId: number): Promise<boolean> {
    await this.ensureInitialized();
    console.log('🔒 Closing proposal on BLOCKCHAIN:', proposalId);
    
    try {
      // @ts-ignore
      const txData = await this.deployedContract.callTx.closeProposal(
        BigInt(proposalId)
      );
      
      console.log('✅ Proposal closed on blockchain!');
      console.log('📄 TX Hash:', txData.public.txHash);
      return true;
    } catch (error) {
      console.error('❌ Failed to close proposal:', error);
      throw error;
    }
  }

  async hasVoted(proposalId: number): Promise<boolean> {
    // Private check - would use ZK proof to verify without revealing identity
    // For now, iterate through proposals and check if we can vote
    try {
      await this.isVotingOpen(proposalId);
      return false; // If no error, haven't voted yet
    } catch {
      return true; // If error, assume already voted
    }
  }

  async getAllProposals(): Promise<Proposal[]> {
    // TODO: Query all proposals from contract state
    // Get total count, then query each proposal
    const total = await this.getTotalProposals();
    const proposals: Proposal[] = [];
    
    for (let i = 0; i < total; i++) {
      try {
        const proposal = await this.getProposal(i);
        proposals.push(proposal);
      } catch (error) {
        console.error(`Failed to load proposal ${i}:`, error);
      }
    }
    
    return proposals.sort((a, b) => b.id - a.id);
  }
}
