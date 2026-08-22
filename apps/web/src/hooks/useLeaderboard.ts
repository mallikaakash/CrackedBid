"use client";

import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePublicClient } from "wagmi";
import { parseAbiItem, type PublicClient } from "viem";
import { hackerBoardAbi, boardAddress, isConfigured } from "@/lib/contract";
import type { HackerRow, BoardState } from "@/lib/types";
import { demoBoard } from "@/lib/demo";

const QKEY = ["board"] as const;
const backedEvent = parseAbiItem(
  "event Backed(bytes32 indexed hackerId, address indexed backer, uint256 amount, bool selfStake, uint256 newBacking)"
);
const ZERO_ADDR = "0x0000000000000000000000000000000000000000";

async function readBoard(client: PublicClient): Promise<BoardState> {
  const address = boardAddress!;
  const base = { address, abi: hackerBoardAbi } as const;

  const read = (functionName: string, args: readonly unknown[] = []) =>
    client.readContract({ ...base, functionName: functionName as never, args: args as never }).catch(() => null);

  // Enumerable board — one call gets every id, no log-scanning needed.
  const ids = ((await read("allHackerIds")) as `0x${string}`[] | null) ?? [];

  const [hackerResults, poolRes, seasonEndRes, finalizedRes] = await Promise.all([
    Promise.all(ids.map((id) => read("getHacker", [id]))),
    read("prizePool"),
    read("seasonEnd"),
    read("finalized"),
  ]);

  const rows: HackerRow[] = [];
  ids.forEach((id, i) => {
    const r = hackerResults[i] as
      | readonly [`0x${string}`, boolean, bigint, bigint, bigint, number, string]
      | null;
    if (!r) return;
    const [dev, exists, backing, selfStake, communityBacking, backerCount, handle] = r;
    if (!exists) return;
    rows.push({
      hackerId: id,
      handle: handle || "",
      dev: dev.toLowerCase() === ZERO_ADDR ? (dev as `0x${string}`) : dev,
      backing,
      selfStake,
      communityBacking,
      backerCount: Number(backerCount),
      card: undefined,
    });
  });
  rows.sort((a, b) => (b.backing > a.backing ? 1 : b.backing < a.backing ? -1 : 0));

  return {
    rows,
    prizePool: (poolRes as bigint | null) ?? 0n,
    seasonEnd: seasonEndRes ? Number(seasonEndRes as bigint) : 0,
    finalized: (finalizedRes as boolean | null) ?? false,
    demo: false,
  };
}

export function useLeaderboard() {
  const client = usePublicClient();
  const qc = useQueryClient();

  // Live: refetch the instant a Backed event lands (plus a slow poll as backup).
  useEffect(() => {
    if (!isConfigured || !client || !boardAddress) return;
    const unwatch = client.watchEvent({
      address: boardAddress,
      event: backedEvent,
      onLogs: () => qc.invalidateQueries({ queryKey: QKEY }),
      poll: true,
      pollingInterval: 1500,
    });
    return () => unwatch();
  }, [client, qc]);

  return useQuery<BoardState>({
    queryKey: QKEY,
    refetchInterval: 5000,
    retry: 1,
    queryFn: async () => {
      if (!isConfigured || !client) return demoBoard;
      return readBoard(client as PublicClient);
    },
  });
}
