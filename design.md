```markdown
---
design_system:
  colors:
    background: "#000000"
    surface: "#1C1C1E"
    surface_bright: "#FFFFFF"
    text_primary: "#FFFFFF"
    text_secondary: "#8E8E93"
    accent_gradient: "linear-gradient(135deg, #A5B4FC, #C084FC, #F472B6, #FB923C, #4ADE80)"
    border_subtle: "rgba(255, 255, 255, 0.1)"
  typography:
    font_family: "Inter, -apple-system, BlinkMacSystemFont, sans-serif"
    scales:
      display: { size: "32px", weight: "600", letter_spacing: "-0.02em" }
      heading: { size: "20px", weight: "500", letter_spacing: "-0.01em" }
      body_bold: { size: "15px", weight: "600" }
      body_regular: { size: "14px", weight: "400" }
      caption: { size: "12px", weight: "400" }
  spacing:
    unit: 4
    container_padding: "20px"
    stack_gap: "24px"
    inline_gap: "12px"
  radius:
    xl: "28px"
    lg: "24px"
    md: "16px"
    full: "9999px"
  shadows:
    inner_glow: "inset 0 1px 1px rgba(255,255,255,0.1)"
---

## 🔬 Design Audit
- **Style:** Modern Dark-Mode Fintech / Premium Minimalist.
- **Mood:** Sophisticated, high-contrast, energetic (via gradients).
- **Screen Type:** Mobile Dashboard (iOS Native feel).
- **Visual Hierarchy:** Focuses heavily on the "Total Balance" via a vibrant mesh-gradient card, followed by high-contrast quick actions.

## 🎨 Color Palette & Design Tokens
- **Primary Background:** `#000000` (Pure Black).
- **Secondary Surface:** `#1C1C1E` (Dark Gray for buttons and list icons).
- **Primary Action:** `#FFFFFF` (Used for the 'Top Up' button to create maximum prominence).
- **Typography Primary:** `#FFFFFF` (Titles, Balance, Primary labels).
- **Typography Secondary:** `#8E8E93` (Subtitles, "Welcome back", Transaction categories).
- **Visual Accent:** Multi-color mesh gradient (Purple, Blue, Pink, Orange, Green) used as the background for the main balance card.

## 🧩 Components Detected (Inventory)
1.  **Header Profile:** Circular avatar image + two-line text stack.
2.  **Icon Button (Notification):** Outlined bell icon inside a circular container with a subtle border.
3.  **Hero Card:** Large rounded container (`radius-xl`) with mesh gradient background.
4.  **Dropdown Pill:** White background pill inside the card for card selection (`Main card **** 6510`).
5.  **Action Buttons (Grid):** 
    - `Send` & `Receive`: Dark surface (`#1C1C1E`), white icon/text.
    - `Top Up`: White surface (`#FFFFFF`), black icon/text (Active/Primary state).
6.  **Section Header:** Horizontal flex container with "Recent Transaction" (Left) and "View all" (Right).
7.  **Transaction List Item:** 
    - Leading: Circular dark icon container with brand logo (Netflix, Starbucks, etc.).
    - Center: Title and Category vertical stack.
    - Trailing: Negative amount text (`-$0.00`).
8.  **Floating Bottom Nav:** Pill-shaped dark container with four icons; active state indicated by a white circular background behind the icon.

## ⚛️ Atomic Design Specification

### Atoms
- **Icons:** Thin-stroke line icons (Arrow-up-right, Arrow-down-left, Plus, Bell, Eye, Grid, Chart, Message, Settings).
- **Typography:** Sans-serif (SF Pro style).
- **Shapes:** Circles (Avatar, Icon backgrounds), Rounded Rectangles (Cards, Buttons).

### Molecules
- **Quick Action Tile:** A square-ish rounded button containing an icon and a label.
- **Transaction Row:** Combination of an icon, two text layers (Title/Subtitle), and a trailing value.
- **Card Selector:** A pill-shaped button with text and a chevron-down icon.

### Organisms
- **Balance Card:** The mesh-gradient container holding the card selector, balance amount, and visibility toggle (eye icon).
- **Action Bar:** A 3-column grid layout for primary financial movements.
- **Navigation Bar:** A floating, high-radius container at the bottom of the viewport.

## 📐 Layout & Viewport Composition
- **Grid System:** Single column with internal 3-column grid for actions.
- **Margins:** 20px side margins (Left/Right).
- **Vertical Rhythm:**
    - Top: Status bar + Header (approx. 60px).
    - Hero: Large card (approx. 35% of viewport height).
    - Actions: Fixed height row (approx. 100px).
    - List: Flexible height scrolling area.
    - Bottom: Floating navigation (approx. 64px height) with safe-area padding.
- **Alignment:** Center-aligned icons within containers; left-aligned text for list items; right-aligned currency values.
```