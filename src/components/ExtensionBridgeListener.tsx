"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  DITTOH_EXT_CUSTOM_EVENT,
  DITTOH_EXT_MESSAGE_TYPE,
  parseExtensionCapturePayload,
  stageExtensionCapture,
} from "@/lib/tools/extension-bridge";
import { getToolById } from "@/lib/tools/registry";

export function ExtensionBridgeListener() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) {
        return;
      }
      if (
        !event.data ||
        typeof event.data !== "object" ||
        (event.data as { type?: unknown }).type !== DITTOH_EXT_MESSAGE_TYPE
      ) {
        return;
      }
      const parsed = parseExtensionCapturePayload(event.data);
      if (!parsed.ok) {
        return;
      }
      const file = stageExtensionCapture(parsed.payload);
      window.postMessage({ type: "DITTOH_EXT_CAPTURE_ACK" }, window.location.origin);

      const target = getToolById(parsed.payload.targetToolId);
      if (target && pathname !== target.href) {
        router.push(target.href);
        return;
      }

      window.dispatchEvent(
        new CustomEvent(DITTOH_EXT_CUSTOM_EVENT, {
          detail: { file, targetToolId: parsed.payload.targetToolId },
        })
      );
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [pathname, router]);

  return null;
}
