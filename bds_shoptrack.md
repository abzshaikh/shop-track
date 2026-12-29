# ShopTrack Design Tokens
> Style name: ShopTrack (Onyx and gold)
> Created: 2026-12-29 | Version: 2.0

The source of truth is `src/contexts/ThemeModeContext.tsx`. This file is for making matching slides, documents and images.

## Colours

| Token | Light | Dark | Role |
|---|---|---|---|
| Primary (bronze / gold) | #7A5810 | #E3BE6C | Anything you can click: buttons, links, focus |
| Secondary (onyx) | #17140F | #17140F | The frame: menu, page tops, sign-in background |
| Accent (gold) | #B8862B | #E3BE6C | "This month": current bar, budget meter |
| Gold on the frame | #DDB45C | #DDB45C | Logo, main buttons and links on onyx, line under the page top |
| Other chart bars | #3A342A | #8C826D | Neutral, so gold stands out |
| Success | #26704F | #7CC8A2 | |
| Warning | #875800 | #E5B15C | |
| Error / destructive | #B42318 | #F2958B | |
| Page background | #F4F2ED | #0F0D09 | |
| Card background | #FFFFFF | #1C1913 | |
| Text main | #1D1912 | #F6F1E4 | |
| Text secondary | #655E50 | #B9AF9A | |
| Border default | rgba(29,25,18,0.11) | rgba(246,241,228,0.13) | |
| Border field | #8E8675 | #857C6A | |

Never put bright gold text on white; use the bronze.

## Typography

- Heading Font: Anek Latin (width 114%, weight 600)
- Body Font: Anek Latin (width 100%, weights 400 and 500)
- Google Fonts URL: https://fonts.google.com/specimen/Anek+Latin

| Step | Size | Weight | Line height |
|---|---|---|---|
| Display (totals) | 40px | 600 | 1.1 |
| H1 | 32px (26px phone) | 600 | 1.15 |
| H2 | 20px | 600 | 1.25 |
| Body | 16px | 400 | 1.55 |
| Secondary | 14px | 400 | 1.5 |
| Caption | 12px | 400 | 1.4 |

## Shape, spacing, motion

- Radius: 8px controls, 12px cards. The bill has a torn lower edge.
- Spacing: 4, 8, 16, 24, 32, 48
- Shadow: overlays only. Cards use a 1px border.
- Motion: 100, 150, 200 or 300ms; opacity and position only.

## Brand Personality
Regal, precise, rich

## Component Hints
Card: bg=#FFFFFF, radius=12px, border=rgba(29,25,18,0.11), shadow=none
Input: border=#8E8675, radius=8px, focus=#7A5810, label above the field
Bill: dotted leaders between name and amount, dashed rules between sections, torn lower edge
