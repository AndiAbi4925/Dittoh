import type { ChatStoryConfig, ChatTurn } from "@/lib/social/chat-types";

export interface StarterChatScript {
  id: string;
  label: string;
  contactName: string;
  contactSubtitle: string;
  turns: ChatTurn[];
}

export const STARTER_CHAT_SCRIPTS: readonly StarterChatScript[] = [
  {
    id: "product-launch",
    label: "Launch Day",
    contactName: "Maya Lin",
    contactSubtitle: "Active now",
    turns: [
      {
        id: "pl-1",
        sender: "them",
        text: "Did the 4K launch video finish rendering yet?",
        reaction: "none",
        delaySec: 0.8,
      },
      {
        id: "pl-2",
        sender: "me",
        text: "Just wrapped! Burned captions and exported locally in 11 seconds.",
        reaction: "fire",
        delaySec: 1.1,
      },
      {
        id: "pl-3",
        sender: "them",
        text: "Wait, without uploading the raw footage anywhere?",
        reaction: "none",
        delaySec: 1.0,
      },
      {
        id: "pl-4",
        sender: "me",
        text: "Zero uploads. Everything stayed inside one browser tab.",
        reaction: "100",
        delaySec: 1.1,
      },
    ],
  },
  {
    id: "client-signoff",
    label: "Client Review",
    contactName: "David Park",
    contactSubtitle: "Design Lead",
    turns: [
      {
        id: "cs-1",
        sender: "them",
        text: "Can we make the sticker border thicker and try warm kraft stock?",
        reaction: "none",
        delaySec: 0.9,
      },
      {
        id: "cs-2",
        sender: "me",
        text: "Dialed border to 28px and switched to perforated postage stock.",
        reaction: "like",
        delaySec: 1.0,
      },
      {
        id: "cs-3",
        sender: "them",
        text: "That looks print-ready. Send the 4K PNG over.",
        reaction: "heart",
        delaySec: 1.1,
      },
    ],
  },
  {
    id: "midnight-hotfix",
    label: "Dev Channel",
    contactName: "#launch-notes",
    contactSubtitle: "4 online",
    turns: [
      {
        id: "mh-1",
        sender: "them",
        text: "All 30 local tools pass offline PWA cache check on airplane mode.",
        reaction: "100",
        delaySec: 0.8,
      },
      {
        id: "mh-2",
        sender: "me",
        text: "Merging to main now. Deployment bundle dropped under 200 MB too.",
        reaction: "fire",
        delaySec: 1.1,
      },
      {
        id: "mh-3",
        sender: "them",
        text: "Cleanest release week we have had all year.",
        reaction: "haha",
        delaySec: 1.0,
      },
    ],
  },
  {
    id: "travel-reveal",
    label: "Vlog Hook",
    contactName: "Rina Sato",
    contactSubtitle: "Tokyo, JP",
    turns: [
      {
        id: "tr-1",
        sender: "them",
        text: "Where did you shoot that night street intro?",
        reaction: "none",
        delaySec: 0.8,
      },
      {
        id: "tr-2",
        sender: "me",
        text: "Back alley right behind Shibuya Station at 5:30 AM.",
        reaction: "heart",
        delaySec: 1.1,
      },
      {
        id: "tr-3",
        sender: "them",
        text: "Drop the location pin overlay in the Reel!",
        reaction: "like",
        delaySec: 1.0,
      },
    ],
  },
];

export const DEFAULT_CHAT_STORY_CONFIG: ChatStoryConfig = {
  platform: "imessage-dark",
  aspect: "9:16",
  contactName: STARTER_CHAT_SCRIPTS[0]!.contactName,
  contactSubtitle: STARTER_CHAT_SCRIPTS[0]!.contactSubtitle,
  showHeader: true,
  showComposer: true,
  showTypingIndicator: true,
  transparentStage: false,
  pacingPct: 100,
  typingDurationMs: 750,
  fontScalePct: 100,
  bubbleRadiusPx: 22,
  turns: STARTER_CHAT_SCRIPTS[0]!.turns.map((t) => ({ ...t })),
};

/**
 * Parses lines formatted as `THEM: Hello` or `ME: Hi back` into typed turns.
 */
export function parseBulkChatScript(raw: string): ChatTurn[] {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const turns: ChatTurn[] = [];
  for (let i = 0; i < lines.length && turns.length < 16; i += 1) {
    const line = lines[i]!;
    const match = /^(me|them|left|right)\s*:\s*(.+)$/i.exec(line);
    if (match) {
      const tag = match[1]!.toLowerCase();
      const sender = tag === "me" || tag === "right" ? "me" : "them";
      const body = match[2]!.trim().slice(0, 200);
      if (body) {
        turns.push({
          id: `parsed-${i + 1}`,
          sender,
          text: body,
          reaction: "none",
          delaySec: 1.0,
        });
      }
    } else {
      turns.push({
        id: `parsed-${i + 1}`,
        sender: i % 2 === 0 ? "them" : "me",
        text: line.slice(0, 200),
        reaction: "none",
        delaySec: 1.0,
      });
    }
  }
  return turns;
}
