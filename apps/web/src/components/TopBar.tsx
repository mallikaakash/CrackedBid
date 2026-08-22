"use client";

import Link from "next/link";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { hackerBoardAbi, boardAddress, isConfigured } from "@/lib/contract";
import { fmtMon } from "@/lib/format";

export function TopBar() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
      <Link href="/" className="font-display text-2xl uppercase tracking-tight">
        Monad<span className="text-monad">Hackers</span>
      </Link>
      <div className="flex items-center gap-2">
        <WithdrawButton />
        <Link href="/claim" className="btn-brutal bg-ink text-panel-yellow">
          Claim card
        </Link>
        <ConnectButton showBalance={false} chainStatus="icon" accountStatus="address" />
      </div>
    </div>
  );
}

function WithdrawButton() {
  const { address, isConnected } = useAccount();

  const { data: owed } = useReadContract({
    address: boardAddress ?? undefined,
    abi: hackerBoardAbi,
    functionName: "pending",
    args: address ? [address] : undefined,
    query: { enabled: isConfigured && !!address, refetchInterval: 5000 },
  });

  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: mining } = useWaitForTransactionReceipt({ hash });

  const amount = (owed as bigint | undefined) ?? 0n;
  if (!isConnected || amount === 0n) return null;

  return (
    <button
      className="btn-brutal bg-panel-mint text-ink"
      disabled={isPending || mining || !boardAddress}
      onClick={() =>
        boardAddress &&
        writeContract({
          address: boardAddress,
          abi: hackerBoardAbi,
          functionName: "withdraw",
          gas: 200_000n,
        })
      }
    >
      {isPending || mining ? "Claiming…" : `Claim ${fmtMon(amount, 3)} MON prize`}
    </button>
  );
}
