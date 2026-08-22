"use client";

import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { monadTestnet } from "./chain";

// A WalletConnect id is required by RainbowKit; a public fallback keeps local
// dev working without signup (injected wallets like MetaMask still work fine).
const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_ID || "hackbid_demo_placeholder";

export const wagmiConfig = getDefaultConfig({
  appName: "Monad Hackers",
  projectId,
  chains: [monadTestnet],
  ssr: true,
});
