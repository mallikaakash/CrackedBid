"use client";

import { useMemo, useState } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther } from "viem";
import { hackerBoardAbi, boardAddress, isConfigured } from "@/lib/contract";
import { fmtMon } from "@/lib/format";
import type { HackerRow } from "@/lib/types";

const PRESETS = ["0.1", "0.5", "1", "5"];

export function BackButton({ row, rank }: { row: HackerRow; rank: number }) {
  const [open, setOpen] = useState(false);
  const hot = rank === 1;
  return (
    <>
      <button className={`btn-brutal ${hot ? "bg-hot" : ""}`} onClick={() => setOpen(true)}>
        Back ↑
      </button>
      {open && <BackModal row={row} onClose={() => setOpen(false)} />}
    </>
  );
}

function BackModal({ row, onClose }: { row: HackerRow; onClose: () => void }) {
  const { address, isConnected } = useAccount();
  const isSelf = !!address && address.toLowerCase() === row.dev.toLowerCase();

  const [amount, setAmount] = useState("1");
  const value = useMemo(() => {
    try {
      return parseEther(amount || "0");
    } catch {
      return 0n;
    }
  }, [amount]);

  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: mining, isSuccess } = useWaitForTransactionReceipt({ hash });

  function submit() {
    if (!isConfigured || !boardAddress || value === 0n) return;
    writeContract({
      address: boardAddress,
      abi: hackerBoardAbi,
      functionName: "back",
      args: [row.hackerId],
      value,
      gas: 300_000n, // safe ceiling; Monad estimates can run tight
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md bg-panel-cream panel p-6 animate-pop" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-display text-2xl uppercase">
            {isSelf ? "Stake on yourself" : `Back @${row.handle}`}
          </h3>
          <button onClick={onClose} className="font-display text-xl px-2" aria-label="Close">
            ✕
          </button>
        </div>

        <p className="mt-2 text-sm font-semibold">
          {isSelf ? (
            <>
              Show your conviction. This raises your rank — and your stake is{" "}
              <b>non-refundable</b> (it doesn&apos;t come back to you).
            </>
          ) : (
            <>
              Every MON goes <b>straight to @{row.handle}</b> — pure patronage, no refunds. It also
              lifts them up the board.
            </>
          )}
        </p>

        <div className="flex gap-2 mt-4 flex-wrap">
          {PRESETS.map((p) => (
            <button
              key={p}
              onClick={() => setAmount(p)}
              className={`pill ${amount === p ? "bg-monad text-white" : ""}`}
            >
              {p} MON
            </button>
          ))}
        </div>

        <label className="mt-3 block font-mono text-xs uppercase tracking-wide">Amount (MON)</label>
        <input
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          inputMode="decimal"
          className="mt-1 w-full border-3.5 border-ink rounded-[12px] px-4 py-3 font-mono text-lg bg-white focus:outline-none"
        />

        {!isSuccess ? (
          !isConnected ? (
            <p className="mt-4 text-sm font-semibold text-hot">Connect your wallet to back.</p>
          ) : !isConfigured ? (
            <p className="mt-4 text-sm font-semibold text-hot">
              Demo mode — deploy the contract and set NEXT_PUBLIC_BOARD_ADDRESS to go live.
            </p>
          ) : (
            <button className="btn-brutal w-full mt-5" disabled={value === 0n || isPending || mining} onClick={submit}>
              {isPending ? "Confirm in wallet…" : mining ? "Sending…" : `Send ${fmtMon(value, 4)} MON`}
            </button>
          )
        ) : (
          <p className="mt-5 font-display text-lg text-monad">
            {isSelf ? "🔥 Conviction staked!" : `🔥 You backed @${row.handle}!`}
          </p>
        )}

        {error && (
          <p className="mt-3 text-xs font-mono text-hot break-words">
            {(error as { shortMessage?: string }).shortMessage ?? "Transaction failed"}
          </p>
        )}
      </div>
    </div>
  );
}
