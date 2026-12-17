export default function BrandLogo({ footer = false }: { footer?: boolean }) {
  return (
    <img
      src="/images/logo.webp"
      alt="NIRAV — Wear your worth"
      className={footer ? "brand-image brand-image-footer" : "brand-image"}
      loading="eager"
    />
  );
}
