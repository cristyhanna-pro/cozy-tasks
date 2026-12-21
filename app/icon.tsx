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
          backgroundColor: "#F5F0E8",
          borderRadius: "44px",
        }}
      >
        <span
          style={{
            fontSize: "62px",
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
    { width: 192, height: 192 }
  );
}
