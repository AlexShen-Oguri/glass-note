# Glass Notes editorial design

Glass Notes uses the visual language of a cocktail journal. Paper holds the reading surface, ink carries the content, and ultramarine identifies actions, current selections and display accents. Expo Web and the Tauri webview share this system.

## Colour and rules

| Role | Token | Value |
| --- | --- | --- |
| Page, card, raised surface | `background`, `panel`, `raised` | `#F3EDE3`, `#F8F4EC`, `#ECE4D7` |
| Deep paper | `paperDeep` | `#E3D8C6` |
| Primary, secondary, supporting text | `text`, `secondary`, `muted` | `#1E1C1A`, `#55504A`, `#655E56` |
| Accent and its foreground | `accent`, `onAccent` | `#1F3A93`, `#F6F1E8` |
| Selected wash | `accentSoft` | Ultramarine at 8% |
| Rules | `border`, `ruleStrong` | Ink at 14% and 26% |
| Input and control boundaries | `controlBorder` | `#837769` |
| Destructive and error text | `danger` | `#632E27` |

Source the values from [tokens](../src/theme/tokens.ts). Use hairlines for content structure and the stronger control rule where the boundary identifies a field or button. Indicate active controls with an underline, fill or explicit selected state. Allow focus rings room outside the control. Photography and intentional scrims have their own rendering surfaces.

## Typography

| Role | Typeface and treatment |
| --- | --- |
| Latin display and statistics | Bodoni Moda 2.005 at 11 pt optical size, weight 400 by default. Set the first title word upright and the remaining words in the matching italic. |
| Chinese display | Simplified Chinese Source Han Serif subset. Use Heavy with CSS oblique synthesis for Chinese cocktail titles and Regular for headings that need a quieter weight. |
| Chinese reading and navigation | Simplified Chinese Source Han Serif subset. Use Regular for running text and navigation. Locale-aware serif styles use Georgia in Latin locales, with system fallback for missing glyphs. |
| Small labels | System UI sans, including image credits, units, numbered captions and supporting metadata. |

Fixed editorial titles use the same English wording in all eight interface languages. Set the first word upright and the rest in italic, then show the localized page name once in Chinese, French, German, Spanish, Korean, Japanese and Italian. In English, the editorial title serves as the page name. A distinct identity such as the name of an edited recipe, a saved list or a tasting subject remains visible in every locale. Task prompts, result headings, making steps, and exact cocktail names keep their own localized headings. Localize dynamic result counts as complete phrases. On the home cover, the date line carries the localized title once. The English date line carries the date and drink name.

The shared `editorialType` scale gives image captions and footnotes 12–13 px, data labels 13–14 px, and compact body copy 16 px. Prominent facts use 14 px labels and 18 px values. Action labels and linked text use at least 15 px on desktop and 14 px on phones. Desktop navigation and page tabs use 18 px. A purely decorative uppercase signature may use 11 px with wider tracking.

The maintained CSS and WOFF2 files in [public/fonts](../public/fonts/) ship with the static export. Same-origin loading and system fallbacks support the local Tauri webview. See the [font attribution and rebuild instructions](../THIRD_PARTY_NOTICES.md#fonts).

## Shared UI

| Component | Use |
| --- | --- |
| `PageHeader` | Pass the Latin title, locale, localized page name and subtitle from the page. It renders one level-one heading with the localized accessible name and styles the title words separately. Use `Heading` for an existing single-title layout or a lower heading level. |
| `Button`, `RoundPrimaryButton` | Match widths and heights within action groups and centre their labels. Use a pill with a 1 px outline and ultramarine fill on the primary action. Use matching 44 px pills in the recipe action group. Keep an isolated primary action round. Standard diameters are 148 px and 112 px. The phone home cover uses a 96 px circle. |
| `Chip`, `PageTabs` | Chips toggle individual filters. Page tabs switch views and use an underline for the current view. Preserve the existing accessible role when adapting a row of segmented buttons. |
| `Statistic`, `RuledRow` | Pair a real value with a label where the context needs one. Use thin rules and consistent slots for list titles, supporting copy and trailing actions. |
| `DrinkCard` | Compose a photo slot and caption. Keep the routed link and independent actions such as saving a recipe on their own interaction targets. Preserve the exact recipe-version route and photo attribution. |

The shared code lives in [navigation/Heading.tsx](../src/features/navigation/Heading.tsx), [workspace/controls.tsx](../src/features/workspace/controls.tsx) and [workspace/editorial.tsx](../src/features/workspace/editorial.tsx). Interactive targets use a 44 × 44 px minimum. Keep paired actions equally sized and centre the labels. Filters and context choices use pills.

## Responsive shell

| Width | Shell |
| --- | --- |
| Up to 760 px | One-line masthead, 20 px side gutters, icon search and safe-area-aware bottom tabs. |
| 761–1199 px | One-line masthead with text navigation and icon search. Use a 32 px gutter, easing to 20 px in the narrowest part of this range. |
| 1200 px and wider | Full masthead with 64 px gutters and a text search entry. |

Language, units and pause remain in the masthead at each width. The four primary destinations retain product order and source-aware active state. Guided customization retains its focused navigation. Screen layouts may use their own breakpoints. Check 1440 × 900, 1024 × 768, 390 × 844 and 320 × 700 on the static export. At 320 px, the masthead uses the mark and 16 px side gutters. The desktop host starts with the paper background in a light window.

## Editorial pages

The home cover uses a clean left text area and a right-aligned wide photograph. On phones, the tall photograph follows the heading, description and recipe link in document flow. The round guided action sits in the left foreground of the phone photograph, clear of the glass and garnish. The Archive displays three 4:5 cards. The two numbered discovery and research entries sit beside it on wide screens and below it on narrow screens.

Discovery pairs a horizontal title lockup with a single search line. Collection, context, filter and ingredient controls share a responsive strip. The seven-pick shelf uses one two-row feature plus six cards, with a full-width feature and two card columns on phones. Searching switches the default result presentation to cards and adds a result count and removable filters. Desktop results have a working filter rail, while the phone filter action opens a bottom drawer.

Recipe details use a split page with a ruled reading column and a 4:5 desktop photograph. The photograph is square on phones. At narrow widths the photograph follows the title, lead and facts. Use the round making action alongside the photo and keep the exact-source action group together in the reading column. The shopping action spans the full width of the row beneath Start making and Order card. Below 360 px, the matching pills stack in one column to fit translated labels. The three aligned text actions use compact localized labels that fit on one line down to 320 px, with full accessible names. Version selection and the selected source shortcut share a row. Tasting copy, the Bodoni strength figure and numbered notes keep editorial guidance and exact source metadata together.

Guided customization uses two ruled option columns, numbered question progress and a matching photo with a source-based tally. The photo stays alongside the reading column on desktop and becomes a thumbnail row after the question on phones. The action row shares the 44 px capsules. Result composition follows the existing count-based grid.

Making uses an italic step number, a large instruction and a ruled checklist. Current cabinet state appears beside each material. The exact-source photo, saved servings and reference strength sit beside the checklist on desktop and flow below it on phones. Choose servings in the cabinet before starting a batch. Each language follows the same saved step indices.

Cabinet tabs share a single ruled heading. The drinks tab places the real availability counts above its photos and lists registered ingredients alongside it on desktop. A missing quantity appears as unknown. Favorites use square-cornered photographs, exact-source rules, and list covers composed from up to four distinct saved drinks. The notebook uses three data-backed links above its Workbench and Data & settings columns. Backup, help, private recipe forms, taste memory and order cards use the same page header and readable empty or recovery states.

Drink photo frames use 4:3 for catalogue cards and collage tiles, square for thumbnails and 4:5 for archive portraits. Images use a 50% 55% position. Use the original square inside the frame where cropping would cut the rim or garnish. Pair localized names with Bodoni italic originals and use ellipsis for single-line source captions.

## Professional workspaces

Use a compact editorial page header above the working controls. The ingredient detail uses the material's English name as its display title and the localized material name as its accessible heading. Use Bodoni for catalogue totals and comparison column numbers, and locale-aware serif type for names and working text.

Use [ComparisonTable](../src/features/workspace/ComparisonTable.tsx) for version, batch, bottle, recipe substitution and research comparisons. Column order and field labels stay the same across widths. Columns share the available width and have a 208 px minimum at normal text scale. Below that fit, scroll within the table with a localized hint and keyboard focus. Keep field labels and headers readable, wrap cell text, and use tabular numerals for amounts and other numerical cells. Thin horizontal and vertical rules keep values aligned.

Use ultramarine text and a light ultramarine wash for differences. Retain a written difference label wherever one is available. Reserve destructive and error styles for their respective controls and recovery messages. Show empty result sets in ruled panels and keep the existing route or retry action available.

Shopping rows keep the ingredient beside the action group. Use short, single-line visible action labels on equal 44 px pills and include the ingredient in each contextual accessible name.

## Motion

Use the shared GSAP adapters and their pause, reduced-motion, viewport and background handling. Keep route changes and input independent of animation completion. Preserve headings and photo handoff targets in the live DOM. Animate opacity and transforms where possible and clean up transient styles on interruption. The guided photo crossfades when the matching recipe changes. Final submission uses the approved 1.8-second editorial page turn. The question fades upward slightly, paper covers the scrolling viewport, and the results replace it under full coverage before being uncovered. Keep the moving paper clipped to the content viewport so the masthead and phone navigation remain visible. Reset scrolling while covered and retain the results' actual positions and image brightness. The skip action and motion preferences provide an immediate result path. Title departures use an inert copy of the heading.
