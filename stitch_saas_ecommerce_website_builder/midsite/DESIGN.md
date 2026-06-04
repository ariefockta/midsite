---
name: midsite
colors:
  surface: '#faf8ff'
  surface-dim: '#d2d9f4'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3ff'
  surface-container: '#eaedff'
  surface-container-high: '#e2e7ff'
  surface-container-highest: '#dae2fd'
  on-surface: '#131b2e'
  on-surface-variant: '#464554'
  inverse-surface: '#283044'
  inverse-on-surface: '#eef0ff'
  outline: '#767586'
  outline-variant: '#c7c4d7'
  surface-tint: '#494bd6'
  primary: '#4648d4'
  on-primary: '#ffffff'
  primary-container: '#6063ee'
  on-primary-container: '#fffbff'
  inverse-primary: '#c0c1ff'
  secondary: '#00687a'
  on-secondary: '#ffffff'
  secondary-container: '#57dffe'
  on-secondary-container: '#006172'
  tertiary: '#b90538'
  on-tertiary: '#ffffff'
  tertiary-container: '#dc2c4f'
  on-tertiary-container: '#fffbff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e1e0ff'
  primary-fixed-dim: '#c0c1ff'
  on-primary-fixed: '#07006c'
  on-primary-fixed-variant: '#2f2ebe'
  secondary-fixed: '#acedff'
  secondary-fixed-dim: '#4cd7f6'
  on-secondary-fixed: '#001f26'
  on-secondary-fixed-variant: '#004e5c'
  tertiary-fixed: '#ffdadb'
  tertiary-fixed-dim: '#ffb2b7'
  on-tertiary-fixed: '#40000d'
  on-tertiary-fixed-variant: '#92002a'
  background: '#faf8ff'
  on-background: '#131b2e'
  surface-variant: '#dae2fd'
typography:
  display-lg:
    fontFamily: Lexend
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Lexend
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Lexend
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Lexend
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 4px
  xs: 0.25rem
  sm: 0.5rem
  md: 1rem
  lg: 1.5rem
  xl: 2.5rem
  container-margin: 2rem
  gutter: 1.5rem
---

## Brand & Style

The design system for this brand is built on a narrative of high-energy innovation and intuitive clarity. It targets a modern generation of merchants who demand a SaaS ecommerce platform that feels as powerful as it is approachable. The brand personality is "High-Tech Kinetic"—moving fast, staying precise, and maintaining a premium editorial feel.

The visual style is **Corporate Modern with a High-Contrast edge**. It utilizes expansive white space to let products breathe, while employing vibrant, high-saturation accents to guide user energy. The interface prioritizes a "frictionless" emotional response, ensuring that complex ecommerce configurations feel like simple, modular tasks. Every interaction should feel snappy, intentional, and high-performance.

## Colors

The palette is anchored by **Electric Violet**, a high-energy primary that signifies intelligence and tech-forwardness. This is supported by **Electric Cyan**, used sparingly for high-impact accents, success states, or interactive highlights.

- **Primary (#6366f1):** Actionable elements, brand moments, and primary navigation states.
- **Secondary (#06b6d4):** Visual interest, specialized buttons, and progress indicators.
- **Surface (#f8fafc):** An airy, off-white background that reduces eye strain and elevates the premium feel.
- **Neutral (#0f172a):** A deep slate for typography and high-contrast borders, ensuring maximum legibility.

## Typography

This design system utilizes a dual-font strategy to balance character with utility. **Lexend** is used for headings to provide a friendly, wide-aperture look that feels modern and accessible. **Inter** is the workhorse for body copy and UI labels, chosen for its exceptional readability in dense SaaS data environments.

Hierarchy is established through tight leading on headlines and generous line heights for body text to maintain the "airy" brand promise. Letter spacing is slightly tightened on large displays to maintain a cohesive, "locked-in" aesthetic.

## Layout & Spacing

The layout follows a **12-column fluid grid** for desktop, transitioning to a **4-column grid** for mobile. The system relies on a strict 4px baseline shift to ensure mathematical harmony across all components.

- **Desktop:** 12 columns, 24px gutters, 40px minimum side margins.
- **Tablet:** 8 columns, 16px gutters, 24px side margins.
- **Mobile:** 4 columns, 16px gutters, 16px side margins.

Whitespace is used as a functional tool to group related ecommerce controls. Section vertical padding should be generous (typically 80px-120px) to prevent the "cluttered dashboard" feel common in legacy builders.

## Elevation & Depth

Depth is communicated through **Tonal Layers** and subtle **Ambient Shadows**. 

1.  **Level 0 (Base):** The #f8fafc surface.
2.  **Level 1 (Cards):** Pure white (#ffffff) with a 1px border in a soft neutral-200. No shadow or a very faint 4px blur.
3.  **Level 2 (Dropdowns/Modals):** High-diffused shadows (15-20px blur) with a tiny hint of primary color (#6366f1) in the shadow's tint at 5% opacity.

Avoid heavy black shadows. The goal is "soft lift," making the UI feel light and manageable rather than heavy or industrial.

## Shapes

The design system employs **Rounded** geometry (0.5rem base) to soften the "technical" nature of an ecommerce builder. This specific radius strikes a balance between professional precision and approachable warmth. 

- Small components (Checkboxes, Inputs) use the base **0.5rem**.
- Larger containers (Product Cards, Modals) scale to **1rem (rounded-lg)**.
- Brand-heavy elements (Call-to-Action buttons) may utilize **1.5rem (rounded-xl)** to emphasize touchability and friendliness.

## Components

- **Buttons:** Primary buttons use the Electric Violet background with white text. Hover states should slightly darken the violet and increase the shadow depth. Secondary buttons should use a ghost style (Primary-colored border and text).
- **Inputs:** Use the 0.5rem roundedness. Focus states must feature a 2px Electric Violet ring with a 4px soft outer glow.
- **Cards:** White background, 1px soft border, and Level 1 elevation. Cards are the primary container for product listings and analytics widgets.
- **Chips/Badges:** Use secondary (Cyan) or tertiary colors with a 10% opacity background and 100% opacity text for a "pill" look that identifies categories or status without overwhelming the hierarchy.
- **Lists:** Clean rows with 1px horizontal dividers. Use Inter (body-md) for list items to ensure clarity in inventory management views.
- **Ecommerce Special Components:** Include "Quick Action" floating bars for bulk editing and "Live Preview" frames with distinct rounded-xl corners to simulate a mobile device viewport.