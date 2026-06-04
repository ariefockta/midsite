---
name: Nusantara Commerce System
colors:
  surface: '#f7f9ff'
  surface-dim: '#d7dadf'
  surface-bright: '#f7f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f1f4f9'
  surface-container: '#ebeef3'
  surface-container-high: '#e5e8ee'
  surface-container-highest: '#e0e3e8'
  on-surface: '#181c20'
  on-surface-variant: '#3e494a'
  inverse-surface: '#2d3135'
  inverse-on-surface: '#eef1f6'
  outline: '#6f797a'
  outline-variant: '#bec8ca'
  surface-tint: '#006972'
  primary: '#00535b'
  on-primary: '#ffffff'
  primary-container: '#006d77'
  on-primary-container: '#9becf7'
  inverse-primary: '#82d3de'
  secondary: '#8e4e14'
  on-secondary: '#ffffff'
  secondary-container: '#ffab69'
  on-secondary-container: '#783d01'
  tertiary: '#00554c'
  on-tertiary: '#ffffff'
  tertiary-container: '#006f64'
  on-tertiary-container: '#88f1e1'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#9ff0fb'
  primary-fixed-dim: '#82d3de'
  on-primary-fixed: '#001f23'
  on-primary-fixed-variant: '#004f56'
  secondary-fixed: '#ffdcc4'
  secondary-fixed-dim: '#ffb780'
  on-secondary-fixed: '#2f1400'
  on-secondary-fixed-variant: '#6f3800'
  tertiary-fixed: '#8cf5e4'
  tertiary-fixed-dim: '#6fd8c8'
  on-tertiary-fixed: '#00201c'
  on-tertiary-fixed-variant: '#005048'
  background: '#f7f9ff'
  on-background: '#181c20'
  surface-variant: '#e0e3e8'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 60px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  title-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.02em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  container-max: 1280px
  gutter: 24px
  margin-desktop: 40px
  margin-mobile: 16px
---

## Brand & Style

The design system is anchored in the concept of "Digital Gotong Royong"—the Indonesian spirit of mutual cooperation. It bridges the gap between sophisticated enterprise-grade commerce tools and the accessible, friendly nature required by local SMEs. 

The visual style is **Corporate / Modern** with a strong **Minimalist** foundation. It prioritizes clarity and reduced cognitive load to help merchants manage complex inventory and order data without feeling overwhelmed. The UI utilizes generous whitespace to create a sense of calm and organized growth, while subtle tactile cues ensure the platform feels dependable and responsive.

## Colors

The palette is inspired by Indonesia’s maritime strength and vibrant commerce.

- **Primary (Deep Teal):** A sophisticated #006D77 that evokes trust and stability. It is used for primary navigation, headers, and main branding elements.
- **Secondary (Persimmon Orange):** A warm #F4A261 used strategically for high-conversion actions (Add to Cart, Publish, Upgrade). It provides a friendly contrast to the cool primary teal.
- **Tertiary (Seafoam Green):** Used for "Success" states and growth-related data visualizations, reinforcing the theme of business prosperity.
- **Neutral:** A range of cool grays derived from the primary teal to ensure harmony. Backgrounds use a very soft #F8FAFA to reduce glare during long management sessions.

## Typography

The design system employs **Plus Jakarta Sans** for its modern, friendly, and geometric characteristics, which resonate well with the Indonesian tech landscape. 

- **Headlines:** Set in Bold weights with tighter letter spacing for a confident, editorial look in dashboards and storefront previews.
- **Body:** Standardized at 14px (md) and 16px (lg) for optimal readability. 
- **Labels:** We use **Inter** for smaller UI elements, data tables, and micro-copy. Its utilitarian nature ensures high legibility at small scales, which is critical for complex order management screens.

## Layout & Spacing

The system follows a **12-column fluid grid** for the main dashboard content, allowing cards and data tables to scale effectively. 

- **Spacing Rhythm:** An 8px-based system (with 4px increments for tight UI components) ensures consistent vertical rhythm.
- **Desktop:** Sidebar is fixed at 280px; main content area uses 24px gutters with 40px outer margins.
- **Mobile:** Transition to a single-column layout with 16px horizontal margins. Navigation moves to a bottom-tab bar for accessibility on larger mobile devices common in the region.
- **Density:** Provide two density modes: "Standard" for onboarding and "Compact" for heavy order management tables.

## Elevation & Depth

To maintain a minimalist aesthetic while providing necessary hierarchy, the design system uses **Tonal Layers** combined with **Ambient Shadows**.

- **Surface Levels:** 
  - Level 0: Main background (#F8FAFA).
  - Level 1: White cards and containers.
  - Level 2: Popovers, dropdowns, and modals.
- **Shadows:** Avoid harsh, black shadows. Use a soft "Teal-tinted" shadow (e.g., `rgba(0, 109, 119, 0.08)`) with a large blur radius (16px - 24px) to make elements appear as if they are floating gently above the surface.
- **Borders:** Use 1px borders in a light gray-teal tint (#E2E8E8) to define structure without the visual weight of heavy shadows.

## Shapes

The shape language is **Rounded**, reflecting a friendly and approachable personality.

- **Buttons & Inputs:** Use a 0.5rem (8px) corner radius as the standard.
- **Cards & Large Containers:** Use 1rem (16px) to soften the layout and create a "modern app" feel.
- **Special Elements:** Search bars and status "chips" may utilize a fully pill-shaped (rounded-full) radius to distinguish them from actionable buttons.

## Components

### Buttons
- **Primary:** Solid Deep Teal with white text. High-emphasis.
- **Secondary:** Outlined Teal or Solid Orange for primary conversion points like "Add Product."
- **Ghost:** For low-priority dashboard actions to keep the interface clean.

### Input Fields
- Floating labels are preferred for space efficiency on mobile. 
- Validation states must be clear: use a soft red for errors and the tertiary green for success, ensuring they pass WCAG AA accessibility standards.

### Tables & Lists
- **Order Tables:** Use zebra-striping with a very subtle teal tint. Include "Status Chips" (e.g., Processed, Shipped, Cancelled) using low-saturation background colors and high-saturation text.
- **Product Grids:** Large imagery with metadata (Price, SKU, Stock) using the secondary Orange for the price to draw the eye.

### Merchant Wizards
- **Onboarding:** Use a step-progress indicator at the top. Each step is contained in a high-elevation white card (Level 1) to focus the user's attention.