"use client";

const logoData = "DATA_B64_PLACEHOLDER";

export default function BrandLogo({ footer = false }: { footer?: boolean }) {
  return <img
    src={`data:image/webp;base64,${logoData}`}
    alt="NIRAV — Wear your worth"
    className={footer ? "brand-image brand-image-footer" : "brand-image"}
  />;
}
