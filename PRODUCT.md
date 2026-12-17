# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Confirmed during init.** The primary users are Indonesian UMKM and brand owners who create and manage online stores. Midsite also supports affiliate and dropship store models. Merchant staff operate through admin; end customers use storefronts; platform operators use superadmin. These are distinct audiences with different jobs, not one shared persona.

## Product Purpose

Midsite serves Indonesian UMKM and brands that create and manage online stores, with support for affiliate and dropship models. The repository requirements describe a goal of enabling merchants to operate without technical expertise; treat that as intended product direction, not a verified customer outcome. Product success measures have not been established in the available project context.

## Positioning

Not yet decided. The user confirmed there is no distinct advantage or comparative promise to record yet. The repository describes an ecommerce website builder and lists features, but those features alone are not a verified differentiator. Do not invent comparative claims or customer outcomes.

## Operating Context

Merchants use the admin app to operate a store; platform operators use superadmin to oversee the platform; end customers use tenant storefronts. The requirements describe Indonesian commerce workflows including product/catalog management, orders, payments, shipping, promotions, subscriptions, and store customization. Treat requirements as intended scope, not proof that every workflow is shipped. The storefront code currently branches for standard ecommerce, affiliate, and dropship store types.

## Capabilities and Constraints

- The repository contains separate web apps for admin, superadmin, and storefront.
- Current storefront entry code resolves a tenant and renders standard ecommerce, affiliate, or dropship experiences.
- The requirements document describes a multi-tenant commerce product for Indonesian merchants, with IDR pricing, localized storefront support, product/catalog and order workflows, and third-party payment and shipping integrations. Verify actual implementation before presenting any individual requirement as available to customers.
- Supabase Cloud is the selected backend direction in project context, but the existing requirements/design specification still describes Insforge and is not an authoritative description of the current backend. Keep product behavior separate from migration status; do not imply a completed cutover.
- Confirmed scope across the admin, superadmin, and storefront surfaces does not establish that all three have the same user or job.

## Brand Commitments

- Product name: Midsite.
- Existing logo image files are present at `apps/admin/public/images/logo.png`, `apps/superadmin/public/images/logo.png`, and `apps/storefront/public/images/logo.png`, with corresponding favicon files in each app's `public` directory. Preserve them unless a rebrand is explicitly requested.
- No binding brand voice or other identity constraints are documented in the available product context.

## Evidence on Hand

- Product requirements: `.kiro/specs/ecommerce-website-builder-saas/requirements.md` (describes intended product scope).
- Existing implementation evidence: `apps/admin`, `apps/superadmin`, and `apps/storefront`; the storefront entry point is `apps/storefront/src/app/page.tsx`.
- Existing logo assets: the three app paths listed under Brand Commitments.
- No confirmed customer testimonials, case studies, market benchmarks, or product success metrics were provided. Do not fabricate them.

## Product Principles

These are provisional principles inferred from the repository and requirements, not independently confirmed commitments:

1. Help merchants operate an online business without requiring technical expertise.
2. Keep each merchant's store and business data isolated from other tenants.
3. Make the customer-facing shopping experience and merchant operations serve the same store accurately.
4. Describe planned capabilities as planned until implementation and availability are verified.
