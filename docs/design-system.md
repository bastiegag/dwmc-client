# Design System

## Ownership and structure

The design system is implemented in the application rather than distributed as
a separate package.

- `src/components/ui/` contains shadcn-style primitives backed by Base UI where
  an accessible headless primitive is useful, plus semantic native HTML
  components for layout and content. Primitives are grouped by category:
  `actions/`, `forms/`, `overlays/`, `navigation/`, `feedback/`,
  `data-display/`, `disclosure/`, and `layout/`. Each file is PascalCase and
  exports one component family. Stories and focused behavior tests are
  colocated beside components where they provide useful coverage; not every
  styling-only primitive needs a separate test file.
- Interactive `DatePicker` belongs in `forms/`; the reusable `Calendar`
  primitive it composes remains in `data-display/`.
- Import primitives from the root barrel `@/components/ui`, which re-exports
  each category barrel. Inside `src/components/ui/`, primitives import sibling
  or cross-category files by relative path (for example `../actions/Button`)
  and never import the root barrel, which avoids circular imports.
- `CurrencyInput` lives in `src/components/form/` and is not part of the UI
  barrel.
- `src/components/form/` contains reusable labeled inputs and form feedback.
- `src/components/layout/` contains navigation and application shell elements.
- `src/features/*/components/` contains domain-specific compositions.
- `src/stories/foundations/` documents tokens such as colors, typography,
  spacing, and surfaces.
- Component stories remain beside their components; foundation stories remain in
  `src/stories/foundations/` because they do not belong to one component.

Prefer existing primitives and feature patterns before adding a new component.
Do not duplicate a shared primitive inside a feature.

### Card surfaces

Cards use a flat surface with the semantic `bg-card` color, consistent
rounding, and internal padding. The shared `Card` component must not add
decorative borders, shadows, gradients, or elevation effects.

Interactive cards remain flat. They may use a subtle semantic background-color
change on hover and retain a visible `focus-visible` indicator, but must not
use hover shadows, scale or translate effects, or decorative borders to imply
interactivity. Internal separators, progress indicators, status indicators,
and nested muted backgrounds remain appropriate when they communicate content
structure or state.

The shared primitive library includes overlays and interactions (dialog, drawer,
sheet, dropdown menu, combobox, tooltip, accordion, and number field), form
foundations (field, fieldset, input group, color picker, icon picker, and
currency input), and semantic content primitives (table, pagination,
separator, skeleton, and scroll area).
These components own accessibility and interaction behavior, but not feature
data fetching or business rules. Currency input values use decimal strings (or
`null` for empty) so callers can preserve monetary precision without relying on
binary floating-point values.

## Tailwind and tokens

Tailwind CSS v4 is configured through CSS imports in
`src/styles/globals.css`. The theme is split into:

- `colors.css` for primitive OKLCH colors and semantic tokens.
- `typography.css` for the Montserrat font, type scale, and text utilities.
- `radius.css` for the base radius and derived radius tokens.
- `utilities.css` for shared CSS utilities.

Primitive tokens describe the palette, while semantic tokens describe usage:
background, foreground, card, border, input, ring, primary, secondary,
destructive, success, warning, info, muted, accent, and their foreground or
subtle variants, plus dedicated `link` and `link-hover` tokens. Components
should consume semantic tokens instead of hardcoded colors. Link text remains
underlined by default so links are distinguishable without relying on color.

Both `:root`/`.light` and `.dark` define the semantic surface and status
tokens. The existing identity uses lavender primary colors, teal secondary
colors, and distinct status colors.

## Themes and accessibility

`ThemeProvider` supports `light`, `dark`, and `system` preferences and persists
the existing storage key. System mode responds to operating-system theme
changes. Use the provider rather than adding a competing theme implementation.

All interactive controls need visible keyboard focus. Icon-only controls need
accessible labels. Dialogs need an accessible title and description, trap focus,
restore focus on close, and expose validation or API errors. Do not rely on
color alone to communicate state. Check text contrast, interactive states,
disabled states, and both light and dark themes in stories and tests. Muted
foreground and link tokens are selected to preserve readable text contrast
against their respective surfaces.

## Choosing native HTML or Base UI

Use native HTML for content, layout, and simple controls where the browser
already provides correct semantics and keyboard behavior (buttons, links,
tables, lists, native inputs, and separators). Use Base UI for behavior that
needs managed state and focus, such as dialogs, menus, comboboxes, tooltips,
accordions, and number fields. Wrappers in `src/components/ui/` should add only
styling and token-based defaults; they should not hide the Base UI API.

### Overlay selection

Use `Dialog` for conventional centered modal workflows and `ConfirmDialog` for
destructive confirmation. Use `Drawer` for mobile-first secondary tasks that
benefit from a bottom-up surface; it presents as a centered dialog on desktop
using the same mounted Base UI root, so a viewport resize does not replace form
state or create competing focus traps.

Compose drawers with `DrawerTitle`, an accessible close control, and
`DrawerBody`/`DrawerFooter` when content should scroll while actions remain
visible. `DrawerHandle` is an optional visual drag affordance; drag dismissal
starts only there, leaving native content scrolling and nested controls
unaffected. Use `preventClose` while a save is pending or unsaved data must be
protected. Swipe is an enhancement, not the only dismissal path.

Feature create/edit forms use the shared `FormDrawer` composition for a stable
header and responsive presentation. Keep form fields in `DrawerBody` and
primary/destructive form actions in `DrawerFooter` within the same form so
submission semantics and persistent actions are preserved.

Nested drawers use Base UI's nested Dialog support for focus, Escape priority,
and portal ordering. Base UI omits nested Backdrop primitives by default, so
the shared Drawer explicitly force-renders its existing Base UI backdrop.
Within the shared portal, equal layer tokens then order the child backdrop
above the parent popup and below the child popup; nested backdrops use a lighter
black overlay. Keep the parent mounted and its form state owned by the parent;
do not add a separate global overlay manager or escalate z-index values per
feature.

## Form fields and currency input

Use the composed fields exported from `src/components/form/` for the
recommended form composition: `TextField`, `PasswordField`, `CurrencyInput`,
`CheckboxField`, `SwitchField`, `TextareaField`, `SelectField`,
`AccountSelectionField`, `CategorySelectionField`, `ComboboxField`,
`RadioGroupField`, `NumberInputField`, `DatePickerField`, `DateNavigatorField`,
`ColorPickerField`, and `IconPickerField`. These provide the field label,
description, validation message, and accessibility relationships alongside
their existing UI controls.
Use the lower-level `Field`, `FieldLabel`,
`FieldDescription`, `FieldError`, and `Fieldset`/`FieldLegend` primitives when
a custom composition is needed; do not wrap an already-composed field in
another field wrapper.

For a single control, compose `FormField` with its typed render prop so the
control ID, label association, description/error references, invalid
state, required state, and disabled state stay in one place:

```tsx
<FormField id="email" label="Email" description="Used for account notices." required>
    {(controlProps) => <Input {...controlProps} type="email" />}
</FormField>
```

Spread `controlProps` onto native inputs. For custom controls, map the relevant
properties to the actual focusable trigger/input, and map `disabled` or
`required` to the custom control root when its API requires it. Do not spread
field props onto decorative wrappers or secondary actions such as a password
visibility button. Caller-provided `aria-describedby` IDs are merged and
deduplicated with rendered description/error IDs. Caller-provided `aria-label`
or `aria-labelledby` names are retained; a rendered error sets
`aria-invalid="true"` and removes its association when the error clears.

Use `Fieldset` and `FieldLegend` for grouped controls such as radio choices and
pickers. These lower-level compositions keep their group/legend semantics and
must associate the description and error with the actual group control.

`SelectField` accepts `options` and `groups` for common choices, or custom
popup `children` when option rendering needs more control. `ComboboxField`
accepts string `options` and supports custom option rendering or popup
children, while keeping the existing Combobox filtering and keyboard behavior.
Keep short lists in `SelectField`. Use `AccountSelectionField` and
`CategorySelectionField` for transaction and budget account/category choices:
they retain the desktop select and use a searchable, keyboard-operable nested
`SelectionDrawer` on mobile. Their mobile triggers use `SelectionFieldRow` to
show the selected account or category with its registered finance icon and
semantic color. `DatePickerField`, `ColorPickerField`, and
`IconPickerField` likewise keep their desktop popover/inline controls and use
the nested selection drawer on mobile; the icon selector searches the shared
finance registry. Their mobile triggers preview the selected value.
Selection drawers close after a choice and leave the parent form mounted. Do
not nest a second form or add another overlay manager.
Standard mobile select options use the same menu-row language as desktop
`SelectItem`: a plain full-width row with a reserved leading check indicator,
no individual card border, and a minimum 44px touch target. Category selection
uses the same row treatment while retaining its search and grouped options;
color and icon pickers remain specialized grids.
Use `DateNavigatorField` for transaction dates that support local-calendar
previous/next-day navigation. It wraps the existing calendar control; map its
`Date` values to date-only form/API strings with
`src/shared/date/date.utils.ts` so conversion remains local-calendar based.
For React Hook Form, use `Controller` when a control's value or callback
contract differs from a native input, such as `CurrencyInput`, select-like
controls, pickers, and date controls. Connect labels, descriptions, and errors
through the composed field props rather than duplicating their markup.

Account and section colors use the finite semantic color options in
`src/shared/semantic-colors.ts`; account and category icons use the shared
finance icon registry in `src/shared/finance-icons.ts`. Pickers and feature
displays must resolve from these registries rather than accepting arbitrary CSS
colors or maintaining separate icon maps.

`CurrencyInput` uses a `string | null` contract:

- `"12.50"`, `"0"`, and `"-25.99"` are decimal strings; `null` means empty.
  Empty is never converted to zero.
- Values are never rounded or truncated. Extra fraction digits are rejected
  while typing, and only up to the currency's fraction digits are accepted.
- Arithmetic must stay outside the component using decimal-safe logic. Do not
  use floating-point numbers as the source of truth.
- Focus shows an editable decimal with `.` as the separator. Blur shows
  `Intl.NumberFormat` currency output for the `locale` and `currency` props.
  Display formatting is never the source of truth.
- Intermediate input such as `-` or `12.` is preserved while focused and is
  normalised on commit (`12.` becomes `"12"`). Incomplete text is reverted on
  blur.
- Negative values are accepted only with `allowNegative`. `min` and `max` are
  validated against the decimal value; the range message appears after blur
  unless an `error` is supplied.

## Storybook

Storybook documents the implemented reusable UI, examples, and states. See the
[Storybook guide](storybook.md) for commands, hierarchy, deterministic data,
theme and viewport presets, interaction testing, and coverage gaps.

Where to edit each kind of value:

| Change                              | File                        |
| ----------------------------------- | --------------------------- |
| Primitive palettes, semantic colors | `src/styles/colors.css`     |
| Font families and text styles       | `src/styles/typography.css` |
| Base radius                         | `src/styles/radius.css`     |
| Shared utilities and motion guard   | `src/styles/utilities.css`  |
| Component variants and states       | the component's `.tsx` file |

Token decisions:

- The `sidebar-*` and `chart-*` color mappings were removed. Nothing in the app
  or Storybook used them, and the chart components use the primary color
  directly. Add tokens only when a component needs them.
- `--card-foreground` is defined in both themes.

Remaining gap:

- `--color-white` comes from Tailwind's default theme, not from DWMC tokens.

The final visual design is owned by the developer. The foundation and pattern
stories document the current implementation; they are not a design proposal.
