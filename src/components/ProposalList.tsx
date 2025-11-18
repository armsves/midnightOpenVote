import { useState, useEffect } from 'react';
import { VotingService, Proposal, VoteTally, VoteChoice } from '../services/VotingServiceSimple';
import ProposalCard from './ProposalCard';

interface ProposalListProps {
  votingService: VotingService;
  userAddress: string;
}

interface ProposalWithTally {
  proposal: Proposal;
  tally: VoteTally;
  isOpen: boolean;
}

function ProposalList({ votingService, userAddress }: ProposalListProps) {
  const [proposals, setProposals] = useState<ProposalWithTally[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [votingProposal, setVotingProposal] = useState<number | null>(null);

  const loadProposals = async () => {
    try {
      setLoading(true);
      setError('');

      const totalProposals = await votingService.getTotalProposals();
      
      if (totalProposals === 0) {
        setProposals([]);
        return;
      }

      const proposalsData: ProposalWithTally[] = [];

      // Load all proposals in reverse order (newest first)
      for (let i = totalProposals - 1; i >= 0; i--) {
        try {
          const [proposal, tally, isOpen] = await Promise.all([
            votingService.getProposal(i),
            votingService.getVoteTally(i),
            votingService.isVotingOpen(i)
          ]);

          proposalsData.push({ proposal, tally, isOpen });
        } catch (err) {
          console.error(`Failed to load proposal ${i}:`, err);
        }
      }

      setProposals(proposalsData);
    } catch (err: any) {
      console.error('Failed to load proposals:', err);
      setError(err.message || 'Failed to load proposals');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProposals();
    
    // Refresh every 30 seconds
    const interval = setInterval(loadProposals, 30000);
    return () => clearInterval(interval);
  }, [votingService]);

  const handleVote = async (proposalId: number, choice: VoteChoice) => {
    try {
      setVotingProposal(proposalId);
      setError('');

      console.log(`Voting ${choice === VoteChoice.Yay ? 'Yay' : 'Nay'} on proposal ${proposalId}`);
      
      await votingService.castVote(proposalId, choice);
      
      // Reload proposals after voting
      await loadProposals();
      
      alert(`✅ Vote cast successfully with ZK proof! Your vote is private.`);
    } catch (err: any) {
      console.error('Vote error:', err);
      alert(`❌ ${err.message || 'Failed to cast vote'}`);
    } finally {
      setVotingProposal(null);
    }
  };

  if (loading) {
    return <div className="loading">⏳ Loading proposals...</div>;
  }

  if (error) {
    return (
      <div className="error">
        {error}
        <button 
          onClick={loadProposals} 
          style={{ marginLeft: '1rem' }}
          className="btn btn-primary"
        >
          Retry
        </button>
      </div>
    );
  }

  if (proposals.length === 0) {
    return (
      <div style={{ textAlign: 'center', color: 'white', padding: '3rem' }}>
        <h3>No proposals yet</h3>
        <p style={{ marginTop: '1rem', opacity: 0.8 }}>
          Be the first to create a proposal!
        </p>
      </div>
    );
  }

  return (
    <div className="proposals-list">
      <h2 style={{ color: 'white', marginBottom: '1.5rem' }}>
        📋 All Proposals ({proposals.length})
      </h2>
      
      {proposals.map(({ proposal, tally, isOpen }) => (
        <ProposalCard
          key={proposal.id}
          proposal={proposal}
          tally={tally}
          isOpen={isOpen}
          onVote={handleVote}
          isVoting={votingProposal === proposal.id}
          userAddress={userAddress}
        />
      ))}
    </div>
  );
}

export default ProposalList;
