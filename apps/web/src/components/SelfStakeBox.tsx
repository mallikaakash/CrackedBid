"use client";

import { useState } from "react";
import Link from "next/link";
import { useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther } from "viem";
import { hackerBoardAbi, boardAddress, isConfigured, hackerId } from "@/lib/contract";

const PRESETS = ["0.1", "0.5", "1"];

/** One-click self-stake shown right after claiming a profile. */
export function SelfStakeBox({ handle }: { handle: string }) {
  const [amount, setAmount] = useState("0.5");
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: mining, isSuccess } = useWaitForTransactionReceipt({ hash });

  function stake() {
    if (!isConfigured || !boardAddress) return;
    let value: bigint;
    try {
      value = parseEther(amount || "0");
    } catch {
      return;
    }
    if (value === 0n) return;
    writeContract({
      address: boardAddress,
      abi: hackerBoardAbi,
      functionName: "back",
      args: [hackerId(handle)],
      value,
      gas: 300_000n,
    });
  }

  if (isSuccess) {
    return (
      <div className="w-full flex flex-wrap items-center justify-between gap-3">
        <p className="font-display text-xl text-monad">🔥 Conviction staked — you&apos;re climbing!</p>
        <Link href="/" className="btn-brutal bg-ink text-panel-yellow">
          See the leaderboard →
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full">
      <p className="font-display text-lg uppercase">🔥 Stake your conviction</p>
      <p className="font-semibold text-sm mt-1 max-w-[46ch]">
        Put your own MON behind yourself to jump onto the board. Non-refundable — it&apos;s your skin in
        the game.
      </p>
      <div className="flex flex-wrap items-center gap-2 mt-3">
        {PRESETS.map((p) => (
          <button
            key={p}
            onClick={() => setAmount(p)}
            className={`pill ${amount === p ? "bg-monad text-white" : ""}`}
          >
            {p} MON
          </button>
        ))}
        <input
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          inputMode="decimal"
          className="w-24 border-3.5 border-ink rounded-[12px] px-3 py-2 font-mono bg-white focus:outline-none"
        />
        <button className="btn-brutal" disabled={isPending || mining || !isConfigured} onClick={stake}>
          {isPending ? "Confirm…" : mining ? "Staking…" : "Stake"}
        </button>
        <Link href="/" className="pill">
          skip →
        </Link>
      </div>
      {error && (
        <p className="mt-2 font-mono text-xs text-hot break-words">
          {(error as { shortMessage?: string }).shortMessage ?? "Transaction failed"}
        </p>
      )}
    </div>
  );
}
