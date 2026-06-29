// OG Image preview — screenshot this page at exactly 1200x630px
// Then save as /public/images/og-image.png
// Tip: In Chrome DevTools > Toggle Device Toolbar > set to 1200x630 > screenshot

export default function OGImagePage() {
  return (
    <div
      style={{
        width: 1200,
        height: 630,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        background: "linear-gradient(135deg, #00535b 0%, #006d77 50%, #008589 100%)",
        fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Background decorations */}
      <div style={{ position: "absolute", top: -80, right: -80, width: 300, height: 300, borderRadius: "50%", background: "rgba(255,255,255,0.05)" }} />
      <div style={{ position: "absolute", bottom: -120, left: -120, width: 400, height: 400, borderRadius: "50%", background: "rgba(255,255,255,0.03)" }} />

      {/* Logo */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 32 }}>
        <img src="/images/logo.png" alt="Midsite" style={{ height: 48, filter: "brightness(0) invert(1)" }} />
      </div>

      {/* Headline */}
      <h1 style={{
        fontSize: 52,
        fontWeight: 800,
        color: "white",
        textAlign: "center",
        maxWidth: 900,
        lineHeight: 1.2,
        margin: 0,
        letterSpacing: "-0.02em",
      }}>
        Buat Toko Online Gratis untuk UMKM Indonesia
      </h1>

      {/* Subheadline */}
      <p style={{
        fontSize: 22,
        color: "rgba(255,255,255,0.8)",
        textAlign: "center",
        maxWidth: 700,
        marginTop: 20,
        lineHeight: 1.5,
      }}>
        Platform e-commerce tanpa coding. Siap jualan dalam 5 menit.
      </p>

      {/* Tags */}
      <div style={{ display: "flex", gap: 16, marginTop: 36 }}>
        {["Gratis", "Tanpa Coding", "QRIS & VA", "JNE · J&T · SiCepat"].map((tag) => (
          <span key={tag} style={{
            background: "rgba(255,255,255,0.15)",
            color: "white",
            fontSize: 14,
            fontWeight: 600,
            padding: "8px 16px",
            borderRadius: 100,
            border: "1px solid rgba(255,255,255,0.2)",
          }}>
            {tag}
          </span>
        ))}
      </div>

      {/* URL */}
      <p style={{
        position: "absolute",
        bottom: 30,
        fontSize: 16,
        color: "rgba(255,255,255,0.5)",
        letterSpacing: "0.05em",
      }}>
        midsite.id
      </p>
    </div>
  );
}
