// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract MoodBoard {
    struct MoodEntry {
        address author;
        uint8 mood; // 1-5 scale
        string note;
        string emoji;
        uint256 timestamp;
    }

    MoodEntry[] public entries;
    mapping(address => uint256[]) private myEntries;
    mapping(address => uint256) public lastCheckin;

    function checkin(uint8 mood, string calldata note, string calldata emoji) external returns (uint256) {
        require(mood >= 1 && mood <= 5, "Mood 1-5");
        uint256 id = entries.length;
        entries.push(MoodEntry(msg.sender, mood, note, emoji, block.timestamp));
        myEntries[msg.sender].push(id);
        lastCheckin[msg.sender] = block.timestamp;
        return id;
    }

    function getEntry(uint256 id) external view returns (MoodEntry memory) { return entries[id]; }
    function getMyEntries() external view returns (uint256[] memory) { return myEntries[msg.sender]; }
    function getRecent(uint256 count) external view returns (MoodEntry[] memory) {
        uint256 total = entries.length;
        uint256 n = count > total ? total : count;
        MoodEntry[] memory result = new MoodEntry[](n);
        for (uint256 i = 0; i < n; i++) result[i] = entries[total - 1 - i];
        return result;
    }
    function getMoodAverage(address user) external view returns (uint256 avg, uint256 total) {
        uint256[] memory ids = myEntries[user];
        if (ids.length == 0) return (0, 0);
        uint256 sum = 0;
        for (uint256 i = 0; i < ids.length; i++) sum += entries[ids[i]].mood;
        return (sum / ids.length, ids.length);
    }
    function totalEntries() external view returns (uint256) { return entries.length; }
}
