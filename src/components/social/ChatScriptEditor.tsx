"use client";

import { useState } from "react";
import { parseBulkChatScript } from "@/lib/social/chat-scripts";
import {
  CHAT_REACTION_OPTIONS,
  type ChatTurn,
} from "@/lib/social/chat-types";

export interface ChatScriptEditorProps {
  turns: ChatTurn[];
  onChangeTurns: (next: ChatTurn[]) => void;
}

export function ChatScriptEditor({
  turns,
  onChangeTurns,
}: ChatScriptEditorProps) {
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState("");

  const handleOpenBulk = () => {
    const serialized = turns
      .map((t) => `${t.sender === "me" ? "ME" : "THEM"}: ${t.text}`)
      .join("\n");
    setBulkText(serialized);
    setBulkOpen((prev) => !prev);
  };

  const handleApplyBulk = () => {
    const parsed = parseBulkChatScript(bulkText);
    if (parsed.length > 0) {
      onChangeTurns(parsed);
      setBulkOpen(false);
    }
  };
  const updateTurn = (id: string, patch: Partial<ChatTurn>) => {
    onChangeTurns(
      turns.map((t) => (t.id === id ? { ...t, ...patch } : t))
    );
  };

  const addTurn = (sender: "them" | "me") => {
    if (turns.length >= 16) return;
    const next: ChatTurn = {
      id: `turn-${Date.now()}-${turns.length + 1}`,
      sender,
      text: sender === "them" ? "New incoming message" : "New reply",
      reaction: "none",
      delaySec: 1.0,
    };
    onChangeTurns([...turns, next]);
  };

  const removeTurn = (id: string) => {
    if (turns.length <= 1) return;
    onChangeTurns(turns.filter((t) => t.id !== id));
  };

  const moveTurn = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= turns.length) return;
    const copy = [...turns];
    const current = copy[index]!;
    copy[index] = copy[target]!;
    copy[target] = current;
    onChangeTurns(copy);
  };

  return (
    <div className="space-y-3 rounded-[12px] border border-[var(--rule)] bg-[var(--card)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--quiet-ink)]">
          Dialogue Script ({turns.length} / 16 turns)
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleOpenBulk}
            className="rounded-full border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1 font-mono text-[10px] font-medium text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
          >
            {bulkOpen ? "Close Paste" : "Bulk Paste"}
          </button>
          <button
            type="button"
            disabled={turns.length >= 16}
            onClick={() => addTurn("them")}
            className="rounded-full border border-[var(--rule-strong)] bg-[var(--paper)] px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-40"
          >
            + Them
          </button>
          <button
            type="button"
            disabled={turns.length >= 16}
            onClick={() => addTurn("me")}
            className="rounded-full border border-[var(--highlight)] bg-[var(--highlight-soft)] px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--highlight)] hover:opacity-90 disabled:opacity-40"
          >
            + Me
          </button>
        </div>
      </div>

      {bulkOpen && (
        <div className="space-y-2 rounded-[10px] border border-[var(--rule-strong)] bg-[var(--panel)] p-3">
          <p className="font-mono text-[10px] text-[var(--muted-ink)]">
            One turn per line prefixed with THEM: or ME:
          </p>
          <textarea
            rows={5}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={"THEM: Did it ship?\nME: Live in production."}
            className="w-full rounded-[8px] border border-[var(--rule)] bg-[var(--card)] p-2 font-mono text-xs text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setBulkOpen(false)}
              className="rounded-full border border-[var(--rule)] px-3 py-1 font-mono text-[10px] text-[var(--muted-ink)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApplyBulk}
              className="rounded-full bg-[var(--highlight)] px-3.5 py-1 font-mono text-[10px] font-semibold text-[#fbf8f3]"
            >
              Apply Script
            </button>
          </div>
        </div>
      )}

      <div className="max-h-[400px] space-y-2.5 overflow-y-auto pr-1">
        {turns.map((turn, idx) => {
          const isMe = turn.sender === "me";
          return (
            <div
              key={turn.id}
              className="space-y-2 rounded-[10px] border border-[var(--rule)] bg-[var(--paper)] p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] text-[var(--quiet-ink)]">
                    #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateTurn(turn.id, {
                        sender: isMe ? "them" : "me",
                      })
                    }
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                      isMe
                        ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                        : "border-[var(--rule-strong)] bg-[var(--card)] text-[var(--ink)]"
                    }`}
                  >
                    {isMe ? "ME (Right)" : "THEM (Left)"}
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <label className="flex items-center gap-1 font-mono text-[10px] text-[var(--muted-ink)]">
                    <span>Delay</span>
                    <input
                      type="number"
                      min={0.3}
                      max={4}
                      step={0.1}
                      value={turn.delaySec}
                      onChange={(e) =>
                        updateTurn(turn.id, {
                          delaySec: Number(e.target.value) || 0.8,
                        })
                      }
                      className="w-12 rounded-[6px] border border-[var(--rule)] bg-[var(--card)] px-1.5 py-0.5 text-center font-mono text-[10px] text-[var(--ink)]"
                    />
                    <span>s</span>
                  </label>
                  <button
                    type="button"
                    disabled={idx === 0}
                    aria-label={`Move message ${idx + 1} up`}
                    onClick={() => moveTurn(idx, -1)}
                    className="rounded-[6px] border border-[var(--rule)] bg-[var(--card)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink)] disabled:opacity-35"
                  >
                    Up
                  </button>
                  <button
                    type="button"
                    disabled={idx === turns.length - 1}
                    aria-label={`Move message ${idx + 1} down`}
                    onClick={() => moveTurn(idx, 1)}
                    className="rounded-[6px] border border-[var(--rule)] bg-[var(--card)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink)] disabled:opacity-35"
                  >
                    Dn
                  </button>
                  <button
                    type="button"
                    disabled={turns.length <= 1}
                    aria-label={`Delete message ${idx + 1}`}
                    onClick={() => removeTurn(turn.id)}
                    className="rounded-[6px] border border-[var(--rule)] bg-[var(--card)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--highlight)] disabled:opacity-35"
                  >
                    Del
                  </button>
                </div>
              </div>

              <textarea
                rows={2}
                maxLength={200}
                aria-label={`Message ${idx + 1} text`}
                value={turn.text}
                onChange={(e) => updateTurn(turn.id, { text: e.target.value })}
                className="w-full rounded-[8px] border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 text-xs text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
              />

              <div className="flex flex-wrap items-center gap-1">
                <span className="mr-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--quiet-ink)]">
                  Tag
                </span>
                {CHAT_REACTION_OPTIONS.map((rx) => {
                  const active = turn.reaction === rx.id;
                  return (
                    <button
                      key={rx.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateTurn(turn.id, { reaction: rx.id })}
                      className={`rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-semibold transition-colors ${
                        active
                          ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                          : "border-[var(--rule)] bg-[var(--card)] text-[var(--muted-ink)] hover:text-[var(--ink)]"
                      }`}
                    >
                      {rx.badgeText || "None"}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
