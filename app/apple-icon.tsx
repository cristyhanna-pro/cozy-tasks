import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "180px",
          height: "180px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F5F0E8",
        }}
      >
        <span
          style={{
            fontSize: "58px",
            fontWeight: "700",
            color: "#3A5422",
            letterSpacing: "5px",
            fontFamily: "serif",
          }}
        >
          COZY
        </span>
      </div>
    ),
    { width: 180, height: 180 }
  );
}
