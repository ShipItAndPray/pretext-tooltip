# @shipitandpray/pretext-tooltip

[![Live Demo](https://img.shields.io/badge/demo-live-brightgreen)](https://shipitandpray.github.io/pretext-tooltip/) [![npm](https://img.shields.io/npm/v/@shipitandpray/pretext-tooltip?color=blue)](https://www.npmjs.com/package/@shipitandpray/pretext-tooltip)

> **[View Live Demo](https://shipitandpray.github.io/pretext-tooltip/)**
Zero-flash tooltips that know their exact dimensions before rendering. No repositioning flash, no layout shift.

## The Problem

Every tooltip library follows this pattern:

1. Render tooltip (invisible)
2. Measure its DOM dimensions
3. Reposition based on measurements
4. Show tooltip

This causes a 1-frame flash where the tooltip appears at the wrong position before snapping into place.

## The Solution

**Pretext Tooltip** uses [@chenglou/pretext](https://github.com/chenglou/pretext) to measure text dimensions using pure JavaScript font metrics -- before any DOM node exists. The tooltip appears at the correct position on the very first frame.

```
Traditional:  render -> measure -> reposition -> show  (flash!)
Pretext:      measure (JS) -> render at correct position  (no flash)
```

## Install

```bash
npm install @shipitandpray/pretext-tooltip @chenglou/pretext react
```

## Usage

### Basic

```tsx
import { Tooltip } from '@shipitandpray/pretext-tooltip'

function App() {
  return (
    <Tooltip content="This tooltip appears instantly with no flash">
      <button>Hover me</button>
    </Tooltip>
  )
}
```

### Placement

```tsx
<Tooltip content="Above the button" placement="top">
  <button>Top</button>
</Tooltip>

<Tooltip content="Below the button" placement="bottom">
  <button>Bottom</button>
</Tooltip>

<Tooltip content="Left side" placement="left">
  <button>Left</button>
</Tooltip>

<Tooltip content="Right side" placement="right">
  <button>Right</button>
</Tooltip>
```

The default placement is `"auto"`, which tries top, then bottom, then right, then left -- picking the first that fits within the viewport.

### Global Defaults

```tsx
import { TooltipProvider, Tooltip } from '@shipitandpray/pretext-tooltip'

function App() {
  return (
    <TooltipProvider font="14px Roboto" maxWidth={300} delay={100}>
      <Tooltip content="Uses provider defaults">
        <button>Hover me</button>
      </Tooltip>
    </TooltipProvider>
  )
}
```

### Hook API

For imperative control:

```tsx
import { useTooltip } from '@shipitandpray/pretext-tooltip'

function MyComponent() {
  const { show, hide, isVisible, position } = useTooltip({
    content: 'Dynamic tooltip',
    placement: 'top',
  })

  return (
    <button
      onMouseEnter={(e) => show(e.currentTarget.getBoundingClientRect())}
      onMouseLeave={() => hide()}
    >
      Custom trigger
    </button>
  )
}
```

### Positioner (Headless)

Use the positioning math without React:

```ts
import { calculateTooltipPosition } from '@shipitandpray/pretext-tooltip'

const pos = calculateTooltipPosition(
  'Tooltip text',
  '13px Inter',
  250,       // maxWidth
  18,        // lineHeight
  { x: 10, y: 6 }, // padding
  triggerElement.getBoundingClientRect(),
  window.innerWidth,
  window.innerHeight,
  'auto',
  8,         // offset
)

// pos = { x, y, width, height, actualPlacement }
```

## API

### `<Tooltip>`

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `content` | `string` | required | Tooltip text |
| `placement` | `'top' \| 'bottom' \| 'left' \| 'right' \| 'auto'` | `'auto'` | Preferred placement |
| `font` | `string` | `'13px Inter'` | CSS font shorthand for measurement |
| `maxWidth` | `number` | `250` | Max tooltip width in px |
| `lineHeight` | `number` | `18` | Line height in px |
| `padding` | `{ x: number; y: number }` | `{ x: 10, y: 6 }` | Inner padding |
| `offset` | `number` | `8` | Gap between trigger and tooltip |
| `delay` | `number` | `200` | Show delay in ms |
| `className` | `string` | -- | CSS class for the tooltip element |
| `children` | `ReactElement` | required | Trigger element |

### `<TooltipProvider>`

Accepts all the same config props as `<Tooltip>` (except `content`, `children`, `className`). Nested providers merge with their parent.

### `useTooltip(options)`

Returns `{ show, hide, isVisible, position }`.

- `show(triggerRect: DOMRect)` -- start the show delay
- `hide()` -- cancel any pending show and hide the tooltip
- `isVisible: boolean`
- `position: { x, y, width, height, actualPlacement } | null`

### `calculateTooltipPosition(...)`

Pure function. No React, no DOM writes. Takes text + font + trigger rect, returns exact pixel coordinates.

### `measureTooltip(...)`

Returns `{ width, height }` for a tooltip's content using Pretext. No DOM needed.

## Comparison with Floating UI

| Feature | Floating UI | Pretext Tooltip |
|---------|-------------|-----------------|
| Positioning approach | Render, measure DOM, reposition | Measure text with JS, render once |
| First-frame flash | Yes (1-frame reposition) | No |
| DOM measurements | Reads tooltip + reference | Reads reference only |
| Bundle size | ~5-12KB (core + DOM) | < 5KB + pretext peer |
| Dependencies | `@floating-ui/dom` | `@chenglou/pretext` |
| Middleware system | Complex (flip, shift, offset, arrow...) | Built-in flip + clamp |
| Rich HTML content | Yes | Text only (by design) |
| Framework support | React, Vue, Svelte, vanilla | React (headless positioner is vanilla) |

**When to use Pretext Tooltip:** You have text-only tooltips and want zero visual flash.

**When to use Floating UI:** You need rich HTML tooltips, arrow elements, complex middleware chains, or non-React frameworks.

## License

MIT
