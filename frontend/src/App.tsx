import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#f9a8d4";

const ABI = [
  { name: "checkin", type: "function", stateMutability: "nonpayable", inputs: [{ name: "mood", type: "uint8" }, { name: "note", type: "string" }, { name: "emoji", type: "string" }], outputs: [{ type: "uint256" }] },
  { name: "getEntry", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "author", type: "address" }, { name: "mood", type: "uint8" }, { name: "note", type: "string" }, { name: "emoji", type: "string" }, { name: "timestamp", type: "uint256" }] }] },
  { name: "getRecent", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ type: "tuple[]", components: [{ name: "author", type: "address" }, { name: "mood", type: "uint8" }, { name: "note", type: "string" }, { name: "emoji", type: "string" }, { name: "timestamp", type: "uint256" }] }] },
  { name: "getMoodAverage", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ type: "uint256" }, { type: "uint256" }] },
  { name: "getMyEntries", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "totalEntries", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const MOODS = [{ val: 1, emoji: "😔", label: "Sad", color: "#3b82f6" }, { val: 2, emoji: "😕", label: "Low", color: "#8b5cf6" }, { val: 3, emoji: "😐", label: "Okay", color: "#f59e0b" }, { val: 4, emoji: "🙂", label: "Good", color: "#10b981" }, { val: 5, emoji: "😄", label: "Great", color: "#ec4899" }];

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14 },
};

type Entry = { author: string; mood: number; note: string; emoji: string; timestamp: bigint };

export default function App() {
  const { isConnected, address } = useAccount();
  const [tab, setTab] = useState<"feed" | "checkin">("feed");
  const [mood, setMood] = useState(3); const [note, setNote] = useState(""); const [emoji, setEmoji] = useState("😊");
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: recent } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecent", args: [20n] });
  const { data: avg } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMoodAverage", args: [address ?? "0x0000000000000000000000000000000000000000"] });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalEntries" });

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>💭 MoodBoard</div><div style={{ fontSize: 13, color: "#64748b" }}>Track your vibes on-chain • {total?.toString() ?? 0} check-ins</div></div>
        <ConnectButton />
      </div>
      {isConnected && avg && (avg as bigint[])[1] > 0n && (
        <div style={{ ...s.card, background: "#0f172a", marginBottom: 24, display: "flex", gap: 24 }}>
          <div><div style={{ fontSize: 12, color: "#64748b" }}>Your avg mood</div><div style={{ fontSize: 32 }}>{MOODS[Math.round(Number((avg as bigint[])[0])) - 1]?.emoji ?? "😐"}</div></div>
          <div><div style={{ fontSize: 12, color: "#64748b" }}>Check-ins</div><div style={{ fontSize: 24, fontWeight: 700, color: ACCENT }}>{(avg as bigint[])[1].toString()}</div></div>
        </div>
      )}
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to track your mood</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "feed")} onClick={() => setTab("feed")}>Community Feed</button>
            <button style={s.tab(tab === "checkin")} onClick={() => setTab("checkin")}>Check In</button>
          </div>
          {tab === "feed" && (
            <div>{(recent as Entry[])?.map((e, i) => (
              <div key={i} style={s.card}>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <span style={{ fontSize: 28 }}>{e.emoji || MOODS[e.mood - 1]?.emoji}</span>
                  <div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: MOODS[e.mood - 1]?.color }}>{MOODS[e.mood - 1]?.label}</span>
                      <span style={{ fontSize: 11, color: "#64748b" }}>{e.author.slice(0, 8)}...</span>
                    </div>
                    {e.note && <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 2 }}>{e.note}</div>}
                  </div>
                </div>
              </div>
            )) ?? <div style={{ color: "#64748b", padding: 20 }}>No check-ins yet</div>}
            </div>
          )}
          {tab === "checkin" && (
            <div style={s.card}>
              <label style={s.label}>How are you feeling?</label>
              <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
                {MOODS.map(m => (
                  <button key={m.val} onClick={() => setMood(m.val)} style={{ flex: 1, padding: "12px 8px", borderRadius: 8, border: `2px solid ${mood === m.val ? m.color : "#1e2533"}`, background: mood === m.val ? m.color + "22" : "#1e2533", cursor: "pointer", textAlign: "center" as const }}>
                    <div style={{ fontSize: 24 }}>{m.emoji}</div>
                    <div style={{ fontSize: 11, color: mood === m.val ? m.color : "#64748b" }}>{m.label}</div>
                  </button>
                ))}
              </div>
              <label style={s.label}>Emoji (optional)</label>
              <input style={s.input} value={emoji} onChange={e => setEmoji(e.target.value)} placeholder="😊" />
              <label style={s.label}>Note (optional)</label>
              <input style={s.input} value={note} onChange={e => setNote(e.target.value)} placeholder="What's on your mind?" />
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "checkin", args: [mood, note, emoji] })} disabled={isPending || confirming}>
                {isPending || confirming ? "Checking in..." : "Check In"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
