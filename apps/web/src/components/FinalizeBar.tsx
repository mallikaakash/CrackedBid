"use client";

import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { hackerBoardAbi, boardAddress, isConfigured } from "@/lib/contract";
import type { BoardState } from "@/lib/types";

/**
 * Admin control for the on-stage finale. Only rendered for the contract owner.
 * Calls finalize() — pays the top 10 from the pool and mints the badge to #1.
 */
export function FinalizeBar({ board }: { board: BoardState }) {
  const { address } = useAccount();
  const [confirming, setConfirming] = useState(false);

  const { data: owner } = useReadContract({
    address: boardAddress ?? undefined,
    abi: hackerBoardAbi,
    functionName: "owner",
    query: { enabled: isConfigured },
  });

  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: mining, isSuccess } = useWaitForTransactionReceipt({ hash });

  const isOwner = !!address && !!owner && address.toLowerCase() === (owner as string).toLowerCase();
  if (!isConfigured || !isOwner || board.finalized || isSuccess) return null;

  function finalize() {
    if (!boardAddress) return;
    writeContract({
      address: boardAddress,
      abi: hackerBoardAbi,
      functionName: "finalize",
      gas: 2_000_000n, // top-10 selection loop — generous ceiling
    });
  }

  return (
    <div className="bg-ink text-panel-cream border-3.5 border-ink rounded-chunk shadow-brutal p-4 mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="font-mono text-xs uppercase tracking-wide">
        🛠 admin · end the season &amp; pay the top 10 from the pool
      </div>
      {!confirming ? (
        <button className="btn-brutal bg-hot" onClick={() => setConfirming(true)}>
          Finalize season
        </button>
      ) : (
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs">Sure? This ends backing.</span>
          <button className="btn-brutal bg-hot" disabled={isPending || mining} onClick={finalize}>
            {isPending ? "Confirm…" : mining ? "Finalizing…" : "Yes, finalize"}
          </button>
          <button className="pill bg-panel-cream text-ink" onClick={() => setConfirming(false)}>
            cancel
          </button>
        </div>
      )}
      {error && (
        <p className="w-full font-mono text-xs text-hot break-words">
          {(error as { shortMessage?: string }).shortMessage ?? "Finalize failed"}
        </p>
      )}
    </div>
  );
}
