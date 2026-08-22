// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title ChampionBadge
/// @notice Soulbound (non-transferable) badge awarded at the end of a CrackedBid
///         season to the CHAMPION — the hacker with the most backing at season end.
/// @dev Minting is restricted to the owner, which is the HackerBoard contract.
contract ChampionBadge is ERC721, Ownable {
    enum Kind {
        Champion
    }

    uint256 public nextId = 1;

    mapping(uint256 => Kind) public kindOf;
    mapping(uint256 => uint256) public seasonOf;

    event BadgeMinted(address indexed to, uint256 indexed tokenId, Kind kind, uint256 indexed season);

    constructor(address initialOwner) ERC721("CrackedBid Champion", "CRACKED") Ownable(initialOwner) {}

    /// @notice Mint a soulbound badge. Only callable by the owner (HackerBoard).
    function mint(address to, Kind kind, uint256 season) external onlyOwner returns (uint256 tokenId) {
        tokenId = nextId++;
        kindOf[tokenId] = kind;
        seasonOf[tokenId] = season;
        _safeMint(to, tokenId);
        emit BadgeMinted(to, tokenId, kind, season);
    }

    /// @dev Soulbound: allow mint (from == 0) and burn (to == 0), block transfers.
    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        address from = _ownerOf(tokenId);
        if (from != address(0) && to != address(0)) {
            revert("ChampionBadge: soulbound, non-transferable");
        }
        return super._update(to, tokenId, auth);
    }

    function _baseURI() internal pure override returns (string memory) {
        return "https://crackedbid.xyz/badge/";
    }
}
