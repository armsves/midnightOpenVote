import { useState } from 'react';
import { VotingService } from '../services/VotingServiceSimple';

interface CreateProposalProps {
  votingService: VotingService;
}

function CreateProposal({ votingService }: CreateProposalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState('100');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      if (!title.trim() || !description.trim()) {
        throw new Error('Title and description are required');
      }

      const durationBlocks = parseInt(duration);
      if (isNaN(durationBlocks) || durationBlocks <= 0) {
        throw new Error('Duration must be a positive number');
      }

      const proposalId = await votingService.createProposal(
        title.trim(),
        description.trim(),
        durationBlocks
      );

      setSuccess(`✅ Proposal created successfully! ID: ${proposalId}`);
      setTitle('');
      setDescription('');
      setDuration('100');

      // Refresh page after 2 seconds
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (err: any) {
      console.error('Create proposal error:', err);
      setError(err.message || 'Failed to create proposal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-proposal">
      <h2>📝 Create New Proposal</h2>
      
      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="title">Proposal Title</label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Should we upgrade the protocol?"
            maxLength={100}
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Provide details about the proposal..."
            maxLength={500}
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label htmlFor="duration">
            Voting Duration (blocks)
            <small style={{ marginLeft: '0.5rem', color: '#888' }}>
              ~{Math.round(parseInt(duration || '0') * 20 / 60)} minutes
            </small>
          </label>
          <input
            id="duration"
            type="number"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            placeholder="100"
            min="1"
            disabled={loading}
          />
        </div>

        <button 
          type="submit" 
          className="btn btn-primary"
          disabled={loading}
        >
          {loading ? '⏳ Creating...' : '🚀 Create Proposal'}
        </button>
      </form>
    </div>
  );
}

export default CreateProposal;
