import { ImageResponse } from "next/og";

export const alt =
  "GrabGrant — US Grants, Public Aid & Eligibility Discovery Platform";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: "64px 72px",
          background:
            "linear-gradient(135deg, #231710 0%, #2b1d14 55%, #432c1d 100%)",
          color: "#fbf7f2",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "48px",
                height: "48px",
                borderRadius: "12px",
                background: "#b3743c",
                color: "#ffffff",
                fontSize: "26px",
                fontWeight: 700,
              }}
            >
              G
            </div>
            <span
              style={{
                fontSize: "30px",
                fontWeight: 700,
                letterSpacing: "-0.02em",
              }}
            >
              GrabGrant
            </span>
          </div>

          <div
            style={{
              display: "flex",
              border: "1px solid #724e35",
              background: "#362418",
              color: "#f3cfa4",
              padding: "8px 18px",
              borderRadius: "999px",
              fontSize: "18px",
              fontWeight: 600,
            }}
          >
            United States · Federal, State &amp; Local
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "58px",
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
              color: "#fbf7f2",
            }}
          >
            Find US Grants, Public Aid &amp; Official Apply Portals
          </div>
          <div
            style={{
              fontSize: "26px",
              lineHeight: 1.38,
              color: "#decbb7",
            }}
          >
            Search active programs across all 50 states, check income eligibility
            calculators, and prepare document checklists with zero broker fees.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #563d2b",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#e7ba8c",
          }}
        >
          <span>grabgrant.com</span>
          <span>Independent Private Discovery Platform</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
