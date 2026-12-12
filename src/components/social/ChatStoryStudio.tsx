"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { ChatPlatformControls } from "@/components/social/ChatPlatformControls";
import { ChatScriptEditor } from "@/components/social/ChatScriptEditor";
import { renderChatStoryToCanvas } from "@/lib/social/chat-renderer";
import { DEFAULT_CHAT_STORY_CONFIG } from "@/lib/social/chat-scripts";
import { buildChatTimeline } from "@/lib/social/chat-timeline";
import {
  sanitizeChatStoryConfig,
  type ChatStoryConfig,
} from "@/lib/social/chat-types";

export function ChatStoryStudio() {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [config, setConfig] = useState<ChatStoryConfig>(
    DEFAULT_CHAT_STORY_CONFIG
  );
  const [statusMessage, setStatusMessage] = useState<string>(
    "Loaded 4-turn launch story. Edit messages or export an animated WebM reel."
  );

  const timeline = useMemo(() => buildChatTimeline(config), [config]);

  const patchConfig = useCallback((partial: Partial<ChatStoryConfig>) => {
    setConfig((prev) =>
      sanitizeChatStoryConfig({ ...prev, ...partial }, DEFAULT_CHAT_STORY_CONFIG)
    );
  }, []);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    renderChatStoryToCanvas(canvas, config, {
      elapsedMs: timeline.totalDurationMs,
    });
  }, [config, timeline.totalDurationMs]);

  return (
    <StudioShell
      toolId="social-chat"
      sectionLabel="Design & Social"
      sectionHref="/tools#design"
      title="Animated Chat Story Studio"
      description="Write multi-turn iMessage, WhatsApp, Instagram DM, Discord, and X conversations with realistic typing dots, reaction tags, and 9:16 video export locally."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <ChatPlatformControls config={config} onPatch={patchConfig} />
          <ChatScriptEditor
            turns={config.turns}
            onChangeTurns={(turns) => {
              patchConfig({ turns });
              setStatusMessage(`Updated script (${turns.length} turns).`);
            }}
          />
        </div>

        <div className="space-y-4 lg:col-span-6">
          <div className="rounded-[12px] border border-[var(--rule)] bg-[var(--panel)] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                Live Chat Stage · {config.aspect}
              </span>
              <span className="font-mono text-[10.5px] text-[var(--quiet-ink)]">
                {(timeline.totalDurationMs / 1000).toFixed(1)}s total
              </span>
            </div>

            <div className="relative mx-auto flex max-w-[400px] items-center justify-center overflow-hidden rounded-[16px] border border-[var(--rule-strong)] bg-[var(--subtle)] shadow-[0_12px_32px_rgba(31,26,20,0.14)]">
              <canvas
                ref={previewCanvasRef}
                className="h-auto max-h-[600px] w-full object-contain"
              />
            </div>

            <p className="mt-3 text-center font-mono text-[11px] text-[var(--muted-ink)]">
              {statusMessage}
            </p>
          </div>
        </div>
      </div>
    </StudioShell>
  );
}
