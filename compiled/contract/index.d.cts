import type * as __compactRuntime from '@midnight-ntwrk/compact-runtime';

export enum VoteChoice { Yay = 0, Nay = 1 }

export type Proposal = { id: bigint;
                         title: string;
                         description: string;
                         creator: { bytes: Uint8Array };
                         deadline: bigint;
                         active: boolean
                       };

export type VoteTally = { proposalId: bigint;
                          yayCount: bigint;
                          nayCount: bigint;
                          totalVotes: bigint
                        };

export type Witnesses<T> = {
}

export type ImpureCircuits<T> = {
  createProposal(context: __compactRuntime.CircuitContext<T>,
                 title_0: string,
                 description_0: string,
                 durationBlocks_0: bigint): __compactRuntime.CircuitResults<T, bigint>;
  castVote(context: __compactRuntime.CircuitContext<T>,
           proposalId_0: bigint,
           choice_0: VoteChoice): __compactRuntime.CircuitResults<T, []>;
  closeProposal(context: __compactRuntime.CircuitContext<T>,
                proposalId_0: bigint): __compactRuntime.CircuitResults<T, []>;
  getProposal(context: __compactRuntime.CircuitContext<T>, proposalId_0: bigint): __compactRuntime.CircuitResults<T, Proposal>;
  getVoteTally(context: __compactRuntime.CircuitContext<T>, proposalId_0: bigint): __compactRuntime.CircuitResults<T, VoteTally>;
  getTotalProposals(context: __compactRuntime.CircuitContext<T>): __compactRuntime.CircuitResults<T, bigint>;
  isVotingOpen(context: __compactRuntime.CircuitContext<T>, proposalId_0: bigint): __compactRuntime.CircuitResults<T, boolean>;
}

export type PureCircuits = {
}

export type Circuits<T> = {
  createProposal(context: __compactRuntime.CircuitContext<T>,
                 title_0: string,
                 description_0: string,
                 durationBlocks_0: bigint): __compactRuntime.CircuitResults<T, bigint>;
  castVote(context: __compactRuntime.CircuitContext<T>,
           proposalId_0: bigint,
           choice_0: VoteChoice): __compactRuntime.CircuitResults<T, []>;
  closeProposal(context: __compactRuntime.CircuitContext<T>,
                proposalId_0: bigint): __compactRuntime.CircuitResults<T, []>;
  getProposal(context: __compactRuntime.CircuitContext<T>, proposalId_0: bigint): __compactRuntime.CircuitResults<T, Proposal>;
  getVoteTally(context: __compactRuntime.CircuitContext<T>, proposalId_0: bigint): __compactRuntime.CircuitResults<T, VoteTally>;
  getTotalProposals(context: __compactRuntime.CircuitContext<T>): __compactRuntime.CircuitResults<T, bigint>;
  isVotingOpen(context: __compactRuntime.CircuitContext<T>, proposalId_0: bigint): __compactRuntime.CircuitResults<T, boolean>;
}

export type Ledger = {
  proposals: {
    isEmpty(): boolean;
    size(): bigint;
    member(key_0: bigint): boolean;
    lookup(key_0: bigint): Proposal;
    [Symbol.iterator](): Iterator<[bigint, Proposal]>
  };
  readonly proposalCount: bigint;
  voteTallies: {
    isEmpty(): boolean;
    size(): bigint;
    member(key_0: bigint): boolean;
    lookup(key_0: bigint): VoteTally;
    [Symbol.iterator](): Iterator<[bigint, VoteTally]>
  };
  hasVoted: {
    isEmpty(): boolean;
    size(): bigint;
    member(key_0: bigint): boolean;
    lookup(key_0: bigint): boolean;
    [Symbol.iterator](): Iterator<[bigint, boolean]>
  };
}

export type ContractReferenceLocations = any;

export declare const contractReferenceLocations : ContractReferenceLocations;

export declare class Contract<T, W extends Witnesses<T> = Witnesses<T>> {
  witnesses: W;
  circuits: Circuits<T>;
  impureCircuits: ImpureCircuits<T>;
  constructor(witnesses: W);
  initialState(context: __compactRuntime.ConstructorContext<T>): __compactRuntime.ConstructorResult<T>;
}

export declare function ledger(state: __compactRuntime.StateValue): Ledger;
export declare const pureCircuits: PureCircuits;
