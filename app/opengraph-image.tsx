import { ImageResponse } from "next/og";

export const alt = "Butterly — Not just butter cookies";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 84px",
          background:
            "radial-gradient(circle at 75% 40%, #4C86F5 0%, #1F5FE0 48%, #0B2E8A 100%)",
          color: "#F4EFE4",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            fontSize: 28,
            fontWeight: 700,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            opacity: 0.9,
          }}
        >
          Butterly
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 20,
            maxWidth: 820,
          }}
        >
          <div
            style={{
              fontSize: 82,
              fontWeight: 900,
              lineHeight: 1.02,
              letterSpacing: "-0.03em",
              color: "#FFFFFF",
            }}
          >
            Not just butter cookies.
          </div>
          <div
            style={{
              fontSize: 30,
              lineHeight: 1.4,
              color: "#F4EFE4",
              opacity: 0.92,
            }}
          >
            Golden, buttery, slow-baked cookies in an embossed cobalt tin.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 22,
            color: "#F4EFE4",
            opacity: 0.8,
          }}
        >
          <span>biswajit-butturystore.vercel.app</span>
          <span>Embossed Cobalt Tin</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
