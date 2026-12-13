import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";
export const alt =
  "Dittoh: Local-first creative instrument for video captions, PDFs, Markdown, stickers, charts, and 4K browser exports.";

export default function OpenGraphImage() {
  const channels = [
    { code: "CH 01", label: "Photo & Cutout", color: "#d65530" },
    { code: "CH 02", label: "PDF & Docs", color: "#2b7cd3" },
    { code: "CH 03", label: "Design & Social", color: "#2d7a4f" },
    { code: "CH 04", label: "Video & Audio", color: "#c98a18" },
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
          backgroundColor: "#f7f2ea",
          color: "#1f1a14",
          padding: "56px 64px",
          fontFamily: "system-ui, -apple-system, sans-serif",
          border: "1px solid #d8cfbf",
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
                width: "26px",
                height: "26px",
                borderRadius: "6px",
                backgroundColor: "#d65530",
                display: "flex",
              }}
            />
            <span
              style={{
                fontSize: "28px",
                fontWeight: 700,
                letterSpacing: "-0.02em",
              }}
            >
              dittoh.local
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "10px 18px",
              borderRadius: "999px",
              backgroundColor: "#fbf8f3",
              border: "1px solid #b8ac98",
              fontSize: "16px",
              fontWeight: 600,
              color: "#2d7a4f",
            }}
          >
            <span>0 KB UPLOADED</span>
            <span style={{ color: "#867b6a" }}>·</span>
            <span>4K UNLOCKED</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "74px",
              lineHeight: 1.04,
              fontWeight: 600,
              letterSpacing: "-0.03em",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span>Edit video, PDFs,</span>
            <span style={{ color: "#d65530" }}>and docs locally.</span>
          </div>

          <div
            style={{
              fontSize: "25px",
              lineHeight: 1.4,
              color: "#655c4f",
              maxWidth: "860px",
            }}
          >
            Whisper captions, U-2-Net cutouts, die-cut stickers, motion charts,
            chat stories, and 13-format Markdown conversion inside your browser.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "16px",
            width: "100%",
          }}
        >
          {channels.map((ch) => (
            <div
              key={ch.code}
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "16px 20px",
                borderRadius: "10px",
                backgroundColor: "#fbf8f3",
                border: "1px solid #d8cfbf",
              }}
            >
              <div
                style={{
                  width: "14px",
                  height: "14px",
                  borderRadius: "999px",
                  backgroundColor: ch.color,
                  display: "flex",
                }}
              />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 700,
                    color: "#867b6a",
                    letterSpacing: "0.1em",
                  }}
                >
                  {ch.code}
                </span>
                <span
                  style={{
                    fontSize: "17px",
                    fontWeight: 600,
                    color: "#1f1a14",
                  }}
                >
                  {ch.label}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
