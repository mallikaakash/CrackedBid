import { getAddress, keccak256, toHex, type Address } from "viem";
import { hackerBoardAbi, championBadgeAbi } from "./abi";

export { hackerBoardAbi, championBadgeAbi };

// Live Monad testnet deployment (season 1). Public addresses, shipped as
// defaults so the app connects out of the box. Override via env when you
// redeploy (NEXT_PUBLIC_BOARD_ADDRESS / _BADGE_ADDRESS / _DEPLOY_BLOCK).
const DEFAULT_BOARD = "0xa39BcFf31ccfa429EAC3e9e3c6077AF9306B8c8D";
const DEFAULT_BADGE = "0x9359F215560FbDD44FeFd8098cf5743dF8981DeA";
const DEFAULT_DEPLOY_BLOCK = "55909195";

const RAW_BOARD = process.env.NEXT_PUBLIC_BOARD_ADDRESS || DEFAULT_BOARD;
const RAW_BADGE = process.env.NEXT_PUBLIC_BADGE_ADDRESS || DEFAULT_BADGE;
const ZERO = "0x0000000000000000000000000000000000000000";

function parseAddr(raw: string): Address | null {
  try {
    if (!raw || raw.toLowerCase() === ZERO) return null;
    return getAddress(raw);
  } catch {
    return null;
  }
}

export const boardAddress = parseAddr(RAW_BOARD);
export const badgeAddress = parseAddr(RAW_BADGE);

/** True when a real contract address is configured (otherwise demo mode). */
export const isConfigured = boardAddress !== null;

export const deployBlock = BigInt(process.env.NEXT_PUBLIC_DEPLOY_BLOCK || DEFAULT_DEPLOY_BLOCK);

/** Normalize a GitHub handle the same way the contract keys it. */
export function normalizeHandle(handle: string): string {
  return handle.trim().replace(/^@/, "").toLowerCase();
}

/** The on-chain id for a handle: keccak256 of the normalized handle bytes. */
export function hackerId(handle: string): `0x${string}` {
  return keccak256(toHex(normalizeHandle(handle)));
}
