---
name: NaiL Ops Reliability Desk
description: Voice agent QA, CRM delivery, and incident review for home-service operations.
colors:
  background-cream: "#F4EFE6"
  surface: "#FFFCF7"
  surface-muted: "#EDE4D6"
  charcoal: "#292521"
  warm-gray: "#6F665D"
  soft-tan-border: "#D8CCBD"
  rust-accent: "#A64B2A"
  rust-deep: "#7E351F"
  success: "#397052"
  success-muted: "#E7F0E9"
  warning: "#956515"
  warning-muted: "#F7EBCB"
  danger: "#A3443A"
  danger-muted: "#F5E3DF"
  info: "#526775"
  info-muted: "#E4EBEE"
typography:
  headline:
    fontFamily: "Geist, Arial, sans-serif"
    fontSize: "24px"
    fontWeight: 650
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Geist, Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 650
    lineHeight: 1.35
  body:
    fontFamily: "Geist, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Geist, Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 650
    lineHeight: 1.3
    letterSpacing: "0.08em"
  mono:
    fontFamily: "Geist Mono, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.5
rounded:
  sm: "5px"
  md: "8px"
  lg: "12px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  status-pill:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.charcoal}"
    rounded: "{rounded.sm}"
    padding: "4px 8px"
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.charcoal}"
    rounded: "{rounded.md}"
    padding: "20px"
  nav-active:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.charcoal}"
    rounded: "{rounded.sm}"
    padding: "10px 12px"
---

# Design System: NaiL Ops Reliability Desk

## Overview

**Creative North Star: "The Service Dispatch Binder"**

This is a production-style internal desk used to reconcile voice calls, business records, and location configuration. It should feel calm under pressure: dense enough for incident work, explicit about evidence, and warm enough to belong to a home-service operator rather than a generic software company.

The physical scene is an operations specialist reviewing a failed booking on a daytime office monitor while a client waits for a precise answer. Warm paper surfaces reduce glare; charcoal type, timestamps, IDs, and restrained status colors make the failure path legible. No marketing hero, decorative charts, gradients, or oversized metrics are permitted.

**Key Characteristics:** compact, evidence-first, franchise-aware, client-safe, operationally honest.

## Colors

The palette uses warm field-paper neutrals with rust reserved for active navigation and decisive operator actions. Semantic colors always include a text label.

### Primary
- **Dispatch Rust:** active navigation, links, and the pinned incident. Its rarity makes it useful.

### Secondary
- **Slate Record:** informational and pending states that are neither healthy nor failed.

### Neutral
- **Work Order Cream:** application background.
- **Clean Paper:** primary working surface.
- **File Folder Tan:** secondary surfaces and selected rows.
- **Charcoal Ink:** primary text.
- **Warm Gray Pencil:** metadata and supporting copy.
- **Soft Tan Rule:** borders, dividers, and table structure.

### Named Rules
**The Rust Limit.** Rust is for orientation and action, never decoration.

**The Labeled Status Rule.** Color never carries operational meaning by itself. Every state says Passed, Failed, Pending, Needs review, or its exact equivalent.

## Typography

**Display Font:** Geist with Arial fallback
**Body Font:** Geist with Arial fallback
**Label/Mono Font:** Geist Mono with Consolas fallback

**Character:** neutral, compact, and readable. Hierarchy comes from weight, spacing, and case rather than dramatic scale.

- Page titles use the headline role.
- Section titles use the title role.
- Explanations and incident narratives use the body role with a 70-character reading limit.
- IDs, error codes, payload keys, prompt versions, CRM IDs, and timestamps use the mono role.

**The Evidence Type Rule.** If a value can be copied into a log search, ticket, payload, or provider console, render it in monospace.

## Elevation

The desk is flat and layered, like paper records on a work surface. Borders and tonal shifts establish hierarchy. Shadows are ambient and minimal, never used to make every panel float.

**The One-Level Rule.** Panels may sit on the cream canvas, but panels do not contain decorative nested cards. Interior groups use rules, muted fills, or definition lists.

## Components

- **App shell:** compact dark-charcoal sidebar on desktop; horizontally scrollable work queue navigation on small screens. Active state uses a light folder-tan fill and explicit `aria-current`.
- **Page header:** operational eyebrow, direct title, one-sentence purpose, optional current-state pill.
- **Status pill:** compact bordered label with a semantic tint and visible status word.
- **Panel:** near-white work surface with a soft tan border and restrained radius.
- **Data table:** dense reconciliation surface. On narrow screens, rows reflow into labeled records so no meaning depends on column position.
- **Incident report:** summary and diagnosis appear before transcript evidence. Root cause, recommended fix, retest state, and client reply are never buried below the transcript.
- **Links:** rust text with a persistent underline for issue and incident routes; hover deepens the color.

Interactive states use 150ms color and border transitions. Keyboard focus uses a two-pixel rust outline with offset. Motion is disabled when reduced motion is requested.

## Do's and Don'ts

**Do** use exact operational language: CRM rejected booking, missing mapping, recommended fix, retest passed, manual follow-up required.

**Do** distinguish synthetic records from signed Retell-ingested records and state the production boundary plainly.

**Do** keep root cause and next action visible before raw transcript or payload evidence.

**Don't** use broad automation hype or vague product-marketing claims.

**Don't** imitate a marketing landing page, YC SaaS dashboard, fake enterprise control center, or generic analytics product.

**Don't** use gradients, glass effects, decorative charts, giant metrics, or color-only status.

**Don't** overclaim production readiness or imply synthetic records are live client events.
