<p align="center">
  <img src="assets/mascot.jpeg" alt="CrackedBid" width="120" height="120" />
</p>

<h1 align="center">CrackedBid</h1>

<p align="center">
  <b>A live on-chain attention market for cracked hackers.</b><br/>
  Claim a GitHub-derived hacker card · back who you rate with MON · bet on yourself · top 10 split the pool.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/chain-Monad%20Testnet%20(10143)-836EF9" alt="Monad Testnet" />
  <img src="https://img.shields.io/badge/contracts-Solidity%200.8.24-363636" alt="Solidity" />
  <img src="https://img.shields.io/badge/tests-9%20passing-3fb950" alt="Tests" />
  <img src="https://img.shields.io/badge/frontend-Next.js%2014-000000" alt="Next.js" />
</p>

---

## 🏁 For judges — say these four out loud

| # | Item | Value |
|---|---|---|
| 1 | **Public GitHub repo** | https://github.com/mallikaakash/CrackedBid |
| 2 | **Smart contract (Monad testnet)** | [`0xa39BcFf31ccfa429EAC3e9e3c6077AF9306B8c8D`](https://testnet.monadexplorer.com/address/0xa39BcFf31ccfa429EAC3e9e3c6077AF9306B8c8D) |
| 3 | **Live URL** | https://cracked-bid.vercel.app |
| 4 | **Deployment** | Publicly hosted on Vercel · contract live on **Monad Testnet (chain 10143)** |
| 5 | **Social Link** | https://x.com/malliktwts/status/2091133393765273864 |

---

## 📸 Screenshots

<p align="center">
  <img src="docs/screenshots/leaderboard.png" alt="CrackedBid leaderboard" width="800" />
</p>

<p align="center">
  <img src="docs/screenshots/about.png" alt="About page" width="410" />
  <img src="docs/screenshots/rules.png" alt="Rules page" width="410" />
</p>

<p align="center">
  <img src="docs/screenshots/leaderboard-mobile.png" alt="Mobile leaderboard" width="260" />
  <br/><i>Fully responsive — the board and cards reflow cleanly on mobile.</i>
</p>

---

## What is CrackedBid?

Devs claim a **cracked hacker card** built from their public GitHub activity. The
community backs who they rate with **MON that goes straight to the dev**. Devs can
**bet on themselves** (self-stake). The leaderboard ranks by **total backing**, and
at season end an organizer prize pool is split trustlessly among the **top 10** —
with **#1 minting a soulbound badge**. Put your money where your mouth is.

**Who it's for**

- **Devs** — signal conviction in their own chops and earn real MON from supporters.
- **The community** — reward genuinely deserving builders (Patreon × Outbid.lol).
- **Scouts / companies** — a live, money-weighted signal of who's cooking.
- **Hackathons** — distribute a community prize pool transparently, on-chain.

## ⚡ Live deployment (Monad testnet, season 1)

| Contract | Address |
|---|---|
| HackerBoard | [`0xa39BcFf31ccfa429EAC3e9e3c6077AF9306B8c8D`](https://testnet.monadexplorer.com/address/0xa39BcFf31ccfa429EAC3e9e3c6077AF9306B8c8D) |
| ChampionBadge | [`0x9359F215560FbDD44FeFd8098cf5743dF8981DeA`](https://testnet.monadexplorer.com/address/0x9359F215560FbDD44FeFd8098cf5743dF8981DeA) |

Deploy block `55909195`. These are the frontend's built-in defaults, so the app
connects to the live contract out of the box — override with `NEXT_PUBLIC_*` env
vars when you redeploy (see **Deploy a new season**).

## Why Monad

The core loop is **latency-bound and gas-bound**: backing wars only make sense on
cheap gas, and sub-second finality makes the leaderboard reorder live on stage as
`Backed` events land. On a slow/expensive L1 the game is dead. Monad is
load-bearing, not decorative.

## ✨ Features (all working)

- **Live animated leaderboard** — reads the enumerable board in one multicall,
  refetches the instant a `Backed` event lands, and reorders with an *"X overtakes
  Y"* toast.
- **Back flow** — one action, auto-detecting **community backing** (→ dev wallet)
  vs **self-stake** (→ organizer wallet).
- **Cracked hacker cards** — GitHub-derived metrics (momentum, ship streak,
  polyglot, star gravity, fresh fire, reach), a 30-day activity sparkline, optional
  𝕏 handle, and a Groq-written one-line narrative.
- **Clickable cards → GitHub**, with a per-card **click counter**.
- **Header trackers** — Total Funded · Cracked Devs · Visitors since launch.
- **Prize pool hero** — live pool, countdown, and a **"Final standoff"** mode.
- **Owner Finalize** — trustless on-chain top-10 payout + soulbound badge to #1.
- **Responsive** — desktop and mobile layouts; **About** and **Rules** pages.

## Mechanism (HackerBoard)

- **Claim** — `claimProfile(handle)` registers a hacker; id is `keccak256(handle)`;
  the board is **enumerable on-chain** (no log-scanning).
- **Back** — `back(hackerId)` payable, auto-detecting:
  - **Community backing** (anyone else) → forwarded **straight to the hacker's wallet**.
  - **Self-stake** (the hacker) → to the **organizer/owner wallet**, non-refundable —
    costly conviction that can't be farmed for free.
- **Fund** — `fund()` payable lets sponsors top up the pool.
- **Finalize** — `finalize()` ends the season and pays the **top 10 by backing**
  from the pool, selected **trustlessly on-chain**. Callable by anyone once time is
  up, or early by the owner. **#1 mints a soulbound "Hacker of the Blitz" badge.**
- **Withdraw** — `withdraw()` is a pull-payment for prize winnings.

### Prize split (top 10)

| Rank | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Share | 30% | 20% | 14% | 10% | 8% | 6% | 4% | 3% | 3% | 2% |

Basis points summing to 10,000 — a strictly non-increasing decay, so a higher rank
never pays less than a lower one.

### Seasons

A season is **fixed at deploy** (`seasonId` and `seasonEnd` are immutable, and
`finalize()` is one-way). **One deployment = one season.** To run another, deploy a
fresh `HackerBoard` and repoint the frontend.

## 🏗️ Architecture

```
packages/contracts   Hardhat + Solidity (HackerBoard, ChampionBadge), tests, deploy
apps/web             Next.js 14 (App Router) + wagmi/viem/RainbowKit + Tailwind
                     /api/card   — GitHub → hacker card (+ Groq narrative)
                     /api/track  — Upstash-backed click + visitor counters
```

- **Contracts** — Solidity `0.8.24` (EVM target `paris`, Monad-safe). `HackerBoard`
  (`Ownable` + `ReentrancyGuard`) and soulbound `ChampionBadge` (ERC-721).
  **9 passing tests** including a solvency invariant.
- **Frontend** — Next.js App Router, wagmi + viem + RainbowKit on Monad testnet,
  neo-brutalist Tailwind design system. Live counters via Upstash Redis + Vercel
  Web Analytics.

## 🚀 Run it yourself

Prereqs: Node 20/22, `pnpm`, and a testnet wallet with a little MON from the
[faucet](https://faucet.monad.xyz).

```bash
git clone https://github.com/mallikaakash/CrackedBid.git
cd CrackedBid
pnpm install

# 1) contracts — compile + test
pnpm contracts:test          # 9 passing

# 2) frontend — runs against the LIVE contract out of the box (defaults baked in)
pnpm web:dev                 # http://localhost:3000
```

That's it — the app connects to the live Monad testnet contract with no config. To
point at your own deployment or enable AI narratives / live counters, copy the env
example and fill it in:

```bash
cp apps/web/.env.local.example apps/web/.env.local
```

## 🔁 Deploy a new season

Each deploy is a fresh season — new board, new pool, new badge. **The deployer key
becomes `owner()`** (it receives every self-stake and can `finalize()` early), so
deploy with the key you'll control on stage.

1. **Fund the deployer** with testnet MON (gas + any `POOL_SEED_MON`).
2. **Set the key:** `cp packages/contracts/.env.example packages/contracts/.env`,
   set `PRIVATE_KEY`, optionally `SEASON_DURATION` (seconds) and `POOL_SEED_MON`
   (MON to seed the pool). `.env` is gitignored — never commit it.
3. **Deploy:** `pnpm contracts:deploy` — prints the new addresses + deploy block.
4. **Repoint the frontend** — put the printed values in `apps/web/.env.local`
   (`NEXT_PUBLIC_BOARD_ADDRESS` / `_BADGE_ADDRESS` / `_DEPLOY_BLOCK`). On Vercel, set
   the same three vars in Project → Settings → Environment Variables **before** the
   build (public env is baked in at build time).
5. **(Optional) seed:** `pnpm contracts:seed`.

## 🔑 Environment variables

**`packages/contracts/.env`**

| Var | Purpose |
|---|---|
| `PRIVATE_KEY` | deployer key (throwaway testnet key — becomes `owner()`) |
| `MONAD_RPC_URL` | RPC endpoint (defaults to the public Monad testnet RPC) |
| `SEASON_DURATION` | season length in seconds (default `21600` = 6h) |
| `POOL_SEED_MON` | MON to seed the prize pool at deploy (default `0`) |

**`apps/web/.env.local`**

| Var | Purpose |
|---|---|
| `NEXT_PUBLIC_BOARD_ADDRESS` / `_BADGE_ADDRESS` / `_DEPLOY_BLOCK` | wire the frontend to your deployment |
| `GROQ_API_KEY` | AI-written card narrative (deterministic fallback otherwise) |
| `CARD_MODEL` | override the Groq model (default `llama-3.3-70b-versatile`) |
| `GITHUB_TOKEN` | lifts GitHub's 60/hr API rate limit → 5000/hr |
| `UPSTASH_REDIS_REST_URL` / `_TOKEN` | live click + visitor counters |
| `NEXT_PUBLIC_SEED_HANDLES` | optional comma-separated fallback handles |

## Monad testnet

| | |
|---|---|
| Chain ID | **10143** |
| RPC | `https://testnet-rpc.monad.xyz` |
| Explorer | `https://testnet.monadexplorer.com` |
| Faucet | `https://faucet.monad.xyz` |
| Gas token | MON |

## Toolchain notes

- **Hardhat, not Foundry.** The build environment blocks Foundry's installer and
  `binaries.soliditylang.org`, so solc is supplied locally via the npm `solc`
  package (WASM) through a `hardhat.config.ts` subtask override. Deploys to Monad
  work normally.
- **GitHub API at build time.** In sandboxes `api.github.com` may be blocked, so
  `/api/card` falls back to its deterministic path there; it works normally in a
  real deployment.

## License

MIT — built for Monad Blitz by [Aakash Mallik](https://github.com/mallikaakash)
([𝕏 @malliktwts](https://x.com/malliktwts)).
