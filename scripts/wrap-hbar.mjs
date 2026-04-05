// Wrap HBAR -> WHBAR on Hedera Testnet via Hashio JSON-RPC.
// Usage: node scripts/wrap-hbar.mjs <amountHbar>
import { ethers } from "ethers";

const RPC_URL = process.env.HEDERA_TESTNET_RPC_URL || "https://testnet.hashio.io/api";
const WHBAR = process.env.WHBAR_ADDRESS || "0xb1F616b8134F602c3Bb465fB5b5e6565cCAd37Ed";
const PK = process.env.PRIVATE_KEY;

const amountHbar = process.argv[2] || "500";

if (!PK) {
  console.error("Set PRIVATE_KEY env var");
  process.exit(1);
}

const WHBAR_ABI = [
  "function deposit() payable",
  "function balanceOf(address) view returns (uint256)",
  "function decimals() view returns (uint8)",
];

const provider = new ethers.JsonRpcProvider(RPC_URL, { name: "hedera-testnet", chainId: 296 }, { staticNetwork: true });
const wallet = new ethers.Wallet(PK, provider);
const whbar = new ethers.Contract(WHBAR, WHBAR_ABI, wallet);

console.log(`From:   ${wallet.address}`);
console.log(`WHBAR:  ${WHBAR}`);
console.log(`Amount: ${amountHbar} HBAR`);

// Hashio expects value in 18-decimal "weibar" where 1 HBAR = 1e18.
const value = ethers.parseEther(amountHbar);

const nativeBal = await provider.getBalance(wallet.address);
console.log(`Native balance: ${ethers.formatEther(nativeBal)} HBAR`);

let decimals = 8n;
try {
  decimals = BigInt(await whbar.decimals());
} catch {}
const before = await whbar.balanceOf(wallet.address);
console.log(`WHBAR balance before: ${ethers.formatUnits(before, Number(decimals))}`);

const tx = await whbar.deposit({ value, gasLimit: 200_000 });
console.log(`Tx: ${tx.hash}`);
console.log(`Hashscan: https://hashscan.io/testnet/tx/${tx.hash}`);
const rcpt = await tx.wait();
console.log(`Status: ${rcpt?.status === 1 ? "success" : "failed"} (block ${rcpt?.blockNumber})`);

const after = await whbar.balanceOf(wallet.address);
console.log(`WHBAR balance after:  ${ethers.formatUnits(after, Number(decimals))}`);
