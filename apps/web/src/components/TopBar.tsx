"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { hackerBoardAbi, boardAddress, isConfigured } from "@/lib/contract";
import { fmtMon } from "@/lib/format";

const NAV = [
  { href: "/", label: "Leaderboard" },
  { href: "/about", label: "About" },
  { href: "/rules", label: "Rules" },
];

export function TopBar() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
      <div className="flex items-center gap-4 flex-wrap">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="CrackedBid home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/mascot.jpeg"
            alt="CrackedBid"
            width={46}
            height={46}
            className="border-3.5 border-ink rounded-[13px] shadow-brutal-sm bg-white -rotate-3 group-hover:rotate-0 transition-transform"
          />
          <span className="font-display text-2xl sm:text-[26px] uppercase tracking-tight leading-none">
            Cracked<span className="text-monad">Bid</span>
          </span>
        </Link>
        <NavLinks />
      </div>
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

function NavLinks() {
  const pathname = usePathname();
  return (
    <nav className="flex items-center gap-1.5">
      {NAV.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`font-display text-[13px] uppercase tracking-wide px-3 py-1.5 rounded-[10px] border-3.5 transition-colors ${
              active
                ? "bg-ink text-panel-yellow border-ink shadow-brutal-sm"
                : "border-transparent hover:border-ink hover:bg-white/40"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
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
