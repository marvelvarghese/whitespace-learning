# WhiteSpaceLearning UI

The shared design system for the learner app (WS-10). Use these parts instead of one-off markup, so every popup, menu, button and dialog looks and behaves the same. Styles live in `ui.css`, which the learner layout imports once.

## Tokens

**Theme colours** come from `learn.css`, so every component follows Light, Dark and System.

| Token | Use |
|---|---|
| `--bg` | Page background |
| `--surface` | Cards, popovers and dialogs |
| `--text` | Body text |
| `--muted` | Secondary text |
| `--line` | Borders |
| `--accent` / `--accent-text` | Primary buttons and the avatar |
| `--accent-soft` | Hover backgrounds |

**System tokens** (in `ui.css`):

| Token | Value / use |
|---|---|
| `--ui-radius-pill` / `-lg` / `-md` / `-sm` | 999 / 16 / 12 / 8 px |
| `--ui-shadow-pop` | Popovers and menus. Nothing else floats with a shadow (sticky notes excepted). |
| `--ui-shadow-dialog` | Dialogs |
| `--ui-z-header` / `-pop` / `-dialog` | 10 / 40 / 60 |
| `--ui-focus` | The amber focus ring on every interactive part |
| `--ui-amber`, `--ui-amber-text`, `--ui-teal`, `--ui-danger` | Brand accents. Danger is for destructive actions only. |
| `--ui-font-mono`, `--ui-font-serif` | Labels and kickers (IBM Plex Mono); headings (Lora). Body text is Hanken Grotesk. |

## Components

| Part | When to use it |
|---|---|
| `.ui-btn` (default primary), `.secondary`, `.ghost`, `.danger`, `.sm` | Every button and button-like link. One primary per area. `danger` only confirms something destructive. |
| `.ui-field`, `.ui-label`, `.ui-hint` | Text inputs, with a label above and an optional hint below |
| `.ui-chip` | Tags. Holds an optional × button to remove it. |
| `.ui-avatar` | A person's initial. Rendered as a `<button>`, it opens their menu. |
| `<Popover>` | A panel anchored to a trigger. Click opens it. Esc, an outside click or choosing an item closes it. Focus returns to the trigger, and the arrow keys move between items. |
| `<MenuHead>`, `<MenuLabel>`, `<MenuSeparator>`, `<MenuLink>`, `<MenuButton>`, `<MenuRadio>` | The contents of a menu Popover. Use `MenuRadio` for one-of choices (the theme) and `danger` for sign out or delete. |
| `<Dialog>` | A centred modal on the native `<dialog>`, which traps focus and makes the page behind inert. Esc or a backdrop click closes it. Give it a title, an optional description, content and `actions` (Cancel then the primary action). |
| `useConfirm()` (inside `<ConfirmProvider>`, already in the layout) | `await confirm({ title, description, confirm, danger })` → `true` or `false`. Never use `window.confirm` or `window.prompt`. |

## Rules

- **Popovers:** menus open below their trigger and align to its end. Never open a menu on hover.
- **Destructive actions:** they always go through `useConfirm` with `danger: true`, and the confirm label names the action ("Delete note", "Hide thread").
- **Motion:** popovers and dialogs animate in for about 150 ms, and not at all with reduced motion.
- **Keyboard and screen readers:** everything is reachable by keyboard, and every icon-only button has an `aria-label`.

## Where they are used

- **Profile menu:** `components/learn/AccountMenu.tsx`
- **Tag editor and note delete confirm:** `app/(learn)/notes/NotesBoard.tsx`
- **Hide-thread and hide-reply confirms:** `ThreadsPanel.tsx`
