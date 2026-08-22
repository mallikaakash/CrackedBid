// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {ChampionBadge} from "./ChampionBadge.sol";

/// @title HackerBoard
/// @notice A live public-tipping leaderboard for Monad Hackers.
///
/// Hackers claim a profile (keyed by a hash of their GitHub handle). Two kinds of
/// backing raise a hacker's total:
///   - **Self-stake**: the hacker backs themselves → the MON goes to the
///     deployer/owner wallet (non-refundable). It signals conviction. It cannot
///     be spammed for free because the money actually leaves the hacker.
///   - **Community backing**: anyone else backs a hacker → the MON is forwarded
///     straight to that hacker's wallet (pure patronage).
/// Both add to the hacker's `backing`, which ranks the board.
///
/// At season end the top 10 hackers by backing split the prize pool by a fixed
/// decay schedule, and #1 mints a soulbound "Hacker of the Blitz" badge. Winner
/// selection is done trustlessly on-chain (no submitted ordering to trust).
contract HackerBoard is Ownable, ReentrancyGuard {
    struct Hacker {
        address dev;
        bool exists;
        uint256 backing; // total that ranks them (self-stake + community)
        uint256 selfStake; // portion the hacker staked on themselves (→ pool)
        uint256 communityBacking; // portion from others (→ their wallet)
        uint32 backerCount; // distinct community backers
        string handle;
    }

    uint256 public constant BPS = 10_000;

    /// Prize split for ranks 1..10 (sums to 10000).
    uint16[10] public SHARES = [3000, 2000, 1400, 1000, 700, 500, 400, 300, 200, 500];

    uint256 public immutable seasonId;
    uint256 public immutable seasonEnd;
    ChampionBadge public immutable badge;

    mapping(bytes32 => Hacker) private hackers;
    mapping(bytes32 => mapping(address => uint256)) public contributed; // id => backer => total
    bytes32[] public hackerIds; // enumerable — the whole board, no log-scanning needed

    uint256 public prizePool;
    mapping(address => uint256) public pending; // prize payouts (pull)
    bool public finalized;

    event ProfileClaimed(bytes32 indexed hackerId, address indexed dev, string handle);
    event Backed(
        bytes32 indexed hackerId,
        address indexed backer,
        uint256 amount,
        bool selfStake,
        uint256 newBacking
    );
    event PoolFunded(address indexed from, uint256 amount);
    event Finalized(bytes32[] top, uint256[] payouts);
    event Withdrawn(address indexed to, uint256 amount);

    constructor(uint256 seasonDuration) payable Ownable(msg.sender) {
        require(seasonDuration > 0, "bad duration");
        seasonId = 1;
        seasonEnd = block.timestamp + seasonDuration;
        badge = new ChampionBadge(address(this));
        if (msg.value > 0) {
            prizePool = msg.value;
            emit PoolFunded(msg.sender, msg.value);
        }
    }

    // ---------------------------------------------------------------- profiles
    function claimProfile(string calldata handle) external returns (bytes32 hackerId) {
        uint256 len = bytes(handle).length;
        require(len > 0 && len <= 39, "bad handle");
        hackerId = keccak256(bytes(handle));
        Hacker storage h = hackers[hackerId];
        require(!h.exists, "claimed");
        h.exists = true;
        h.dev = msg.sender;
        h.handle = handle;
        hackerIds.push(hackerId);
        emit ProfileClaimed(hackerId, msg.sender, handle);
    }

    // ------------------------------------------------------------- backing
    /// @notice Back a hacker. If you are the hacker, your MON seeds the prize
    ///         pool (self-conviction); otherwise it's forwarded to the hacker.
    function back(bytes32 hackerId) external payable nonReentrant {
        require(!finalized && block.timestamp < seasonEnd, "closed");
        Hacker storage h = hackers[hackerId];
        require(h.exists, "no profile");
        uint256 amount = msg.value;
        require(amount > 0, "no value");

        if (msg.sender == h.dev) {
            // self-stake → the deployer/owner wallet (non-refundable). It leaves
            // the hacker so it can't be spammed for free, and it ranks them.
            h.selfStake += amount;
            (bool sent, ) = owner().call{value: amount}("");
            require(sent, "owner forward failed");
        } else {
            // community backing → straight to the hacker's wallet
            if (contributed[hackerId][msg.sender] == 0) h.backerCount += 1;
            h.communityBacking += amount;
            (bool ok, ) = h.dev.call{value: amount}("");
            require(ok, "forward failed");
        }

        contributed[hackerId][msg.sender] += amount;
        h.backing += amount;
        emit Backed(hackerId, msg.sender, amount, msg.sender == h.dev, h.backing);
    }

    /// @notice Add MON to the prize pool (sponsors / organizers).
    function fund() external payable {
        require(msg.value > 0, "no value");
        prizePool += msg.value;
        emit PoolFunded(msg.sender, msg.value);
    }

    // ------------------------------------------------------------- finalize
    /// @notice End the season and pay the top 10 by backing from the pool.
    ///         Trustless: the winners are selected on-chain by scanning the
    ///         enumerable board — no ordering is submitted or trusted. Callable
    ///         by anyone once time is up, or early by the owner.
    function finalize() external nonReentrant {
        require(!finalized, "done");
        require(block.timestamp >= seasonEnd || msg.sender == owner(), "not over");
        finalized = true;

        uint256 n = hackerIds.length;
        uint256 winners = n < 10 ? n : 10;
        bool[] memory picked = new bool[](n);

        bytes32[] memory top = new bytes32[](winners);
        uint256[] memory payouts = new uint256[](winners);
        uint256 pool = prizePool;

        for (uint256 rank = 0; rank < winners; rank++) {
            // find the highest-backing hacker not yet picked
            int256 best = -1;
            uint256 bestBacking = 0;
            for (uint256 i = 0; i < n; i++) {
                if (picked[i]) continue;
                uint256 b = hackers[hackerIds[i]].backing;
                if (best == -1 || b > bestBacking) {
                    best = int256(i);
                    bestBacking = b;
                }
            }
            uint256 idx = uint256(best);
            picked[idx] = true;
            bytes32 id = hackerIds[idx];
            top[rank] = id;

            uint256 payout = (pool * SHARES[rank]) / BPS;
            payouts[rank] = payout;
            if (payout > 0) pending[hackers[id].dev] += payout;
            prizePool -= payout;

            if (rank == 0) {
                badge.mint(hackers[id].dev, ChampionBadge.Kind.Champion, seasonId);
            }
        }

        emit Finalized(top, payouts);
    }

    /// @notice Withdraw prize winnings (pull-payment).
    function withdraw() external nonReentrant {
        uint256 amt = pending[msg.sender];
        require(amt > 0, "nothing owed");
        pending[msg.sender] = 0;
        (bool ok, ) = msg.sender.call{value: amt}("");
        require(ok, "transfer failed");
        emit Withdrawn(msg.sender, amt);
    }

    // ------------------------------------------------------------- views
    function hackerCount() external view returns (uint256) {
        return hackerIds.length;
    }

    function getHacker(
        bytes32 hackerId
    )
        external
        view
        returns (
            address dev,
            bool exists,
            uint256 backing,
            uint256 selfStake,
            uint256 communityBacking,
            uint32 backerCount,
            string memory handle
        )
    {
        Hacker storage h = hackers[hackerId];
        return (h.dev, h.exists, h.backing, h.selfStake, h.communityBacking, h.backerCount, h.handle);
    }

    /// @notice All hacker ids (small board — cheap to read in one call).
    function allHackerIds() external view returns (bytes32[] memory) {
        return hackerIds;
    }

    function hackerIdOf(string calldata handle) external pure returns (bytes32) {
        return keccak256(bytes(handle));
    }
}
