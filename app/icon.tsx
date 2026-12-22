import { ImageResponse } from "next/og";

export const size = { width: 192, height: 192 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "192px",
          height: "192px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#1F3A52",
          borderRadius: "44px",
        }}
      >
        <span
          style={{
            fontSize: "62px",
            fontWeight: "700",
            color: "#E6B84E",
            letterSpacing: "5px",
            fontFamily: "serif",
          }}
        >
          COZY
        </span>
      </div>
    ),
    { width: 192, height: 192 }
  );
}
