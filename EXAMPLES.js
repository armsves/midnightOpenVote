// Example interactions with deployed contract
// Use these in your browser console or as test scripts

// 1. CREATE A PROPOSAL
// Duration: 100 blocks ≈ 33 minutes (assuming 20 sec/block)
const proposalId = await votingService.createProposal(
  "Should we implement quadratic voting?",
  "Quadratic voting gives more voting power to those who care strongly about an issue, while preventing whale domination.",
  100 // blocks
);

console.log('Created proposal:', proposalId);

// 2. VOTE ON A PROPOSAL (YAY)
try {
  await votingService.castVote(0, VoteChoice.Yay);
  console.log('✅ Voted Yay with ZK proof!');
} catch (error) {
  console.error('Vote failed:', error.message);
}

// 3. VOTE ON A PROPOSAL (NAY)
try {
  await votingService.castVote(0, VoteChoice.Nay);
  console.log('✅ Voted Nay with ZK proof!');
} catch (error) {
  console.error('Vote failed:', error.message);
}

// 4. CHECK VOTE RESULTS
const tally = await votingService.getVoteTally(0);
console.log('Vote Results:', {
  yay: tally.yayCount,
  nay: tally.nayCount,
  total: tally.totalVotes
});

// 5. GET PROPOSAL DETAILS
const proposal = await votingService.getProposal(0);
console.log('Proposal:', {
  id: proposal.id,
  title: proposal.title,
  description: proposal.description,
  deadline: proposal.deadline,
  active: proposal.active
});

// 6. CHECK IF VOTING IS STILL OPEN
const isOpen = await votingService.isVotingOpen(0);
console.log('Voting open?', isOpen);

// 7. GET TOTAL NUMBER OF PROPOSALS
const total = await votingService.getTotalProposals();
console.log('Total proposals:', total);

// 8. CLOSE A PROPOSAL (only creator, after deadline)
try {
  await votingService.closeProposal(0);
  console.log('✅ Proposal closed');
} catch (error) {
  console.error('Close failed:', error.message);
}

// 9. EXAMPLE: Load all proposals
async function loadAllProposals() {
  const total = await votingService.getTotalProposals();
  
  for (let i = 0; i < total; i++) {
    const proposal = await votingService.getProposal(i);
    const tally = await votingService.getVoteTally(i);
    const isOpen = await votingService.isVotingOpen(i);
    
    console.log(`\nProposal #${i}: ${proposal.title}`);
    console.log(`Status: ${isOpen ? '🟢 Open' : '🔴 Closed'}`);
    console.log(`Votes: 👍 ${tally.yayCount} | 👎 ${tally.nayCount}`);
  }
}

// 10. EXAMPLE: Create multiple proposals for testing
async function createTestProposals() {
  const proposals = [
    {
      title: "Increase governance token supply?",
      description: "Proposal to mint 1M additional governance tokens for ecosystem growth.",
      duration: 50
    },
    {
      title: "Upgrade smart contract to v2?",
      description: "Deploy new contract version with gas optimizations.",
      duration: 100
    },
    {
      title: "Change proposal duration minimum?",
      description: "Set minimum voting period to 200 blocks instead of 1.",
      duration: 75
    }
  ];
  
  for (const p of proposals) {
    const id = await votingService.createProposal(p.title, p.description, p.duration);
    console.log(`✅ Created proposal ${id}: ${p.title}`);
    await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 sec between
  }
}

// 11. EXAMPLE: Simulate voting from multiple accounts
// (You'd need to switch wallets in Lace between each vote)
async function voteOnProposal(proposalId) {
  console.log(`Voting on proposal ${proposalId}...`);
  
  try {
    // Randomly vote yay or nay
    const choice = Math.random() > 0.5 ? VoteChoice.Yay : VoteChoice.Nay;
    await votingService.castVote(proposalId, choice);
    console.log(`✅ Voted ${choice === VoteChoice.Yay ? 'Yay' : 'Nay'}`);
  } catch (error) {
    if (error.message.includes('Already voted')) {
      console.log('ℹ️ Already voted on this proposal');
    } else {
      console.error('❌ Vote failed:', error.message);
    }
  }
}

// 12. EXAMPLE: Monitor proposal status
async function monitorProposal(proposalId, intervalSeconds = 10) {
  console.log(`Monitoring proposal ${proposalId}...`);
  
  setInterval(async () => {
    const tally = await votingService.getVoteTally(proposalId);
    const isOpen = await votingService.isVotingOpen(proposalId);
    
    console.log(`[${new Date().toLocaleTimeString()}] Proposal ${proposalId}:`);
    console.log(`  Status: ${isOpen ? '🟢 Open' : '🔴 Closed'}`);
    console.log(`  Votes: 👍 ${tally.yayCount} | 👎 ${tally.nayCount}`);
  }, intervalSeconds * 1000);
}

// 13. EXAMPLE: Calculate voting statistics
async function getVotingStats(proposalId) {
  const tally = await votingService.getVoteTally(proposalId);
  const total = tally.yayCount + tally.nayCount;
  
  const stats = {
    totalVotes: total,
    yayCount: tally.yayCount,
    nayCount: tally.nayCount,
    yayPercentage: total > 0 ? (tally.yayCount / total * 100).toFixed(1) : 0,
    nayPercentage: total > 0 ? (tally.nayCount / total * 100).toFixed(1) : 0,
    passed: tally.yayCount > tally.nayCount
  };
  
  console.log('Voting Statistics:', stats);
  return stats;
}

// 14. EXAMPLE: Get proposals by status
async function getProposalsByStatus() {
  const total = await votingService.getTotalProposals();
  const open = [];
  const closed = [];
  
  for (let i = 0; i < total; i++) {
    const isOpen = await votingService.isVotingOpen(i);
    const proposal = await votingService.getProposal(i);
    
    if (isOpen) {
      open.push({ id: i, ...proposal });
    } else {
      closed.push({ id: i, ...proposal });
    }
  }
  
  console.log(`📊 Open proposals: ${open.length}`);
  console.log(`📊 Closed proposals: ${closed.length}`);
  
  return { open, closed };
}

// QUICK START COMMANDS
console.log(`
🚀 OpenVote - Quick Commands
============================

Create a proposal:
  await votingService.createProposal("Title", "Description", 100)

Vote Yay:
  await votingService.castVote(0, VoteChoice.Yay)

Vote Nay:
  await votingService.castVote(0, VoteChoice.Nay)

Get results:
  await votingService.getVoteTally(0)

Check if open:
  await votingService.isVotingOpen(0)

Load all proposals:
  await loadAllProposals()

Create test proposals:
  await createTestProposals()

Get voting stats:
  await getVotingStats(0)
`);
