# CrackedBid 🏆

A live **on-chain attention market for cracked hackers**, built for Monad Blitz.

Hackers claim a profile, an AI reads their public GitHub activity to build a
**hacker card**, and the community competes for rank by **backing and outbidding**
each other. Whoever sits at **#1 (the Throne)** earns a streaming MON prize pot
every second they hold it — so climbing actually pays.

## Live deployment (Monad testnet, season 1)

| Contract | Address |
|---|---|
| HackerThrone | [`0x093F755a9E5bD86d8E7e480Ea693CfadA578B094`](https://testnet.monadexplorer.com/address/0x093F755a9E5bD86d8E7e480Ea693CfadA578B094) |
| ChampionBadge | [`0xb432f67Fa29B1B632e189D37C5eFcEe76e483C52`](https://testnet.monadexplorer.com/address/0xb432f67Fa29B1B632e189D37C5eFcEe76e483C52) |

Deploy block `55717534`. These are wired in as the frontend's defaults, so
`pnpm web:dev` connects to the live contract out of the box (override with
`NEXT_PUBLIC_*` env vars when you redeploy).

## Why Monad

The core loop is **gas-bound and latency-bound**: rapid outbid wars only make
sense on cheap gas, sub-second finality makes the leaderboard reorder live, and
per-second streaming rewards accrue on-chain. On a slow/expensive L1 the game is
dead. Monad is load-bearing, not decorative.

## Mechanism (the Throne)

- **Back** a hacker → your MON stakes behind them; the highest backing = **#1**.
- **Outbid** the current top backer → you take the slot, **they get their stake
  refunded** (pull-payment, minus a small rake). Cheap + instant, so bid wars
  are fun.
- **Throne stream**: while a hacker holds #1, the prize pot streams MON per
  second, split between the **champion's dev** and their **current top backer**.
- **Pot** is seeded via `fund()` (sponsors) **and** fed by a rake on every bid.
- **Self vs Crowd**: a dev can back their own profile ("stake on your rep"); the
  card shows a self-backed % — conviction vs. what the crowd thinks.
- **Season end** settles final rewards and mints soulbound **Champion** +
  **Kingmaker** badges on-chain.

### Economics (defaults, set at deploy)

| Parameter | Default | Meaning |
|---|---|---|
| `rakeBps` | 3% | of each bid routed to the pot |
| `devFeeBps` | 2% | of each bid paid to the hacker's dev (`rake ≥ devFee`, so self-backing to farm the fee is never profitable) |
| `throneDevShareBps` | 60% | throne stream split: 60% dev / 40% top backer |
| `minIncrementBps` | 5% | a new bid's stake must beat the current backing by ≥ this |
| `rewardPerSecond` | 0.001 MON/s | throne stream rate, clamped to the live pot balance |
| `seasonDuration` | 21600s (6h) | backing closes after this |

A bid of `v` MON splits into `rake` → pot, `devFee` → dev, and the remainder is
your **refundable stake** (what ranks you and what you get back when outbid).

## Contracts (`packages/contracts`)

Hardhat + Solidity `0.8.24` (EVM target `paris`, Monad-safe). **13 passing tests**
covering backing/outbidding, refunds, throne accrual, reward clamping, season
end, and a solvency invariant (the contract never owes more MON than it holds).

**`HackerThrone.sol`**
- `claimProfile(string handle) → bytes32 id` — registers a hacker; id is
  `keccak256(handle)`. The handle is stored + emitted so the board is
  reconstructable purely from chain data.
- `back(bytes32 hackerId) payable` — the outbid. Refunds the previous backer,
  pays the dev fee, feeds the pot, updates the Throne.
- `settle()` — force-accrue throne rewards to the current champion + backer.
- `fund() payable` — add MON to the prize pot.
- `withdraw()` — pull refunds + throne rewards (one `pending[addr]` bucket,
  `nonReentrant`).
- `endSeason()` — settle final, mint badges (anyone after `seasonEnd`; owner
  early).
- Views: `getHacker`, `getChampion`, `minBidToOutbid`, `previewPending`,
  `hackerIdOf`.
- Champion tracking is **O(1)**: backing only ever rises, so the global champion
  changes only when a hacker's backing tops the current champion's.

**`ChampionBadge.sol`** — soulbound (non-transferable) ERC-721; `Champion` and
`Kingmaker` kinds, minted by `HackerThrone` at season end.

## Frontend (`apps/web`)

Next.js (App Router) + wagmi + viem + RainbowKit, wired to Monad testnet.
Neo-brutalist design system (Tailwind tokens + components): hard offset shadows,
thick borders, marquee ticker, loud flat panels.

- **`/`** — leaderboard. Enumerates `ProfileClaimed` events → multicall
  `getHacker` + champion/pot state, sorted by backing. Live Throne banner with a
  ticking streaming-pot counter; outbid modal (`back()` at the computed min
  bid); withdraw button. Falls back to demo data when no contract is configured,
  so the whole UI is usable pre-deploy.
- **`/claim`** — enter GitHub handle → card preview (`/api/card`) →
  `claimProfile` on-chain.
- **`/api/card`** — builds a hacker card from public GitHub activity (repos,
  stars, languages, topics → skill tags + stats). Rewrites the one-line summary
  with Claude when `ANTHROPIC_API_KEY` is set; deterministic summary otherwise.

## Repo layout

```
packages/contracts   Hardhat + Solidity (HackerThrone, ChampionBadge), tests, deploy
apps/web             Next.js + wagmi/viem/RainbowKit frontend + /api/card
```

## Quick start

```bash
pnpm install
pnpm contracts:test          # 13 contract tests
pnpm contracts:deploy        # deploy to Monad testnet (needs packages/contracts/.env)
pnpm web:dev                 # run the frontend (demo data until addresses are set)
```

### Deploy + wire up

1. `cp packages/contracts/.env.example packages/contracts/.env`, set
   `PRIVATE_KEY` (a throwaway testnet key) and optionally `POT_SEED_MON`.
2. `pnpm contracts:deploy` — prints the `HackerThrone` + `ChampionBadge`
   addresses.
3. `cp apps/web/.env.local.example apps/web/.env.local` and set
   `NEXT_PUBLIC_THRONE_ADDRESS`, `NEXT_PUBLIC_BADGE_ADDRESS`,
   `NEXT_PUBLIC_DEPLOY_BLOCK`.
4. Optional: `ANTHROPIC_API_KEY` (Claude card narrative), `GITHUB_TOKEN`
   (lifts GitHub's 60/hr rate limit), `NEXT_PUBLIC_WALLETCONNECT_ID`.

## Monad testnet

| | |
|---|---|
| Chain ID | **10143** |
| RPC | `https://testnet-rpc.monad.xyz` |
| Explorer | `https://testnet.monadexplorer.com` |
| Faucet | `https://faucet.monad.xyz` |
| Gas token | MON |

## Toolchain notes

- **Hardhat, not Foundry.** The build environment's egress policy blocks
  Foundry's installer and `binaries.soliditylang.org`, so solc is supplied
  locally via the npm `solc` package (WASM) through a `hardhat.config.ts`
  subtask override. Deploys to Monad work normally — only the tooling binaries
  were blocked.
- **GitHub API at build time.** In the sandbox `api.github.com` may be blocked,
  so `/api/card` falls back to its deterministic path there; it works normally
  in a real deployment.
# CrackedBid
