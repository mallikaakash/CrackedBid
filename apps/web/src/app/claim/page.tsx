"use client";

import { useState } from "react";
import Link from "next/link";
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { BgWord, Frame } from "@/components/Chrome";
import { TopBar } from "@/components/TopBar";
import { HackerCardPreview } from "@/components/HackerCardPreview";
import { SelfStakeBox } from "@/components/SelfStakeBox";
import { hackerBoardAbi, boardAddress, isConfigured, normalizeHandle } from "@/lib/contract";
import type { HackerCard } from "@/lib/types";

export default function ClaimPage() {
  const [handle, setHandle] = useState("");
  const [xHandle, setXHandle] = useState("");
  const [card, setCard] = useState<HackerCard | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { isConnected } = useAccount();
  const { writeContract, data: hash, isPending, error: txError } = useWriteContract();
  const { isLoading: mining, isSuccess } = useWaitForTransactionReceipt({ hash });

  async function generate() {
    setError(null);
    setCard(null);
    const h = normalizeHandle(handle);
    if (!h) return;
    setLoading(true);
    try {
      const x = xHandle.trim().replace(/^@/, "");
      const url = `/api/card?handle=${encodeURIComponent(h)}${x ? `&x=${encodeURIComponent(x)}` : ""}`;
      const res = await fetch(url);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not build card");
      setCard(json.card as HackerCard);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to build card");
    } finally {
      setLoading(false);
    }
  }

  function claim() {
    if (!card || !boardAddress) return;
    writeContract({
      address: boardAddress,
      abi: hackerBoardAbi,
      functionName: "claimProfile",
      args: [normalizeHandle(card.handle)],
      gas: 300_000n, // safe ceiling; Monad estimates can run tight
    });
  }

  return (
    <>
      <BgWord word="CLAIM" />
      <Frame>
        <TopBar />

        <div className="bg-panel-yellow panel p-6 mb-4">
          <h1 className="font-display text-3xl sm:text-4xl uppercase leading-none">Claim your card</h1>
          <p className="font-semibold text-sm mt-2 max-w-[46ch]">
            Enter your GitHub handle. We read your public activity and build your hacker card, then you
            put it on-chain so the leaderboard can fight over you.
          </p>

          <div className="flex flex-wrap gap-2 mt-4">
            <div className="flex items-center border-3.5 border-ink rounded-[12px] bg-white overflow-hidden flex-1 min-w-[220px]">
              <span className="font-mono px-3 py-3 border-r-[2.5px] border-ink bg-panel-cream">@</span>
              <input
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && generate()}
                placeholder="your-github"
                className="px-3 py-3 font-mono text-lg w-full focus:outline-none"
              />
            </div>
            <div className="flex items-center border-3.5 border-ink rounded-[12px] bg-white overflow-hidden min-w-[180px]">
              <span className="font-mono px-3 py-3 border-r-[2.5px] border-ink bg-panel-cream">𝕏</span>
              <input
                value={xHandle}
                onChange={(e) => setXHandle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && generate()}
                placeholder="x-handle (optional)"
                className="px-3 py-3 font-mono text-base w-full focus:outline-none"
              />
            </div>
            <button className="btn-brutal" onClick={generate} disabled={loading || !handle.trim()}>
              {loading ? "Reading GitHub…" : "Build card"}
            </button>
          </div>
          {error && <p className="mt-3 font-mono text-xs text-hot">{error}</p>}
        </div>

        {card && (
          <div className="flex flex-col gap-4">
            <HackerCardPreview card={card} />

            <div className="bg-panel-mint panel p-5 flex flex-wrap items-center justify-between gap-3">
              {isSuccess ? (
                <SelfStakeBox handle={card.handle} />
              ) : (
                <>
                  <p className="font-semibold text-sm max-w-[40ch]">
                    Looks right? Put it on-chain. This registers <b>@{card.handle}</b> so anyone can back
                    you.
                  </p>
                  {!isConnected ? (
                    <span className="pill bg-panel-pink">Connect your wallet to claim</span>
                  ) : !isConfigured ? (
                    <span className="pill bg-panel-pink">Demo mode — deploy the contract to claim</span>
                  ) : (
                    <button
                      className="btn-brutal bg-ink text-panel-yellow"
                      onClick={claim}
                      disabled={isPending || mining}
                    >
                      {isPending ? "Confirm in wallet…" : mining ? "Claiming…" : "Claim on-chain →"}
                    </button>
                  )}
                </>
              )}
            </div>
            {txError && (
              <p className="font-mono text-xs text-hot break-words">
                {(txError as { shortMessage?: string }).shortMessage ?? "Claim failed"}
              </p>
            )}
          </div>
        )}
      </Frame>
    </>
  );
}
