import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";
export const alt =
  "Dittoh: Your all-in-one local creative tool for PDFs, 13-format Markdown, Whisper captions, stickers, chat stories, motion charts, and 4K exports.";

export default function OpenGraphImage() {
  const channels = [
    { code: "CH 01", label: "Photo & Cutout", color: "#ff5722" },
    { code: "CH 02", label: "PDF & Docs", color: "#2563eb" },
    { code: "CH 03", label: "Design & Markdown", color: "#008f66" },
    { code: "CH 04", label: "Video & Audio", color: "#d97706" },
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#ecebe6",
          color: "#18191b",
          padding: "56px 64px",
          fontFamily: "system-ui, -apple-system, sans-serif",
          border: "1px solid #d8d6ce",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "24px",
                height: "24px",
                borderRadius: "2px",
                backgroundColor: "#ff5722",
                display: "flex",
              }}
            />
            <span
              style={{
                fontSize: "28px",
                fontWeight: 700,
                letterSpacing: "-0.03em",
              }}
            >
              dittoh
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "10px 18px",
              borderRadius: "2px",
              backgroundColor: "#ffffff",
              border: "1px solid #bab7ad",
              fontSize: "15px",
              fontWeight: 700,
              color: "#008f66",
            }}
          >
            <span>33 LOCAL TOOLS</span>
            <span style={{ color: "#73726c" }}>/</span>
            <span>ZERO UPLOADS</span>
            <span style={{ color: "#73726c" }}>/</span>
            <span>FREE</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <span
            style={{
              fontSize: "42px",
              fontWeight: 400,
              letterSpacing: "-0.02em",
              color: "#18191b",
            }}
          >
            Your all in one
          </span>
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              padding: "14px 36px",
              backgroundColor: "#ff5722",
              border: "6px solid #ffffff",
              color: "#ffffff",
              fontSize: "78px",
              fontWeight: 800,
              lineHeight: 1.02,
              letterSpacing: "-0.03em",
              transform: "rotate(-1.3deg)",
              boxShadow: "0 10px 26px rgba(24, 25, 27, 0.16)",
            }}
          >
            Creative Tool
          </div>

          <div
            style={{
              fontSize: "23px",
              lineHeight: 1.4,
              color: "#575651",
              maxWidth: "880px",
              marginTop: "6px",
            }}
          >
            Modify PDFs, convert 13 document formats to Markdown, build animated
            chat stories and motion charts, auto-caption video, and cut stickers
            locally.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "14px",
            width: "100%",
          }}
        >
          {channels.map((ch) => (
            <div
              key={ch.code}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                gap: "4px",
                padding: "14px 18px",
                borderRadius: "4px",
                backgroundColor: "#ffffff",
                border: "1px solid #d8d6ce",
                borderTop: `3px solid ${ch.color}`,
              }}
            >
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  color: ch.color,
                  letterSpacing: "0.1em",
                }}
              >
                {ch.code}
              </span>
              <span
                style={{
                  fontSize: "17px",
                  fontWeight: 600,
                  color: "#18191b",
                }}
              >
                {ch.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
