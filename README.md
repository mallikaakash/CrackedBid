# CrackedBid 🏆

A live **on-chain attention market for cracked hackers**, built for Monad Blitz.

Devs claim a GitHub-derived **cracked hacker card**, the community backs who they
rate with **MON that goes straight to the dev**, devs can **bet on themselves**,
and the leaderboard ranks by **total backing**. At season end an organizer prize
pool is split trustlessly among the **top 10**, and **#1 mints a soulbound badge**.

**Who it's for**

- **Devs** signal conviction in their own chops and earn real MON from supporters.
- **The community** rewards genuinely deserving builders (Patreon × Outbid.lol).
- **Scouts / companies** get a live signal of who's cooking.
- **Hackathons** distribute a community prize pool transparently, on-chain.

## Live deployment (Monad testnet, season 1)

| Contract | Address |
|---|---|
| HackerBoard | [`0xCDE1D9cAD097085269E35cfe04a533122e7566Bc`](https://testnet.monadexplorer.com/address/0xCDE1D9cAD097085269E35cfe04a533122e7566Bc) |
| ChampionBadge | [`0xB3e39613eEa01E1fABd06f258A54d1B114A392d5`](https://testnet.monadexplorer.com/address/0xB3e39613eEa01E1fABd06f258A54d1B114A392d5) |

Deploy block `55813732`. These are the frontend's built-in defaults, so the app
connects to the live contract out of the box — override with `NEXT_PUBLIC_*` env
vars when you redeploy (see **Deploy a new season** below).

## Why Monad

The core loop is **latency-bound and gas-bound**: backing wars only make sense on
cheap gas, and sub-second finality makes the leaderboard reorder live on stage as
`Backed` events land. On a slow/expensive L1 the game is dead. Monad is
load-bearing, not decorative.

## Mechanism (HackerBoard)

- **Claim** — `claimProfile(handle)` registers a hacker; the id is
  `keccak256(handle)` and the board is **enumerable on-chain** (no log-scanning).
- **Back** — `back(hackerId)` payable, auto-detecting two kinds:
  - **Community backing** (anyone else) → MON is forwarded **straight to the
    hacker's wallet**. Pure patronage. Ranks them.
  - **Self-stake** (the hacker backs themselves) → MON goes to the **deployer /
    owner wallet**, non-refundable. It can't be spammed for free because the money
    actually leaves the hacker — it's costly conviction. Also ranks them.
- **Fund** — `fund()` payable lets sponsors/organizers top up the prize pool.
- **Finalize** — `finalize()` ends the season and pays the **top 10 by backing**
  from the pool on a fixed decay schedule. Winners are selected **trustlessly
  on-chain** by scanning the enumerable board — no ordering is submitted or
  trusted. Callable by anyone once time is up, or early by the owner (for the
  on-stage finale). **#1 mints a soulbound "Hacker of the Blitz" badge.**
- **Withdraw** — `withdraw()` is a pull-payment for prize winnings.

### Prize split (top 10, fixed)

| Rank | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Share | 30% | 20% | 14% | 10% | 8% | 6% | 4% | 3% | 3% | 2% |

Set in the contract as basis points summing to 10,000 — a strictly non-increasing
decay, so a higher rank never pays less than a lower one.

### Seasons

A season is **fixed at deploy time**: `seasonId` and `seasonEnd` are immutable,
and `finalize()` is one-way. **One deployment = one season.** To run a new season
you deploy a fresh `HackerBoard` and repoint the frontend — see below.

## Contracts (`packages/contracts`)

Hardhat + Solidity `0.8.24` (EVM target `paris`, Monad-safe). **9 passing tests**
covering claim/enumeration, community-vs-self-stake routing, distinct-backer
counting, the top-10 decay payout + badge mint, finalize guards, and a **solvency
invariant** (the contract never pays out more than the pool holds).

- **`HackerBoard.sol`** — the board: claim, back, fund, finalize, withdraw, plus
  views (`getHacker`, `allHackerIds`, `hackerCount`, `hackerIdOf`). `Ownable` +
  `ReentrancyGuard`.
- **`ChampionBadge.sol`** — soulbound (non-transferable) ERC-721, minted to #1 by
  `HackerBoard` at season end.

## Frontend (`apps/web`)

Next.js (App Router) + wagmi + viem + RainbowKit, wired to Monad testnet.
Neo-brutalist design system (Tailwind tokens + components): hard offset shadows,
thick borders, marquee ticker, loud flat panels.

- **`/`** — the live leaderboard. Reads the enumerable board in one multicall,
  sorts by backing, and **refetches the instant a `Backed` event lands**. Cards
  slide/swap on rank change with an *"X overtakes Y"* toast. Prize-pool hero +
  countdown + **"Final standoff"** mode; owner-only **Finalize** button.
- **Cracked hacker cards** — real GitHub metrics (momentum, ship streak, polyglot,
  star gravity, fresh fire, reach), a 30-day activity sparkline, optional 𝕏 handle,
  and a Groq-written one-line narrative. **Cards are clickable → the dev's GitHub**,
  and each card shows its **click count**.
- **Header trackers** — `Total Funded` (MON backed to hackers), `Cracked Devs`
  (board size), and `Visitors since launch` (live tally).
- **`/claim`** — enter GitHub handle → card preview (`/api/card`) →
  `claimProfile` on-chain, with one-click self-stake.

### API routes

- **`/api/card`** — builds a hacker card from public GitHub activity (repos,
  stars, languages, topics → skill tags + stats). Rewrites the one-line summary
  with **Groq** when `GROQ_API_KEY` is set; deterministic summary otherwise.
- **`/api/track`** — the attention counters: `GET` returns per-card clicks +
  visitor total; `POST` increments a card click or a session visit.

### Analytics

Live in-UI counters (per-card clicks + visitors) are backed by **Upstash Redis**
(`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`); with no env set they fall
back to per-process memory for local dev. **Vercel Web Analytics** (`<Analytics/>`)
is also wired in for the private traffic dashboard.

## Repo layout

```
packages/contracts   Hardhat + Solidity (HackerBoard, ChampionBadge), tests, deploy
apps/web             Next.js + wagmi/viem/RainbowKit frontend + /api/card + /api/track
```

## Quick start

```bash
pnpm install
pnpm contracts:test          # 9 contract tests
pnpm contracts:deploy        # deploy HackerBoard to Monad testnet (needs packages/contracts/.env)
pnpm web:dev                 # run the frontend (demo data until addresses are set)
```

## Deploy a new season

Each deploy is a fresh season — a new empty board, a new prize pool, and a new
badge contract. **The deployer key becomes `owner()`**: it receives every
self-stake and is the only account that can `finalize()` early, so deploy with the
key you'll control on stage.

1. **Fund the deployer.** Send the new key's address some testnet MON from the
   [faucet](https://faucet.monad.xyz) — enough for gas plus any `POOL_SEED_MON`.
2. **Set the key.** `cp packages/contracts/.env.example packages/contracts/.env`
   and set `PRIVATE_KEY` to the new key. Optionally set `SEASON_DURATION` (seconds)
   and `POOL_SEED_MON` (MON to seed the pool at deploy). `.env` is gitignored —
   never commit it.
3. **Deploy.** `pnpm contracts:deploy` — prints the new `HackerBoard` +
   `ChampionBadge` addresses and the deploy block.
4. **Repoint the frontend.** Put the printed values in `apps/web/.env.local`:
   ```bash
   NEXT_PUBLIC_BOARD_ADDRESS=0x...
   NEXT_PUBLIC_BADGE_ADDRESS=0x...
   NEXT_PUBLIC_DEPLOY_BLOCK=...
   ```
   On Vercel, set the **same three vars** in Project → Settings → Environment
   Variables and redeploy (they're baked in at build time).
5. **(Optional) seed the board.** `pnpm contracts:seed` claims + backs a few demo
   hackers so the board isn't empty. Community backing from a *second* wallet needs
   that wallet's key — see `scripts/seed-board.ts`.

> The old season's contract keeps living at its old address; the frontend simply
> stops pointing at it. `seasonId` stays `1` on every deployment (it's a
> per-contract constant), so badges don't carry a cross-season number.

## Environment variables

**`packages/contracts/.env`**

| Var | Purpose |
|---|---|
| `PRIVATE_KEY` | deployer key (a throwaway testnet key — becomes `owner()`) |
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

- **Hardhat, not Foundry.** The build environment's egress policy blocks Foundry's
  installer and `binaries.soliditylang.org`, so solc is supplied locally via the
  npm `solc` package (WASM) through a `hardhat.config.ts` subtask override. Deploys
  to Monad work normally — only the tooling binaries were blocked.
- **GitHub API at build time.** In the sandbox `api.github.com` may be blocked, so
  `/api/card` falls back to its deterministic path there; it works normally in a
  real deployment.
