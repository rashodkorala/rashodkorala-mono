import { ImageResponse } from "next/og";
// Inlined into the Worker bundle as a data URL: a Worker has no file system to read from.
import satoshiDataUrl from "../assets/fonts/Satoshi-Light.ttf?inline";
import { MARK_ASPECT, markDataUri } from "@rashodkorala/brand";

export const alt = "Rashod Korala | Software Developer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OGImage() {
  // satori can't read woff2, and remote font URLs rot, so the TTF ships with the app.
  const satoshi = Uint8Array.from(atob(satoshiDataUrl.split(",")[1]), (c) => c.charCodeAt(0));

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "flex-end",
          backgroundColor: "#000",
          padding: "80px",
          fontFamily: '"Satoshi", sans-serif',
          position: "relative",
        }}
      >
        <img
          src={markDataUri("#ffffff")}
          width={Math.round(44 * MARK_ASPECT)}
          height={44}
          alt=""
          style={{ position: "absolute", top: 80, left: 80 }}
        />
        <p
          style={{
            fontSize: 14,
            letterSpacing: "0.3em",
            textTransform: "uppercase",
            color: "rgba(255,255,255,0.4)",
            margin: 0,
            marginBottom: 16,
          }}
        >
          Portfolio
        </p>
        <h1
          style={{
            fontSize: 72,
            fontWeight: 300,
            color: "#fff",
            margin: 0,
            lineHeight: 1.1,
          }}
        >
          Rashod Korala
        </h1>
        <p
          style={{
            fontSize: 28,
            fontWeight: 300,
            color: "rgba(255,255,255,0.5)",
            margin: 0,
            marginTop: 16,
          }}
        >
          Software Developer
        </p>
        <div
          style={{
            position: "absolute",
            top: 80,
            right: 80,
            width: 48,
            height: 4,
            backgroundColor: "#ea580c",
          }}
        />
      </div>
    ),
    {
      ...size,
      fonts: [
        {
          name: "Satoshi",
          data: satoshi.buffer,
          style: "normal",
          weight: 300,
        },
      ],
    }
  );
}
