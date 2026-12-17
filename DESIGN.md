---
name: Midsite
description: "A clear, calm interface system for Indonesian merchant operations and storefronts."
colors:
  primary: "#00535b"
  primary-container: "#006d77"
  primary-on: "#ffffff"
  secondary: "#8e4e14"
  secondary-container: "#ffab69"
  tertiary-admin-storefront: "#00554c"
  tertiary-superadmin: "#006b5e"
  neutral-bg-admin-storefront: "#f7f9ff"
  neutral-bg-superadmin: "#f5fafb"
  neutral-surface: "#ffffff"
  neutral-surface-low: "#f1f4f9"
  neutral-text: "#181c20"
  neutral-text-muted: "#3e494a"
  outline: "#6f797a"
  outline-variant: "#bec8ca"
  error: "#ba1a1a"
typography:
  display:
    fontFamily: "Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "48px"
    fontWeight: 700
    lineHeight: "60px"
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: "32px"
  title:
    fontFamily: "Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: "28px"
  body:
    fontFamily: "Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  body-large:
    fontFamily: "Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "24px"
  label:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: "16px"
    letterSpacing: "0.02em"
rounded:
  sm: "4px"
  md: "8px"
  lg: "8px"
  xl: "12px"
  2xl: "16px"
  full: "9999px"
spacing:
  mobile-margin: "16px"
  desktop-margin: "40px"
  gutter: "24px"
  field-x: "16px"
  field-y: "12px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-on}"
    rounded: "{rounded.full}"
    padding: "10px 20px"
  card-admin:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.neutral-text}"
    rounded: "{rounded.xl}"
    padding: "20px"
  card-superadmin:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.neutral-text}"
    rounded: "{rounded.2xl}"
    padding: "24px"
  field:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.neutral-text}"
    rounded: "{rounded.xl}"
    padding: "12px 16px"
  nav-active:
    backgroundColor: "rgba(0, 83, 91, 0.10)"
    textColor: "{colors.primary}"
    rounded: "{rounded.lg}"
    padding: "8px 12px"
---
# Design System: Midsite

## Overview
**Creative North Star: “Warung Digital yang Rapi”**

Midsite’s interface should make the work of running an Indonesian small-business store feel clear, calm, and dependable. The admin and superadmin surfaces are operational tools: hierarchy and scanability matter more than decoration. The default storefront shell should feel approachable while allowing each merchant’s selected template and theme to express that merchant’s own brand.

This document records the shared app-shell system visible in the three requested apps. Admin and storefront share most base tokens; superadmin has a few documented token differences. Tenant storefront templates (`nusantara`, `kopi`, `tekno`, `alam`, and others) can override the default shell and are not normalized by this document.

**Key Characteristics:**
- Clear, calm, and trustworthy.
- Layered surfaces with restrained, soft shadows.
- Practical layouts that favor readable operational information.
- Merchant storefront identity remains distinct from Midsite’s platform chrome.

## Colors
The platform shell uses deep teal as its steady anchor, warm amber as a restrained accent, and cool pale neutrals for working surfaces. These names describe the existing values; they do not authorize changing them.

### Primary
- **Midsite Teal** (#00535b): Primary actions, active navigation, and key links across the apps.
- **Teal Container** (#006d77): Existing primary container token in admin and storefront; pair with its existing light foreground token.

### Secondary
- **Warm Amber** (#8e4e14): Secondary emphasis and commerce accents.
- **Amber Container** (#ffab69): Existing secondary-container token in admin and storefront.

### Tertiary
- **Deep Green** (#00554c): Existing tertiary token in admin and storefront, commonly used for positive/complete states.
- **Superadmin Green** (#006b5e): Superadmin’s existing tertiary token; preserve this app-specific value rather than silently replacing it.

### Neutral
- **Cool Mist (admin/storefront)** (#f7f9ff): Default page surface in admin and storefront.
- **Cool Mist (superadmin)** (#f5fafb): Superadmin page surface.
- **Paper** (#ffffff): Lowest surface and card background.
- **Soft Mist** (#f1f4f9): Low surface in admin and storefront; superadmin uses its own low-surface value (#eff5f6).
- **Ink** (#181c20): Strong text in admin and storefront; superadmin uses #171d1e.
- **Muted Ink** (#3e494a): Secondary text across the token sets.
- **Outline** (#6f797a) and **Outline Variant** (#bec8ca): Borders, dividers, and subdued input outlines where defined.
- **Error Red** (#ba1a1a): Error and destructive states.

## Typography
**Display / Body / Label-Mono Fonts:** Plus Jakarta Sans for the main interface; Inter for compact labels. Both are loaded by the admin and storefront layouts. Material Symbols Outlined is the observed interface icon set.

### Hierarchy
- **Display** (700, 48px/60px, -0.02em): Large page or marketing headings; a 32px mobile variant exists.
- **Headline** (600, 24px/32px): Page and section headlines.
- **Title** (600, 20px/28px): Card and panel titles.
- **Body large** (400, 16px/24px): Supporting copy and prominent reading text.
- **Body** (400, 14px/20px): Default operational and navigation text.
- **Label** (500, 12px/16px, 0.02em): Compact metadata, table labels, and status details.

## Layout
- Use a 24px gutter, 16px mobile page margins, and 40px desktop page margins where the shared spacing tokens apply.
- Shared admin/storefront container token is 1280px maximum width.
- Admin navigation is fixed on large screens and collapses from 240px to 72px; superadmin uses a 260px fixed sidebar. Preserve these as app-specific shell dimensions.
- Admin and superadmin dashboards favor compact, scannable panels, metrics, lists, and tables. Keep data labels close to the values they describe.
- Storefront navigation is 64px high on mobile and 80px on medium screens in the default shell; a mobile navigation is present. Respect tenant template and theme overrides.
- Responsive utilities are used throughout; retain the current mobile-to-desktop behavior rather than forcing dashboard layouts onto the storefront.

## Elevation & Depth
The system is lightly layered, not floating-heavy. Admin/storefront tokens define a subtle card shadow (`0 4px 24px rgba(0, 109, 119, 0.04)`), a restrained hover shadow (`0 8px 32px rgba(0, 109, 119, 0.08)`), and a very soft navigation shadow (`0 4px 16px rgba(0, 109, 119, 0.03)`). Superadmin panels also use a light card shadow in the observed dashboard.

**Shadow Vocabulary**
- **Card** (`0 4px 24px rgba(0, 109, 119, 0.04)`): Quiet separation from the page surface.
- **Card hover** (`0 8px 32px rgba(0, 109, 119, 0.08)`): Subtle interactive emphasis.
- **Navigation** (`0 4px 16px rgba(0, 109, 119, 0.03)`): Minimal lift for the storefront header.

**The Soft Layer Rule.** Use tonal surfaces and these low-opacity shadows for depth; avoid loud decorative effects that compete with operational content.

## Shapes
- Use 8px corners for compact controls and navigation items, 12px for standard cards and fields, and 16px for larger superadmin panels.
- Pill-shaped controls are reserved for prominent actions and compact badges where already used.
- Prefer subtle outline-variant dividers over heavy borders.

## Components
- **Buttons:** Primary actions use deep teal with white text and pill-shaped treatment in the observed dashboard; keep labels concise and states legible.
- **Cards:** Admin panels commonly use white surfaces, 12px corners, light borders, and restrained shadow. Superadmin panels commonly use 16px corners.
- **Fields:** Existing admin inputs use white surfaces, outline-variant borders, 12px corners, and a teal focus border/ring.
- **Navigation:** Active merchant navigation uses a light teal tint and teal text; superadmin active navigation uses a light tint of its tertiary green. Inactive links remain muted and gain a light surface on hover.
- **Status badges:** Use compact, low-emphasis chips; preserve the existing semantic mapping for paid, pending, shipped, cancelled, and other order states.
- **Storefront header:** The default shell uses a translucent surface, subtle divider/shadow, and merchant logo or name. Template-specific headers may use their own palette and should remain tenant-controlled.

## Do's and Don'ts
### Do:
- **Do** use Midsite Teal for primary actions and active admin navigation, preserving the exact app token values.
- **Do** keep the visual hierarchy clear, calm, and trustworthy, as confirmed for this design system.
- **Do** use light surface layering and restrained shadows for operational cards.
- **Do** honor the tenant’s selected storefront template and theme instead of applying platform-shell colors over it.
- **Do** preserve the documented differences among admin, storefront, and superadmin tokens unless a deliberate redesign is requested.

### Don't:
- **Don't** add busy decoration or oversized effects that distract from merchant tasks.
- **Don't** claim that one shared token value applies to all three apps when their current CSS differs.
- **Don't** replace tenant-specific storefront palettes with the platform palette.
