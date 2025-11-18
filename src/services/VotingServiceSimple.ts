import type { Wallet } from '@midnight-ntwrk/wallet-api';
import { firstValueFrom, filter } from 'rxjs';

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS;

// Will be loaded dynamically
let Contract: any;
let ledger: any;
let compactRuntime: any;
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
 * VotingService - SIMPLE interface to deployed contract
 * Uses wallet's submitTransaction directly without midnight-js-contracts complexity
 */
export class VotingService {
  private wallet: Wallet;
  private userAddress: string = '';
  private contractInstance: any = null;
  private contractState: any = {};
  private privateState: any = {};
  private zswapLocalState: any = null;
  private walletState: any = null;
  private initPromise: Promise<void>;

  constructor(wallet: Wallet) {
    this.wallet = wallet;
    console.log('🚀 VotingService initializing...');
    console.log('📍 Contract Address:', CONTRACT_ADDRESS);
    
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
        
        // Also need compact runtime for QueryContext
        const runtime = await import('@midnight-ntwrk/compact-runtime');
        compactRuntime = runtime;
        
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

      // 3. Get coinPublicKey as Uint8Array
      const coinPublicKeyHex = walletState.coinPublicKeyLegacy;
      const coinPublicKeyBytes = new Uint8Array(
        coinPublicKeyHex.match(/.{1,2}/g)!.map((byte: string) => parseInt(byte, 16))
      );

      // 4. Store coin public key for context
      this.zswapLocalState = {
        coinPublicKey: { bytes: coinPublicKeyBytes }
      };
      
      // Store wallet state for creating transaction contexts
      this.walletState = walletState;

      // 5. Create contract instance
      this.contractInstance = new Contract({});
      
      // 6. Create initial contract state (empty for now since we can't query the blockchain easily)
      this.contractState = {};

      console.log('✅ Ready to submit transactions!');
    } catch (error) {
      console.error('❌ Failed to initialize:', error);
      throw error;
    }
  }

  private async ensureInitialized(): Promise<void> {
    await this.initPromise;
    if (!this.contractInstance) {
      throw new Error('Contract not initialized');
    }
  }

  setUserAddress(address: string) {
    this.userAddress = address;
  }

  async createProposal(title: string, description: string, durationBlocks: number): Promise<number> {
    await this.ensureInitialized();
    console.log('📝 Creating proposal:', { title, description, durationBlocks });
    
    try {
      // Create circuit context with proper structure including QueryContext
      const circuitContext = {
        originalState: this.contractState,
        transactionContext: new compactRuntime.QueryContext(
          this.contractState.data || {},
          CONTRACT_ADDRESS
        ),
        currentZswapLocalState: this.zswapLocalState
      };

      // Execute circuit locally to generate proof
      console.log('⚙️ Executing circuit...');
      const result = this.contractInstance.circuits.createProposal(
        circuitContext,
        title,
        description,
        BigInt(durationBlocks)
      );

      console.log('🔍 Circuit result:', result);

      // Extract the transaction
      if (!result || !result.tx) {
        throw new Error('Circuit did not return a transaction');
      }

      // Submit to blockchain via wallet
      console.log('📤 Submitting to blockchain...');
      const txId = await this.wallet.submitTransaction(result.tx);
      
      console.log('✅ Proposal created on blockchain!');
      console.log('📄 TX ID:', txId);

      // Update local state from context
      this.contractState = result.context.originalState;
      
      return 0; // TODO: Extract proposal ID
    } catch (error) {
      console.error('❌ Failed to create proposal:', error);
      throw error;
    }
  }

  async castVote(proposalId: number, choice: VoteChoice): Promise<boolean> {
    await this.ensureInitialized();
    console.log('🗳️  Casting vote:', { proposalId, choice });
    
    try {
      const circuitContext = {
        originalState: this.contractState,
        transactionContext: new compactRuntime.QueryContext(
          this.contractState.data || {},
          CONTRACT_ADDRESS
        ),
        currentZswapLocalState: this.zswapLocalState
      };

      console.log('⚙️ Executing circuit...');
      const result = this.contractInstance.circuits.castVote(
        circuitContext,
        BigInt(proposalId),
        choice
      );

      if (!result || !result.tx) {
        throw new Error('Circuit did not return a transaction');
      }

      console.log('📤 Submitting to blockchain...');
      const txId = await this.wallet.submitTransaction(result.tx);
      
      console.log('✅ Vote cast on blockchain!');
      console.log('📄 TX ID:', txId);

      this.contractState = result.context.originalState;
      
      return true;
    } catch (error) {
      console.error('❌ Failed to cast vote:', error);
      throw error;
    }
  }

  async closeProposal(proposalId: number): Promise<boolean> {
    await this.ensureInitialized();
    console.log('🔒 Closing proposal:', proposalId);
    
    try {
      const circuitContext = {
        originalState: this.contractState,
        transactionContext: new compactRuntime.QueryContext(
          this.contractState.data || {},
          CONTRACT_ADDRESS
        ),
        currentZswapLocalState: this.zswapLocalState
      };

      const result = this.contractInstance.circuits.closeProposal(
        circuitContext,
        BigInt(proposalId)
      );

      if (!result || !result.tx) {
        throw new Error('Circuit did not return a transaction');
      }

      console.log('📤 Submitting to blockchain...');
      const txId = await this.wallet.submitTransaction(result.tx);
      
      console.log('✅ Proposal closed on blockchain!');
      console.log('📄 TX ID:', txId);

      this.contractState = result.context.originalState;
      
      return true;
    } catch (error) {
      console.error('❌ Failed to close proposal:', error);
      throw error;
    }
  }

  // Read-only methods - these need blockchain state queries
  async getProposal(proposalId: number): Promise<Proposal> {
    await this.ensureInitialized();
    throw new Error('getProposal: Need to implement blockchain state query');
  }

  async getVoteTally(proposalId: number): Promise<VoteTally> {
    await this.ensureInitialized();
    throw new Error('getVoteTally: Need to implement blockchain state query');
  }

  async getTotalProposals(): Promise<number> {
    await this.ensureInitialized();
    return 0;
  }

  async isVotingOpen(proposalId: number): Promise<boolean> {
    await this.ensureInitialized();
    return false;
  }
}
