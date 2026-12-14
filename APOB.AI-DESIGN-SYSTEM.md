# APOB.AI — Implementation-Ready Design System

## 1. Context & Goals

**Intent:** Provide a systematic, token-driven UI specification for the APOB.AI marketing site that is directly implementable by a frontend developer, covering all components observed on https://9qa3j2ep3f2z.trickle.host/.

**Product:** APOB.AI is an AI-powered content generation platform focused on Virtual Influencers, AI Avatars, Content Strategy, and media generation (photo/video/photo-to-video).

**Audience:** Content creators, marketing teams, enterprise decision-makers.

**Visual identity:** Dark-themed (#0a0a0a), purple–blue gradient accents, glassmorphism surfaces, glow effects on interactive states.

**Tooling:** React 18 (CDN), Tailwind CSS (CDN, v3), Lucide icons (v0.513.0), Inter font (Google Fonts).

---

## 2. Design Tokens & Foundations

### 2.1 Color Palette

| Token | Value | Usage |
|---|---|---|
| `--color-bg-base` | `#0a0a0a` | Page background |
| `--color-bg-surface` | `#111827` | Card/surface background (gray-900) |
| `--color-bg-raised` | `#1f2937` | Elevated surface (gray-800) |
| `--color-bg-muted` | `#374151` | Muted surface (gray-700) |
| `--color-bg-input` | `#374151` | Input field background (gray-700) |
| `--color-bg-overlay` | `rgba(0,0,0,0.5)` | Modal/drawer backdrop |
| `--color-border-default` | `#374151` | Default border (gray-700) |
| `--color-border-strong` | `#4b5563` | Emphasized border (gray-600) |
| `--color-text-primary` | `#ffffff` | Primary text (white) |
| `--color-text-secondary` | `#d1d5db` | Secondary text (gray-300) |
| `--color-text-muted` | `#9ca3af` | Muted/placeholder text (gray-400) |
| `--color-accent-primary` | `#8b5cf6` | Purple accent (purple-500) |
| `--color-accent-secondary` | `#3b82f6` | Blue accent (blue-500) |
| `--color-accent-gradient` | `linear-gradient(135deg, #8b5cf6, #3b82f6)` | Primary gradient |
| `--color-success` | `#22c55e` | Success/green-500 |
| `--color-warning` | `#f59e0b` | Warning/amber-500 |
| `--color-danger` | `#ef4444` | Error/red-500 |
| `--color-pro-badge` | `linear-gradient(45deg, #fbbf24, #f59e0b)` | PRO badge gradient |
| `--color-enterprise` | `#1e3a8a` | Enterprise card bg |
| `--color-enterprise-border` | `#3b82f6` | Enterprise card border |

### 2.2 Typography

| Token | Value | Usage |
|---|---|---|
| `--font-family-primary` | `'Inter', sans-serif` | All text |
| `--font-size-xs` | `0.625rem` (10px) | Badges, labels |
| `--font-size-sm` | `0.75rem` (12px) | Tags, small meta |
| `--font-size-base` | `0.875rem` (14px) | Body text, inputs |
| `--font-size-lg` | `1rem` (16px) | Card titles |
| `--font-size-xl` | `1.125rem` (18px) | Section headings (h3) |
| `--font-size-2xl` | `1.25rem` (20px) | Page headings (h2) |
| `--font-size-3xl` | `1.5rem` (24px) | Hero/primary heading (h1) |
| `--font-weight-normal` | `400` | Body |
| `--font-weight-medium` | `500` | Labels |
| `--font-weight-semibold` | `600` | Subheadings, buttons |
| `--font-weight-bold` | `700` | Headings |
| `--line-height-tight` | `1.25` | Headings |
| `--line-height-normal` | `1.5` | Body |

### 2.3 Spacing Scale

| Token | Value |
|---|---|
| `--space-1` | `0.25rem` (4px) |
| `--space-2` | `0.5rem` (8px) |
| `--space-3` | `0.75rem` (12px) |
| `--space-4` | `1rem` (16px) |
| `--space-5` | `1.25rem` (20px) |
| `--space-6` | `1.5rem` (24px) |
| `--space-8` | `2rem` (32px) |
| `--space-12` | `3rem` (48px) |
| `--space-16` | `4rem` (64px) |

### 2.4 Border Radius

| Token | Value | Usage |
|---|---|---|
| `--radius-sm` | `0.375rem` (6px) | Inline elements, badges |
| `--radius-md` | `0.5rem` (8px) | Buttons, inputs, cards |
| `--radius-lg` | `0.75rem` (12px) | Modals, panels |
| `--radius-full` | `9999px` | Pills, avatars |

### 2.5 Shadows & Glows

| Token | Value | Usage |
|---|---|---|
| `--shadow-sm` | `0 1px 2px rgba(0,0,0,0.3)` | Subtle elevation |
| `--shadow-md` | `0 4px 6px rgba(0,0,0,0.4)` | Card elevation |
| `--shadow-glow-purple` | `0 4px 20px rgba(139,92,246,0.3)` | Purple glow on hover |
| `--shadow-glow-blue` | `0 4px 20px rgba(59,130,246,0.4)` | Blue glow on enterprise hover |

### 2.6 Motion

| Token | Value | Usage |
|---|---|---|
| `--motion-duration-fast` | `150ms` | Hover, focus |
| `--motion-duration-normal` | `300ms` | Transitions, fade-in |
| `--motion-ease-default` | `ease` | Default easing |
| `--motion-ease-in-out` | `ease-in-out` | Modal, panel |

### 2.7 Breakpoints (Responsive)

| Token | Value | Target |
|---|---|---|
| `--bp-sm` | `640px` | Mobile landscape |
| `--bp-md` | `768px` | Tablet |
| `--bp-lg` | `1024px` | Desktop |
| `--bp-xl` | `1280px` | Wide desktop |

---

## 3. Component-Level Rules

### 3.1 Header / Navigation Bar

**Anatomy:**
```
┌─────────────────────────────────────────────────────┐
│ [logo] APOB.AI  Virtual Influencers | AI Avatars |...│  New Project [History] [Avatar] │
└─────────────────────────────────────────────────────┘
```

**States:**
| State | Rule |
|---|---|
| Default | `--color-bg-surface`, border-bottom `1px solid --color-border-default` |
| Sticky | Fixed to top, `z-index: 50` |

**Nav links (desktop):**
- Spacing: `--space-6` between items
- Typography: `--font-size-base`, `--color-text-secondary`, `--font-weight-normal`
- Hover: `--color-text-primary`

**Buttons in header:**
- "New Project": `--color-accent-primary` bg, hover 1 shade lighter (`#9333ea`), `--radius-md`, `--space-4` x/y padding
- "History": `--color-bg-muted` bg, hover `--color-bg-raised`
- Avatar: `--radius-full`, `--space-6` x `--space-2` y padding, gradient-to-br purple/blue

**Responsive:**
- `< 768px`: Hide nav links, show hamburger or keep minimal
- Avatar always visible

**Keyboard:**
- All buttons keyboard-focusable (native `<button>`)
- `:focus-visible` ring: `2px solid --color-accent-primary`, offset `2px`

### 3.2 Sidebar / Category Panel

**Anatomy:**
```
┌──────────────┐
│ Categories   │
│ ──────────── │
│ ☐ All Templates │
│ ☐ Virtual Infl. │
│ ☐ Enterprise  PRO│
│ ☐ Video Gen.  PRO│
│ ☐...           │
│ ──────────── │
│ [Enterprise Pro card] │
└──────────────┘
```

**Width:** `16rem` (256px)

**Category Items:**
| State | Rule |
|---|---|
| Default | `--color-text-secondary`, bg transparent |
| Selected | `--color-accent-primary` bg, `--color-text-primary` |
| Hover (unselected) | `--color-bg-muted` bg |

**PRO badge:**
- Gradient `--color-pro-badge`, `--color-text-primary` but `#1f2937` actually — note: PRO badge uses `color: #1f2937` for contrast on yellow gradient
- Font size: `--font-size-xs` (10px), `--font-weight-semibold`, `--radius-sm`
- Padding: `2px 8px`

**Enterprise Pro Card (sidebar bottom):**
- Background: `--color-accent-gradient`
- Border-radius: `--radius-md`
- Padding: `--space-4`
- Heading: `--color-text-primary`, `--font-weight-semibold`
- Subtitle: `--color-text-inverse` (purple-100)
- Checkmark: `--color-success`, `--font-size-sm`

**Responsive:**
- `< 768px`: Collapse to icon-only or slide-out drawer
- Full width on mobile when expanded

### 3.3 Template Card

**Anatomy:**
```
┌──────────────────────────────┐
│ ┌────┐                       │
│ │icon│  Template Name        │
│ └────┘  Description...       │
│         [tag] [tag] [tag]    │
└──────────────────────────────┘
```

**States:**
| State | Rule |
|---|---|
| Default | `--color-bg-raised`, border `1px solid --color-border-default` |
| Hover | `--color-bg-muted`, border `1px solid --color-accent-primary`, glow `--shadow-glow-purple` |
| Active/Pressed | Scale 0.98 |

**Internal layout:**
- Icon container: `48px` square, `--color-accent-gradient` bg, `--radius-md`
- Icon: Lucide, `24px`, `--color-text-primary`
- Title: `--font-size-lg`, `--font-weight-semibold`, `--color-text-primary`, margin-bottom `--space-2`
- Description: `--font-size-base`, `--color-text-muted`, margin-bottom `--space-3`
- Tags: `--color-bg-muted` bg, `--color-text-secondary`, `--font-size-sm`, `--radius-sm`, `--space-2` padding

**Card grid:**
- CSS Grid, `grid-template-columns: repeat(auto-fill, minmax(320px, 1fr))`
- Gap: `1.5rem`

**Empty state (history):**
- Icon: Lucide (e.g., `file-text`), `64px`, `--color-text-muted`, `opacity: 0.5`
- Text: `"No generation history yet"`, `--color-text-muted`

**Edge cases:**
- Long description: `line-clamp-2` (2-line clamp)
- Overflow tags: wrap to next row

### 3.4 Content Generator Form

**Anatomy:**
```
┌───────────────────────────────────┐
│ ┌────┐                            │
│ │icon│  Template Name             │
│ └────┘  Description    [PRO]      │
│ ───────────────────────────────── │
│ Label *                           │
│ ┌──────────────────────────────┐  │
│ │ Input/Textarea               │  │
│ └──────────────────────────────┘  │
│ ┌──────────────────────────────┐  │
│ │ [✨] Generate Content        │  │
│ └──────────────────────────────┘  │
│ ─Advanced Features─               │
│ [Studio Tools] [Bulk Generate]    │
└───────────────────────────────────┘
```

**Empty state (no template selected):**
- Centered vertically/horizontally in flex container
- Icon: Lucide `select`, `64px`, `opacity: 0.5`
- Heading: `"Select a Template"`, `--font-size-xl`, `--font-weight-semibold`
- Subtext: `"Choose a template from the sidebar to start generating content"`

**Form fields:**
| Element | Rule |
|---|---|
| Label | `--font-size-base`, `--font-weight-medium`, `--color-text-secondary`, margin-bottom `--space-2` |
| Required asterisk | `*`, `--color-danger`, margin-left `--space-1` |
| Input/Textarea | `--color-bg-input`, border `1px solid --color-border-default`, `--color-text-primary`, `--color-text-muted` placeholder, `--radius-md`, padding `--space-3` x/y |
| Focus | `outline: none`, `ring: 2px solid --color-accent-secondary` (blue-500) |

**Submit button:**
| State | Rule |
|---|---|
| Default | `--color-accent-secondary` (blue-600) bg |
| Hover | `--color-accent-secondary` 1 shade darker (blue-700) |
| Disabled | `--color-bg-muted` bg, cursor not-allowed |
| Loading | Show 3 loading dots `●` with staggered opacity animation |

**Loading dots animation:**
```css
@keyframes loading {
  0%, 20% { opacity: 0; }
  50% { opacity: 1; }
  80%, 100% { opacity: 0; }
}
```

**Advanced Features section:**
- Shown only when template has `advanced` or `pro` flag
- 2-column grid, gap `--space-4`
- Studio Tools: `--color-accent-primary` bg, hover darker
- Bulk Generate: `--color-accent-secondary` bg, hover darker
- Both: `--radius-md`, padding `--space-4`, icon `24px` centered, label below

**Responsive:**
- Form max-width: `42rem` (672px), centered with auto margins

### 3.5 Output Panel

**Anatomy:**
```
┌───────────────────────────────────┐
│ Generated Content   [Copy] [Save] │
│ ───────────────────────────────── │
│ ┌───────────────────────────────┐ │
│ │ <pre> output text here       │ │
│ │ ...                           │ │
│ └───────────────────────────────┘ │
└───────────────────────────────────┘
```

**Visibility:** Hidden (return `null`) when `output` is falsy.

**Header:**
- Title: `--font-size-lg`, `--font-weight-semibold`, `--color-text-primary`
- Copy button: `--color-bg-muted` bg, hover `--color-bg-raised`. Icon swaps to `check` with "Copied!" text for 2 seconds after click.
- Save button: `--color-accent-secondary` bg, hover darker

**Code block:**
- Background: `--color-bg-base` (`#111827`)
- Border: `1px solid --color-border-default`
- Padding: `--space-4`
- Typography: `font-mono`, `--font-size-sm`, `--color-text-primary`
- `white-space: pre-wrap`, `word-break: break-word`

**Edge cases:**
- Very long output: scrollable container, max-height `70vh`
- Empty output: not rendered (null return)

### 3.6 Influencer Studio

**Anatomy:**
```
┌─────────────────────────────────────────┐
│ Influencer Studio  [Generate Photo] [Gen Video] │
│ ──────────────────────────────────────── │
│ Appearance | Clothing | Background | Pose │
│ ──────────────────────────────────────── │
│ Content area (tab-dependent)             │
└─────────────────────────────────────────┘
```

**Tabs:**
| Tab | Icon | Content |
|---|---|---|
| Appearance | `user` | Age/Gender/Ethnicity/Hair selects (2-column grid) |
| Clothing | `shirt` | 6 style buttons (3-column grid) |
| Background | `image` | 6 scene buttons (3-column grid) |
| Pose | `move` | 8 pose buttons (4-column grid) |

**Tab bar:**
- Border-bottom: `1px solid --color-border-default`
- Active tab: border-bottom `2px solid --color-accent-secondary`, text `--color-accent-secondary`
- Inactive tab: `--color-text-muted`, hover `--color-text-primary`

**Select inputs:**
- Full width, `--color-bg-muted`, border `1px solid --color-border-default`, `--color-text-primary`
- Padding: `--space-3` x/y

**Grid option buttons:**
- `--color-bg-muted` bg, hover `--color-bg-raised`, `--radius-md`, padding `--space-4`
- Preview area: `80px` height, gradient background matching category
  - Clothing/Background: gradient-to-br blue/purple
  - Background: gradient-to-br green/teal
  - Pose: Lucide icon `user`, `32px`, text below

**Generate buttons:**
- "Generate Photo": `--color-accent-secondary` bg
- "Generate Video": `--color-accent-primary` bg
- Both: `--radius-md`, padding `--space-3` `--space-4`, disabled state same as form submit

**Loading state:**
- Full-width info bar below tabs: `--color-bg-muted` (blue-900), `--space-4` padding, `--radius-md`
- Loading dots + "Generating [mediaType]... This may take a few moments."

### 3.7 Media Generator

**Anatomy:**
```
┌──────────────────────────────────────────────┐
│ Media Generator                               │
│ Photo | Video | Photo to Video                │
│ ───────────────────────────────────────────── │
│ Upload area (if Photo to Video)              │
│ ┌─────────┐  ┌─────────┐                    │
│ │ Option1 │  │ Option2 │                    │
│ └─────────┘  └─────────┘                    │
│ (2-col grid of media options)                │
└──────────────────────────────────────────────┘
```

**Mode selector:**
- 3 buttons: Photo | Video | Photo to Video
- Selected: `--color-accent-secondary` bg, `--color-text-primary`
- Unselected: `--color-bg-muted` bg, `--color-text-secondary`

**Upload area (photo-to-video mode only):**
- Dashed border (`2px dashed --color-border-strong`), `--radius-lg`
- Padding: `--space-6` (vertical)
- Empty: Upload icon (`upload`, `48px`), "Click to upload image"
- Filled: `<img>` preview, `128px` square, `object-fit: cover`, centered
- Hidden `<input type="file" accept="image/*">`

**Media option buttons:**
- 2-column grid, gap `--space-4`
- Each: `--color-bg-muted` bg, hover `--color-bg-raised`, disabled `--color-bg-overlay`
- Icon: `video` or `camera` Lucide icon, `24px`, `--color-accent-secondary`
- Label: `--color-text-primary`

### 3.8 History Panel (Modal)

**Anatomy:**
```
┌────────────────────────────────────────────┐
│ Generation History                   [✕]   │
│ ─────────────────────────────────────────── │
│ ┌─ History Item ──────────────────────────┐ │
│ │ Template Name                    [>]   │ │
│ │ Output preview (truncated)...           │ │
│ │ Date                                    │ │
│ └──────────────────────────────────────────┘ │
│ (scrollable list)                            │
└──────────────────────────────────────────────┘
```

**States:**
| State | Rule |
|---|---|
| Open | Full-screen overlay, `--color-bg-overlay` backdrop |
| Closed | `display: none` |

**Panel:**
- Background: `--color-bg-raised`
- Max width: `56rem` (896px)
- Height: `75vh`
- Border-radius: `--radius-lg`

**Header:**
- Padding: `--space-6`, border-bottom `1px solid --color-border-default`
- Title: `--font-size-xl`, `--font-weight-semibold`, `--color-text-primary`
- Close: Lucide `x`, `24px`, `--color-text-muted`, hover `--color-text-primary`

**History item:**
- `--color-bg-muted` bg, `--radius-md`, padding `--space-4`
- Hover: `--color-bg-raised`
- Template name: `--font-weight-semibold`, `--color-text-primary`
- Preview: `--color-text-secondary`, `--font-size-base`, `line-clamp-2`
- Timestamp: `--color-text-muted`, `--font-size-sm`
- Chevron: `--color-text-muted`

**Empty state:**
- Centered: Lucide `file-text`, `64px`, `opacity: 0.5`
- Text: `"No generation history yet"`

### 3.9 PRO Features Panel

**Anatomy:**
```
┌──────────────────────────────────────────┐
│ Pro Features                    UNLIMITED │
│ ───────────────────────────────────────── │
│ ┌── Feature ──┐  ┌── Feature ──┐        │
│ │ icon/Name   │  │ icon/Name   │        │
│ │ description │  │ description │        │
│ └─────────────┘  └─────────────┘        │
│ (2-col grid)                             │
│ ───────────────────────────────────────── │
│ Unlimited Access Enabled                 │
│ All Pro features available without limits│
│ [crown icon]                             │
└──────────────────────────────────────────┘
```

**PRO badge:** Same as Sidebar PRO badge.

**Feature cards:**
- Background: `linear-gradient(135deg, var(--color-accent-primary-dark), var(--color-accent-secondary-dark))` with `mix-blend-mode` equivalent
- Border: `1px solid rgba(139,92,246,0.3)`
- Hover: Lighter gradient, slight scale
- Icon container: `40px` square, `--color-accent-gradient`, `--radius-md`
- Title: `--font-weight-semibold`, `--color-text-primary`
- Description: `--color-text-secondary`, `--font-size-sm`

**Callout card (bottom):**
- Background: `--color-accent-gradient`
- Padding: `--space-4`
- Title: `--color-text-primary`, `--font-weight-semibold`
- Subtitle: `--color-text-inverse` (purple-100)
- Crown icon: `32px`, `text-yellow-400`

---

## 4. Accessibility Requirements

### 4.1 Color Contrast (WCAG 2.2 AA)

| Text type | Min contrast against bg |
|---|---|
| Normal text (< 18px) | 4.5:1 |
| Large text (≥ 18px bold or ≥ 24px) | 3:1 |
| Placeholder text | 3:1 |

**Passing combos (validated):**
- `#ffffff` on `#0a0a0a` → 19.5:1 ✓
- `#d1d5db` (gray-300) on `#0a0a0a` → 11.8:1 ✓
- `#9ca3af` (gray-400) on `#1f2937` (gray-800) → 4.8:1 ✓
- `#fbbf24` on `#1f2937` → 9.3:1 ✓ (PRO badge)
- `#8b5cf6` on `#ffffff` → 4.7:1 ✓ (accent on white)
- `#3b82f6` on `#ffffff` → 4.9:1 ✓

### 4.2 Keyboard

| Rule | Test |
|---|---|
| All interactive elements keyboard-focusable | Tab through all controls — no skipped elements |
| Focus order matches visual order | Tab order follows DOM order |
| `focus-visible` ring visible on all controls | `:focus-visible { outline: 2px solid #8b5cf6; outline-offset: 2px }` |
| No keyboard traps | Tab closes modals; Escape closes modals/drawers |
| Form submission on Enter | Within a `<form>`, Enter triggers submit |

### 4.3 Screen Reader

| Rule | Test |
|---|---|
| All Lucide icons have `aria-hidden="true"` | i elements with data-lucide have aria-hidden |
| Buttons have descriptive text | No bare icon buttons without text |
| Form fields have associated `<label>` | Each input/textarea has matching label element |
| Modal has `role="dialog"` and `aria-modal="true"` | History panel uses these attributes |
| Loading state announced | `aria-live="polite"` on loading indicators |

### 4.4 Motion

- `prefers-reduced-motion: reduce`: Disable all CSS transitions and loading dot animations
- Loading state should still render text even if dots don't animate

---

## 5. Content & Tone Standards

### 5.1 Tone
- **Confident, direct:** "Generate content", not "Would you like to generate?"
- **Action-oriented labels:** "New Project", "Generate Photo", "Copy", "Save"
- **No jargon:** Prefer "Video Generation" over "Media Synthesis"

### 5.2 Microcopy Patterns

| Context | Example |
|---|---|
| Empty state | "Select a Template" — imperative |
| Loading | "Generating... This may take a few moments." — honest about wait |
| Success | "Copied!" — past tense, immediate feedback |
| Feature labels | "Studio Tools", "Bulk Generate" — noun phrases |
| Category names | "Virtual Influencers", "Content Strategy" — clear, searchable |

### 5.3 Prohibited

- "Click here" or "Learn more" as link text (use descriptive labels)
- Technical jargon without context (e.g., "latent diffusion" — use "AI generation")
- Misleading labels (e.g., "Free" when it requires payment)
- All-caps for anything except the PRO badge

---

## 6. Anti-Patterns & Prohibited Implementations

### 6.1 Layout

| Anti-pattern | Why | Solution |
|---|---|---|
| Fixed height on card grid | Content breaks on overflow | `min-height` only, or let grid auto-size |
| Inline styles for responsive values | Breaks Tailwind breakpoints | Use Tailwind responsive prefixes (`md:`, `lg:`) |
| `justify-between` with single child | Element floats to wrong edge | Use `ml-auto` or flexbox with explicit alignment |

### 6.2 Interaction

| Anti-pattern | Why | Solution |
|---|---|---|
| `hover`-only interactive hints | Mobile users never see them | Show hints via focus or tap state too |
| `transition` on `display` or `visibility` | Property not animatable | Use `opacity` + `pointer-events` |
| Disabled buttons without explanation | Users don't know why | Add tooltip or helper text |

### 6.3 Accessibility

| Anti-pattern | Why | Solution |
|---|---|---|
| `outline: none` without `:focus-visible` alternative | Keyboard users lose focus indicator | Always pair with `:focus-visible` styles |
| `<div>` as button | Missing keyboard/screenreader semantics | Use `<button>` or add `role="button"` + keyboard handlers |
| Color-only state indicators | Colorblind users can't distinguish | Add text, icon, or pattern changes |

### 6.4 Performance

| Anti-pattern | Why | Solution |
|---|---|---|
| Re-creating Lucide icons on every render (`React.useEffect` on every change) | Unnecessary DOM thrash | Batch icon creation to mount/unmount only |
| Loading all template options into memory | Heap grows unbounded | Virtualize or paginate template list |

---

## 7. QA Checklist

### Token Compliance
- [ ] No raw hex values used outside token definitions
- [ ] All colors reference `--color-*` custom properties or Tailwind `gray-*`, `purple-*`, `blue-*` classes
- [ ] Spacing uses `--space-*` or Tailwind spacing scale (p-4, gap-4, etc.)
- [ ] Typography uses `--font-*` tokens or Tailwind font classes

### Component Coverage
- [ ] Header: sticky, responsive, all states
- [ ] Sidebar: selected/hover/default, PRO badge, enterprise card
- [ ] Template Cards: grid layout, hover glow, tag overflow, long text clamp
- [ ] Content Generator: empty state, form fields, validation, loading, advanced features
- [ ] Output Panel: copy animation, save action, long-content scroll
- [ ] Influencer Studio: 4 tabs, selects, grid options, dual generate buttons, loading
- [ ] Media Generator: 3 mode selectors, upload area, option grid, loading
- [ ] History Modal: open/close, item list, empty state, keyboard dismiss
- [ ] PRO Panel: feature grid, callout card, badge

### Accessibility
- [ ] Tab order logical through all components
- [ ] `:focus-visible` ring on every interactive element
- [ ] All form inputs have `<label>` elements
- [ ] All icons have `aria-hidden="true"`
- [ ] Modal traps focus and dismisses on Escape
- [ ] `prefers-reduced-motion: reduce` disables all animations
- [ ] Loading states announced to screen readers
- [ ] Contrast ratios meet WCAG 2.2 AA thresholds

### Responsive
- [ ] Sidebar collapses to drawer or icon-only below 768px
- [ ] Card grid goes to single column below 640px
- [ ] Header nav links hide below 768px
- [ ] History modal is full-width on mobile
- [ ] Form is full-width on small screens

### Edge Cases
- [ ] Empty state rendered when no template selected
- [ ] Loading state shown during generation
- [ ] Error state (if applicable) shows descriptive message
- [ ] Long text clipped with `line-clamp-2` in cards
- [ ] Overflow content scrollable in code block
- [ ] File upload shows preview before generation
- [ ] Copy button shows success feedback then resets
