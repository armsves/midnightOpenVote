import { Proposal, VoteTally, VoteChoice } from '../services/VotingService';

interface ProposalCardProps {
  proposal: Proposal;
  tally: VoteTally;
  isOpen: boolean;
  onVote: (proposalId: number, choice: VoteChoice) => Promise<void>;
  isVoting: boolean;
  userAddress: string;
}

function ProposalCard({ 
  proposal, 
  tally, 
  isOpen, 
  onVote, 
  isVoting,
  userAddress 
}: ProposalCardProps) {
  const totalVotes = tally.yayCount + tally.nayCount;
  const yayPercentage = totalVotes > 0 ? (tally.yayCount / totalVotes) * 100 : 0;
  const nayPercentage = totalVotes > 0 ? (tally.nayCount / totalVotes) * 100 : 0;

  const isCreator = proposal.creator.toLowerCase() === userAddress.toLowerCase();

  return (
    <div className="proposal-card">
      <div className="proposal-header">
        <h3>{proposal.title}</h3>
        <span className={`status-badge ${isOpen ? 'status-open' : 'status-closed'}`}>
          {isOpen ? '🟢 Open' : '🔴 Closed'}
        </span>
      </div>

      <p className="proposal-description">{proposal.description}</p>

      <div className="proposal-meta">
        <div>
          <strong>ID:</strong> #{proposal.id}
        </div>
        <div>
          <strong>Creator:</strong> {
            isCreator 
              ? '👤 You' 
              : `${proposal.creator.slice(0, 8)}...${proposal.creator.slice(-6)}`
          }
        </div>
        <div>
          <strong>Deadline:</strong> Block {proposal.deadline}
        </div>
      </div>

      <div className="vote-results">
        <div className="vote-count yay">
          <div className="label">👍 Yay Votes</div>
          <div className="count">{tally.yayCount}</div>
          <div style={{ fontSize: '0.875rem', color: '#888', marginTop: '0.25rem' }}>
            {yayPercentage.toFixed(1)}%
          </div>
        </div>
        <div className="vote-count nay">
          <div className="label">👎 Nay Votes</div>
          <div className="count">{tally.nayCount}</div>
          <div style={{ fontSize: '0.875rem', color: '#888', marginTop: '0.25rem' }}>
            {nayPercentage.toFixed(1)}%
          </div>
        </div>
      </div>

      {totalVotes > 0 && (
        <div className="progress-bar">
          <div 
            className="progress-fill" 
            style={{ width: `${yayPercentage}%` }}
          />
        </div>
      )}

      {isOpen && (
        <div className="vote-actions">
          <button
            className="btn btn-success"
            onClick={() => onVote(proposal.id, VoteChoice.Yay)}
            disabled={isVoting}
          >
            {isVoting ? '⏳ Generating ZK Proof...' : '👍 Vote Yay'}
          </button>
          <button
            className="btn btn-danger"
            onClick={() => onVote(proposal.id, VoteChoice.Nay)}
            disabled={isVoting}
          >
            {isVoting ? '⏳ Generating ZK Proof...' : '👎 Vote Nay'}
          </button>
        </div>
      )}

      {!isOpen && totalVotes === 0 && (
        <div style={{ 
          textAlign: 'center', 
          padding: '1rem', 
          background: '#f9fafb', 
          borderRadius: '8px',
          color: '#666'
        }}>
          No votes were cast on this proposal
        </div>
      )}

      <div style={{ 
        marginTop: '1rem', 
        fontSize: '0.875rem', 
        color: '#888',
        fontStyle: 'italic',
        textAlign: 'center'
      }}>
        🔐 Individual votes are private via ZK proofs
      </div>
    </div>
  );
}

export default ProposalCard;
