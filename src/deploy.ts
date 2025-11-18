import "dotenv/config";
import { WalletBuilder } from "@midnight-ntwrk/wallet";
import { deployContract } from "@midnight-ntwrk/midnight-js-contracts";
import { NetworkId, setNetworkId, getZswapNetworkId, getLedgerNetworkId } from "@midnight-ntwrk/midnight-js-network-id";
import { createBalancedTx } from "@midnight-ntwrk/midnight-js-types";
import { nativeToken, Transaction } from "@midnight-ntwrk/ledger";
import { Transaction as ZswapTransaction } from "@midnight-ntwrk/zswap";
import { WebSocket } from "ws";
import * as fs from "fs";
import * as path from "path";
import * as Rx from "rxjs";
import { type Wallet } from "@midnight-ntwrk/wallet-api";
import chalk from "chalk";
import { MidnightProviders } from "./providers/midnight-providers.js";
import { EnvironmentManager } from "./utils/environment.js";

// @ts-ignore
globalThis.WebSocket = WebSocket;
setNetworkId(NetworkId.TestNet);

const waitForFunds = (wallet: Wallet) =>
  Rx.firstValueFrom(
    wallet.state().pipe(
      Rx.tap((state) => {
        if (state.syncProgress) {
          console.log(`Sync progress: synced=${state.syncProgress.synced}, sourceGap=${state.syncProgress.lag.sourceGap}, applyGap=${state.syncProgress.lag.applyGap}`);
        }
      }),
      Rx.filter((state) => state.syncProgress?.synced === true),
      Rx.map((s) => s.balances[nativeToken()] ?? 0n),
      Rx.filter((balance) => balance > 0n),
      Rx.tap((balance) => console.log(`Wallet funded with balance: ${balance}`))
    )
  );

async function main() {
  console.log();
  console.log(chalk.blue.bold("━".repeat(60)));
  console.log(chalk.blue.bold("🌙  OpenVote Contract Deployment"));
  console.log(chalk.blue.bold("━".repeat(60)));
  console.log();

  try {
    EnvironmentManager.validateEnvironment();
    const networkConfig = EnvironmentManager.getNetworkConfig();
    const contractName = "voting";

    if (!EnvironmentManager.checkContractCompiled(contractName)) {
      console.error("❌ Contract not compiled! Run: npm run compile-contract");
      process.exit(1);
    }

    const walletSeed = process.env.WALLET_SEED!;
    console.log("Building wallet...");
    
    const wallet = await WalletBuilder.build(
      networkConfig.indexer,
      networkConfig.indexerWS,
      networkConfig.proofServer,
      networkConfig.node,
      walletSeed,
      getZswapNetworkId(),
      "info"
    );

    wallet.start();
    const state = await Rx.firstValueFrom(wallet.state().pipe(Rx.filter((s) => s.syncProgress?.synced === true)));

    console.log(chalk.cyan.bold("📍 Wallet Address:"));
    console.log(chalk.white(`   ${state.address}`));
    console.log();

    let balance = state.balances[nativeToken()] || 0n;
    
    if (balance === 0n) {
      console.log(chalk.yellow.bold("💰 Balance: ") + chalk.red.bold("0 DUST"));
      console.log();
      console.log(chalk.red.bold("❌ Wallet needs funding."));
      console.log();
      console.log(chalk.magenta.bold("━".repeat(60)));
      console.log(chalk.magenta.bold("📝 Get Test Tokens:"));
      console.log(chalk.magenta.bold("━".repeat(60)));
      console.log();
      console.log(chalk.white("   1. ") + chalk.cyan("Visit: ") + chalk.underline("https://faucet.testnet.midnight.network"));
      console.log(chalk.white("   2. ") + chalk.cyan(`Paste: ${state.address}`));
      console.log(chalk.white("   3. ") + chalk.cyan("Request tokens"));
      console.log();
      console.log(chalk.blue("⏳ Waiting for tokens..."));
      balance = await waitForFunds(wallet);
    }

    console.log(chalk.yellow.bold("💰 Balance: ") + chalk.green.bold(`${balance} DUST`));
    console.log();

    console.log(chalk.gray("📦 Loading contract..."));
    const contractModulePath = path.join(process.cwd(), "compiled", "contract", "index.cjs");
    const VotingModule = await import(contractModulePath);
    const contractInstance = new VotingModule.Contract({});

    const walletState = await Rx.firstValueFrom(wallet.state());
    const walletProvider = {
      coinPublicKey: walletState.coinPublicKey,
      encryptionPublicKey: walletState.encryptionPublicKey,
      balanceTx(tx: any, newCoins: any) {
        return wallet
          .balanceTransaction(ZswapTransaction.deserialize(tx.serialize(getLedgerNetworkId()), getZswapNetworkId()), newCoins)
          .then((tx) => wallet.proveTransaction(tx))
          .then((zswapTx) => Transaction.deserialize(zswapTx.serialize(getZswapNetworkId()), getLedgerNetworkId()))
          .then(createBalancedTx);
      },
      submitTx(tx: any) {
        return wallet.submitTransaction(tx);
      },
    };

    console.log("Setting up providers...");
    const providers = MidnightProviders.create({ contractName, walletProvider, networkConfig });

    console.log(chalk.blue("🚀 Deploying contract (30-60 seconds)..."));
    console.log();

    const deployed = await deployContract(providers, {
      contract: contractInstance,
      privateStateId: "votingState",
      initialPrivateState: {},
    });

    const contractAddress = deployed.deployTxData.public.contractAddress;

    console.log();
    console.log(chalk.green.bold("━".repeat(60)));
    console.log(chalk.green.bold("🎉 CONTRACT DEPLOYED SUCCESSFULLY!"));
    console.log(chalk.green.bold("━".repeat(60)));
    console.log();
    console.log(chalk.cyan.bold("📍 Contract Address:"));
    console.log(chalk.white(`   ${contractAddress}`));
    console.log();

    const info = { contractAddress, deployedAt: new Date().toISOString(), network: networkConfig.name, contractName };
    fs.writeFileSync("deployment.json", JSON.stringify(info, null, 2));
    console.log(chalk.gray("✅ Saved to deployment.json"));
    console.log();
    
    console.log(chalk.yellow.bold("�� Next Steps:"));
    console.log(chalk.white("   1. Update .env: VITE_CONTRACT_ADDRESS=" + contractAddress));
    console.log(chalk.white("   2. Update VotingService.ts"));
    console.log(chalk.white("   3. Restart: npm run dev"));
    console.log();

    await wallet.close();
  } catch (error) {
    console.log();
    console.log(chalk.red.bold("❌ Deployment Failed:"));
    console.error(chalk.red(error instanceof Error ? error.message : String(error)));
    console.log();
    process.exit(1);
  }
}

main().catch(console.error);
