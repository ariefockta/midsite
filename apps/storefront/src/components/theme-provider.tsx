// Inject CSS custom properties dari theme_settings DB ke halaman storefront.
// Ini override default @theme values sehingga warna berubah sesuai pilihan merchant.

interface Props {
  primaryColor: string;
  secondaryColor: string;
  children: React.ReactNode;
}

export function ThemeProvider({ primaryColor, secondaryColor, children }: Props) {
  return (
    <div
      style={{
        // Override CSS variables yang didefinisikan di @theme globals.css
        "--color-primary": primaryColor,
        "--color-primary-container": adjustBrightness(primaryColor, 20),
        "--color-secondary": secondaryColor,
        "--color-secondary-container": adjustBrightness(secondaryColor, 40),
      } as React.CSSProperties}
    >
      {children}
    </div>
  );
}

// Simple brightness adjustment (hex → lighter)
function adjustBrightness(hex: string, percent: number): string {
  const num = parseInt(hex.replace("#", ""), 16);
  const r = Math.min(255, ((num >> 16) & 0xff) + percent);
  const g = Math.min(255, ((num >> 8) & 0xff) + percent);
  const b = Math.min(255, (num & 0xff) + percent);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}
