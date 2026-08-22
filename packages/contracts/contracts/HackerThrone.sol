// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {ChampionBadge} from "./ChampionBadge.sol";

/// @title HackerThrone
/// @notice A live on-chain outbid leaderboard for Monad Hackers.
///
/// Hackers claim a profile (keyed by a hash of their GitHub handle). Anyone can
/// `back` a hacker with MON; the highest backing puts that hacker at #1 — the
/// Throne. To take a hacker's slot you must outbid their current top backer, who
/// is then refunded their stake (pull-payment). While a hacker holds the Throne,
/// a prize pot streams MON per second, split between the champion's dev and the
/// champion's current top backer.
///
/// @dev Champion tracking is O(1): every bid must strictly exceed the current
/// backing, so a hacker's backing is monotonically increasing and the global
/// champion can only change when some hacker's backing rises above it. Throne
/// rewards accrue lazily (MasterChef-style) — `_settle` credits the current
/// beneficiaries for the elapsed time on every state change.
contract HackerThrone is Ownable, ReentrancyGuard {
    // ----------------------------------------------------------------------
    // Types
    // ----------------------------------------------------------------------

    struct Hacker {
        address dev; // profile owner, earns the dev share
        bool exists;
        address topBacker; // current highest backer
        uint256 topAmount; // current backing (their refundable stake)
        uint256 throneSeconds; // cumulative seconds spent at #1
        string handle; // GitHub handle (normalized lowercase, off-chain)
    }

    // ----------------------------------------------------------------------
    // Config (immutable — no rug levers)
    // ----------------------------------------------------------------------

    uint256 public constant BPS = 10_000;

    uint256 public immutable rakeBps; // % of each bid that feeds the pot
    uint256 public immutable devFeeBps; // % of each bid paid to the hacker's dev
    uint256 public immutable throneDevShareBps; // dev's split of the throne stream
    uint256 public immutable minIncrementBps; // min % a bid must beat the current backing by
    uint256 public immutable rewardPerSecond; // throne stream rate (clamped to pot)

    uint256 public immutable seasonId;
    uint256 public immutable seasonEnd; // unix ts after which backing closes

    ChampionBadge public immutable badge;

    // ----------------------------------------------------------------------
    // State
    // ----------------------------------------------------------------------

    mapping(bytes32 => Hacker) private hackers;

    /// @notice MON owed to an address (refunds + throne rewards). Pull with `withdraw`.
    mapping(address => uint256) public pending;

    /// @notice Reward pot balance (seed + rake). Kept separate from refundable stakes.
    uint256 public potBalance;

    // Throne bookkeeping
    bytes32 public championHacker;
    address public championDev;
    address public championBacker;
    uint256 public championAmount;
    uint256 public lastAccrual; // last time throne rewards were settled
    uint256 public reignStart; // when the current champion took the throne

    bool public ended;

    // ----------------------------------------------------------------------
    // Events
    // ----------------------------------------------------------------------

    event ProfileClaimed(bytes32 indexed hackerId, address indexed dev, string handle);
    event Backed(
        bytes32 indexed hackerId,
        address indexed backer,
        uint256 stake,
        uint256 bid,
        address prevBacker,
        uint256 prevAmount
    );
    event ChampionChanged(bytes32 indexed hackerId, address indexed backer, address indexed dev, uint256 amount);
    event ThroneSettled(bytes32 indexed hackerId, uint256 elapsed, uint256 devReward, uint256 backerReward);
    event PotFunded(address indexed from, uint256 amount);
    event Withdrawn(address indexed to, uint256 amount);
    event SeasonEnded(bytes32 indexed championHacker, address champion, address kingmaker, uint256 season);

    // ----------------------------------------------------------------------
    // Constructor
    // ----------------------------------------------------------------------

    /// @param seasonDuration    length of the season in seconds
    /// @param _rakeBps          % of each bid routed to the pot
    /// @param _devFeeBps        % of each bid paid to the hacker's dev
    /// @param _throneDevShareBps dev's split of the streaming throne reward
    /// @param _minIncrementBps  min % a new bid must beat the current backing by
    /// @param _rewardPerSecond  throne stream rate in wei/second (clamped to pot)
    constructor(
        uint256 seasonDuration,
        uint256 _rakeBps,
        uint256 _devFeeBps,
        uint256 _throneDevShareBps,
        uint256 _minIncrementBps,
        uint256 _rewardPerSecond
    ) payable Ownable(msg.sender) {
        require(seasonDuration > 0, "bad duration");
        require(_rakeBps + _devFeeBps < BPS, "fees too high");
        // Keep rake >= devFee so self-backing to farm the dev fee is never profitable.
        require(_rakeBps >= _devFeeBps, "rake < devFee");
        require(_throneDevShareBps <= BPS, "bad dev share");

        rakeBps = _rakeBps;
        devFeeBps = _devFeeBps;
        throneDevShareBps = _throneDevShareBps;
        minIncrementBps = _minIncrementBps;
        rewardPerSecond = _rewardPerSecond;

        seasonId = 1;
        seasonEnd = block.timestamp + seasonDuration;
        lastAccrual = block.timestamp;

        badge = new ChampionBadge(address(this));

        if (msg.value > 0) {
            potBalance = msg.value;
            emit PotFunded(msg.sender, msg.value);
        }
    }

    // ----------------------------------------------------------------------
    // Profiles
    // ----------------------------------------------------------------------

    /// @notice Claim a hacker profile for a GitHub handle. The on-chain id is the
    ///         keccak hash of the handle, so anyone can derive it off-chain. The
    ///         handle string is stored + emitted so clients can list the board
    ///         with no separate database. First claim wins for the hackathon.
    function claimProfile(string calldata handle) external returns (bytes32 hackerId) {
        uint256 len = bytes(handle).length;
        require(len > 0 && len <= 39, "bad handle"); // 39 = GitHub max
        hackerId = keccak256(bytes(handle));
        Hacker storage h = hackers[hackerId];
        require(!h.exists, "claimed");
        h.exists = true;
        h.dev = msg.sender;
        h.handle = handle;
        emit ProfileClaimed(hackerId, msg.sender, handle);
    }

    // ----------------------------------------------------------------------
    // Backing / outbidding
    // ----------------------------------------------------------------------

    /// @notice Back a hacker. Must outbid their current top backer. The previous
    ///         backer is refunded their stake (pull). A rake feeds the pot and a
    ///         dev fee pays the hacker; the remainder is your refundable stake.
    function back(bytes32 hackerId) external payable nonReentrant {
        require(!ended && block.timestamp < seasonEnd, "season over");
        Hacker storage h = hackers[hackerId];
        require(h.exists, "no profile");
        uint256 bid = msg.value;
        require(bid > 0, "no bid");

        // Settle throne rewards for the outgoing beneficiaries before any change.
        _settle();

        uint256 prevAmount = h.topAmount;
        address prevBacker = h.topBacker;

        uint256 fee = (bid * rakeBps) / BPS;
        uint256 devCut = (bid * devFeeBps) / BPS;
        uint256 stake = bid - fee - devCut;

        uint256 minInc = (prevAmount * minIncrementBps) / BPS;
        require(stake > prevAmount + minInc, "bid too low");

        // Refund the outbid backer (pull-payment) and pay the dev their cut.
        if (prevBacker != address(0)) {
            pending[prevBacker] += prevAmount;
        }
        if (devCut > 0) {
            pending[h.dev] += devCut;
        }
        potBalance += fee;

        h.topBacker = msg.sender;
        h.topAmount = stake;

        emit Backed(hackerId, msg.sender, stake, bid, prevBacker, prevAmount);

        // Update the Throne. Backing only rises, so the champion changes only
        // when this hacker's new stake tops the current champion amount, or when
        // this hacker *is* the champion (its backing rose / its backer changed).
        if (hackerId == championHacker) {
            championAmount = stake;
            championBacker = msg.sender;
            emit ChampionChanged(hackerId, msg.sender, h.dev, stake);
        } else if (stake > championAmount) {
            championHacker = hackerId;
            championDev = h.dev;
            championBacker = msg.sender;
            championAmount = stake;
            reignStart = block.timestamp;
            emit ChampionChanged(hackerId, msg.sender, h.dev, stake);
        }
    }

    // ----------------------------------------------------------------------
    // Throne accrual
    // ----------------------------------------------------------------------

    /// @notice Force settlement of throne rewards up to now. Anyone may call it
    ///         so a long-reigning champion's rewards get credited without a bid.
    function settle() external {
        _settle();
    }

    function _settle() internal {
        uint256 nowTs = block.timestamp < seasonEnd ? block.timestamp : seasonEnd;
        if (nowTs <= lastAccrual) return;

        uint256 elapsed = nowTs - lastAccrual;
        lastAccrual = nowTs;

        if (championHacker == bytes32(0)) return; // no one on the throne yet

        hackers[championHacker].throneSeconds += elapsed;

        uint256 reward = elapsed * rewardPerSecond;
        if (reward > potBalance) reward = potBalance;
        if (reward == 0) return;

        potBalance -= reward;
        uint256 devReward = (reward * throneDevShareBps) / BPS;
        uint256 backerReward = reward - devReward;

        pending[championDev] += devReward;
        pending[championBacker] += backerReward;

        emit ThroneSettled(championHacker, elapsed, devReward, backerReward);
    }

    // ----------------------------------------------------------------------
    // Pot funding & withdrawals
    // ----------------------------------------------------------------------

    /// @notice Add MON to the prize pot (sponsors / hackathon organizers).
    function fund() external payable {
        require(msg.value > 0, "no value");
        potBalance += msg.value;
        emit PotFunded(msg.sender, msg.value);
    }

    /// @notice Withdraw everything owed to you (refunds + throne rewards).
    function withdraw() external nonReentrant {
        uint256 amt = pending[msg.sender];
        require(amt > 0, "nothing owed");
        pending[msg.sender] = 0;
        (bool ok, ) = msg.sender.call{value: amt}("");
        require(ok, "transfer failed");
        emit Withdrawn(msg.sender, amt);
    }

    // ----------------------------------------------------------------------
    // Season end
    // ----------------------------------------------------------------------

    /// @notice End the season, settle final rewards, and mint the soulbound
    ///         Champion + Kingmaker badges. Callable by anyone once time is up,
    ///         or early by the owner.
    function endSeason() external nonReentrant {
        require(!ended, "ended");
        require(block.timestamp >= seasonEnd || msg.sender == owner(), "not over");
        _settle();
        ended = true;

        address champion = address(0);
        address kingmaker = address(0);
        if (championHacker != bytes32(0)) {
            champion = championDev;
            kingmaker = championBacker;
            badge.mint(champion, ChampionBadge.Kind.Champion, seasonId);
            badge.mint(kingmaker, ChampionBadge.Kind.Kingmaker, seasonId);
        }
        emit SeasonEnded(championHacker, champion, kingmaker, seasonId);
    }

    // ----------------------------------------------------------------------
    // Views
    // ----------------------------------------------------------------------

    function getHacker(
        bytes32 hackerId
    )
        external
        view
        returns (
            address dev,
            bool exists,
            address topBacker,
            uint256 topAmount,
            uint256 throneSeconds,
            string memory handle
        )
    {
        Hacker storage h = hackers[hackerId];
        return (h.dev, h.exists, h.topBacker, h.topAmount, h.throneSeconds, h.handle);
    }

    /// @notice Convenience: the on-chain id for a handle (keccak of the string).
    function hackerIdOf(string calldata handle) external pure returns (bytes32) {
        return keccak256(bytes(handle));
    }

    function getChampion()
        external
        view
        returns (bytes32 hackerId, address dev, address backer, uint256 amount, uint256 heldSince)
    {
        return (championHacker, championDev, championBacker, championAmount, reignStart);
    }

    /// @notice The minimum bid (in wei of msg.value) needed to outbid a hacker's
    ///         current backing, accounting for rake + dev fee + min increment.
    function minBidToOutbid(bytes32 hackerId) external view returns (uint256) {
        uint256 prevAmount = hackers[hackerId].topAmount;
        uint256 minInc = (prevAmount * minIncrementBps) / BPS;
        uint256 neededStake = prevAmount + minInc + 1; // strictly greater
        // stake = bid * (BPS - rake - devFee) / BPS  =>  bid = ceil(neededStake * BPS / keep)
        uint256 keep = BPS - rakeBps - devFeeBps;
        return (neededStake * BPS + keep - 1) / keep;
    }

    /// @notice Pending payout for `who`, including throne rewards accrued but not
    ///         yet settled (so the UI can show live earnings without a tx).
    function previewPending(address who) external view returns (uint256) {
        uint256 base = pending[who];
        if (championHacker == bytes32(0)) return base;

        uint256 nowTs = block.timestamp < seasonEnd ? block.timestamp : seasonEnd;
        if (nowTs <= lastAccrual) return base;

        uint256 reward = (nowTs - lastAccrual) * rewardPerSecond;
        if (reward > potBalance) reward = potBalance;
        if (reward == 0) return base;

        uint256 devReward = (reward * throneDevShareBps) / BPS;
        uint256 backerReward = reward - devReward;
        if (who == championDev) base += devReward;
        if (who == championBacker) base += backerReward;
        return base;
    }
}
