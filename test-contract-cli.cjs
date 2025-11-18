#!/usr/bin/env node

/**
 * CLI tool to test OpenVote contract interactions
 * 
 * This script loads the compiled contract and tests circuit execution locally
 * to verify the contract logic works as expected.
 * 
 * Usage:
 *   node test-contract-cli.js
 */

const fs = require('fs');
const path = require('path');

// Mock require for contract dependencies
global.require = function(moduleName) {
  if (moduleName === '@midnight-ntwrk/compact-runtime') {
    return require('@midnight-ntwrk/compact-runtime');
  }
  if (moduleName === './version') {
    return { API_VERSION: '2.0.0' };
  }
  if (moduleName === './contract-dependencies') {
    return {};
  }
  return {};
};

// ANSI color codes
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

function logSuccess(message) {
  log('✅', message, colors.green);
}

function logError(message) {
  log('❌', message, colors.red);
}

function logInfo(message) {
  log('ℹ️ ', message, colors.blue);
}

function logWarning(message) {
  log('⚠️ ', message, colors.yellow);
}

async function main() {
  console.log('\n' + colors.bright + '='.repeat(60) + colors.reset);
  console.log(colors.bright + '   OpenVote Contract CLI Test' + colors.reset);
  console.log(colors.bright + '='.repeat(60) + colors.reset + '\n');

  try {
    // 1. Load the compiled contract
    logInfo('Loading compiled contract...');
    const contractPath = path.join(__dirname, 'compiled/contract/index.cjs');
    
    if (!fs.existsSync(contractPath)) {
      throw new Error(`Contract not found at: ${contractPath}`);
    }

    const contractCode = fs.readFileSync(contractPath, 'utf8');
    const moduleExports = {};
    const moduleObj = { exports: moduleExports };
    
    const executeContract = new Function('module', 'exports', 'require', contractCode);
    executeContract(moduleObj, moduleExports, global.require);
    
    const { Contract, ledger, VoteChoice } = moduleObj.exports;
    logSuccess('Contract loaded successfully');
    logInfo(`Contract size: ${(contractCode.length / 1024).toFixed(2)} KB`);

    // 2. Create contract instance
    logInfo('\nCreating contract instance...');
    const contract = new Contract({});
    logSuccess('Contract instance created');

    // 3. Set up mock context (for testing without wallet)
    logInfo('\nSetting up test context...');
    const mockCoinPublicKey = new Uint8Array(32).fill(1); // Mock key
    logSuccess('Test context ready');

    // 4. Initialize states
    let contractState = {};
    let privateState = {};
    
    function createCircuitContext(state, coinKey) {
      return {
        originalState: state,
        transactionContext: {
          contractAddress: '020036f9aa88b93ca7a0ef5b13eb44061c3a38ecd75d36fe23f47abfe93a80e27a5f'
        },
        currentZswapLocalState: {
          coinPublicKey: { bytes: coinKey }
        }
      };
    }
    
    console.log('\n' + colors.cyan + '━'.repeat(60) + colors.reset);
    console.log(colors.bright + '   TEST 1: Create Proposal' + colors.reset);
    console.log(colors.cyan + '━'.repeat(60) + colors.reset + '\n');

    // 5. Test createProposal circuit
    logInfo('Calling createProposal circuit...');
    const proposalTitle = 'Test Proposal';
    const proposalDesc = 'This is a test proposal for CLI testing';
    const durationBlocks = BigInt(100);

    try {
      const circuitContext = createCircuitContext(contractState, mockCoinPublicKey);
      const result1 = contract.circuits.createProposal(
        circuitContext,
        proposalTitle,
        proposalDesc,
        durationBlocks
      );

      logSuccess('createProposal circuit executed successfully!');
      
      logInfo(`Result: ${JSON.stringify(result1.result)}`);
      
      // Update state from context
      contractState = result1.context.originalState;

      // Extract ledger state
      const ledgerState = ledger(contractState);
      console.log('\n📊 Ledger State:');
      console.log(JSON.stringify(ledgerState, (key, value) => 
        typeof value === 'bigint' ? value.toString() : value
      , 2));

    } catch (error) {
      logError(`createProposal failed: ${error.message}`);
      console.error(error);
      process.exit(1);
    }

    console.log('\n' + colors.cyan + '━'.repeat(60) + colors.reset);
    console.log(colors.bright + '   TEST 2: Cast Vote (Yay)' + colors.reset);
    console.log(colors.cyan + '━'.repeat(60) + colors.reset + '\n');

    // 6. Test castVote circuit
    logInfo('Calling castVote circuit (voting Yay)...');
    const proposalId = BigInt(0);
    const voteChoice = VoteChoice.Yay;

    try {
      const circuitContext = createCircuitContext(contractState, mockCoinPublicKey);
      const result2 = contract.circuits.castVote(
        circuitContext,
        proposalId,
        voteChoice
      );

      logSuccess('castVote circuit executed successfully!');
      logInfo(`Result: ${JSON.stringify(result2.result)}`);
      
      // Update state
      contractState = result2.context.originalState;

      // Extract ledger state
      const ledgerState = ledger(contractState);
      console.log('\n📊 Ledger State After Vote:');
      console.log(JSON.stringify(ledgerState, (key, value) => 
        typeof value === 'bigint' ? value.toString() : value
      , 2));

    } catch (error) {
      logError(`castVote failed: ${error.message}`);
      console.error(error);
      process.exit(1);
    }

    console.log('\n' + colors.cyan + '━'.repeat(60) + colors.reset);
    console.log(colors.bright + '   TEST 3: Cast Another Vote (Nay)' + colors.reset);
    console.log(colors.cyan + '━'.repeat(60) + colors.reset + '\n');

    // 7. Test another vote with different context (simulate different user)
    logInfo('Calling castVote circuit (voting Nay from different user)...');
    const mockCoinPublicKey2 = new Uint8Array(32).fill(2); // Different mock key

    try {
      const circuitContext2 = createCircuitContext(contractState, mockCoinPublicKey2);
      const result3 = contract.circuits.castVote(
        circuitContext2,
        proposalId,
        VoteChoice.Nay
      );

      logSuccess('Second vote cast successfully!');
      logInfo(`Result: ${JSON.stringify(result3.result)}`);
      
      // Update state
      contractState = result3.context.originalState;

      // Extract ledger state
      const ledgerState = ledger(contractState);
      console.log('\n📊 Ledger State After Second Vote:');
      console.log(JSON.stringify(ledgerState, (key, value) => 
        typeof value === 'bigint' ? value.toString() : value
      , 2));

    } catch (error) {
      logError(`Second vote failed: ${error.message}`);
      console.error(error);
      process.exit(1);
    }

    console.log('\n' + colors.cyan + '━'.repeat(60) + colors.reset);
    console.log(colors.bright + '   TEST 4: Close Proposal' + colors.reset);
    console.log(colors.cyan + '━'.repeat(60) + colors.reset + '\n');

    // 8. Test closeProposal circuit
    logInfo('Calling closeProposal circuit...');

    try {
      const circuitContext = createCircuitContext(contractState, mockCoinPublicKey);
      const result4 = contract.circuits.closeProposal(
        circuitContext,
        proposalId
      );

      logSuccess('closeProposal circuit executed successfully!');
      logInfo(`Result: ${JSON.stringify(result4.result)}`);
      
      // Update state
      contractState = result4.context.originalState;

      // Extract ledger state
      const ledgerState = ledger(contractState);
      console.log('\n📊 Final Ledger State:');
      console.log(JSON.stringify(ledgerState, (key, value) => 
        typeof value === 'bigint' ? value.toString() : value
      , 2));

    } catch (error) {
      logError(`closeProposal failed: ${error.message}`);
      console.error(error);
      process.exit(1);
    }

    // Summary
    console.log('\n' + colors.green + '='.repeat(60) + colors.reset);
    console.log(colors.green + colors.bright + '   ALL TESTS PASSED! ✅' + colors.reset);
    console.log(colors.green + '='.repeat(60) + colors.reset + '\n');

    logInfo('Contract circuits are working correctly!');
    logInfo('Next step: Test with real wallet and blockchain submission');

  } catch (error) {
    console.log('\n' + colors.red + '='.repeat(60) + colors.reset);
    logError('TEST FAILED');
    console.log(colors.red + '='.repeat(60) + colors.reset + '\n');
    console.error(error);
    process.exit(1);
  }
}

// Run the tests
main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
