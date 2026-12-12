import type { ChatStoryConfig, ChatTurn } from "@/lib/social/chat-types";

export interface ScheduledChatTurn {
  turn: ChatTurn;
  typingStartMs: number;
  typingEndMs: number;
  appearMs: number;
  reactionMs: number;
}

export interface ChatTimeline {
  items: ScheduledChatTurn[];
  totalDurationMs: number;
}

export interface ChatVisibleTurnState {
  turn: ChatTurn;
  enterProgress01: number;
  showReaction: boolean;
}

export interface ChatPlaybackSnapshot {
  visibleTurns: ChatVisibleTurnState[];
  showTypingBubble: boolean;
  typingPhase01: number;
  activeTurnIndex: number;
}

export function buildChatTimeline(config: ChatStoryConfig): ChatTimeline {
  const speedScale = 100 / Math.max(50, config.pacingPct);
  const typingMs = config.showTypingIndicator
    ? Math.round(config.typingDurationMs * speedScale)
    : 0;

  const items: ScheduledChatTurn[] = [];
  let cursorMs = 260;

  for (let i = 0; i < config.turns.length; i += 1) {
    const turn = config.turns[i]!;
    const gapMs = Math.round(turn.delaySec * 1000 * speedScale);

    if (i > 0) {
      cursorMs += Math.max(200, gapMs - (turn.sender === "them" ? typingMs : 0));
    }

    const usesTyping = turn.sender === "them" && typingMs > 0;
    const typingStartMs = cursorMs;
    const typingEndMs = usesTyping ? cursorMs + typingMs : cursorMs;
    const appearMs = typingEndMs;
    const reactionMs = appearMs + Math.round(480 * speedScale);

    items.push({
      turn,
      typingStartMs,
      typingEndMs,
      appearMs,
      reactionMs,
    });

    cursorMs = appearMs + Math.round(320 * speedScale);
  }

  const totalDurationMs = Math.max(1800, cursorMs + 1400);
  return { items, totalDurationMs };
}

export function evaluateChatTimelineAt(
  timeline: ChatTimeline,
  elapsedMs: number
): ChatPlaybackSnapshot {
  const t = Math.max(0, elapsedMs);
  const visibleTurns: ChatVisibleTurnState[] = [];
  let showTypingBubble = false;
  let typingPhase01 = 0;
  let activeTurnIndex = -1;

  for (let i = 0; i < timeline.items.length; i += 1) {
    const item = timeline.items[i]!;
    if (t >= item.appearMs) {
      const enterProgress01 = Math.max(
        0,
        Math.min(1, (t - item.appearMs) / 280)
      );
      visibleTurns.push({
        turn: item.turn,
        enterProgress01,
        showReaction:
          item.turn.reaction !== "none" && t >= item.reactionMs,
      });
      activeTurnIndex = i;
    } else if (
      item.typingEndMs > item.typingStartMs &&
      t >= item.typingStartMs &&
      t < item.typingEndMs
    ) {
      showTypingBubble = true;
      typingPhase01 =
        (t - item.typingStartMs) /
        Math.max(1, item.typingEndMs - item.typingStartMs);
      activeTurnIndex = i;
      break;
    }
  }

  return {
    visibleTurns,
    showTypingBubble,
    typingPhase01,
    activeTurnIndex,
  };
}
