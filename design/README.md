# Design References

This folder contains the owner's UI draft and approved visual references.

## Owner UI draft

The current reference implementation is in `WebUI/`:
- `WebUI/index.html`
- `WebUI/app.js`
- `WebUI/style.css`

The prototype is titled **Edge Ledger**. It is a visual and interaction reference, not the production source of truth. Read `../docs/UI_DRAFT_AUDIT.md` before reusing its behavior. In particular, do not copy its mock trades, invented second playbook, 17-concept list, or incomplete calculation logic into production.

## Folder conventions

- `references/`: original editable design files, prototypes, or reference documents.
- `screenshots/`: screenshots supplied by the owner or captured from approved implementation states.
- `assets/`: approved icons, logos, fonts, and other design assets (respecting licenses).

## Evidence layout requirement

The owner-supplied reference shows M15 evidence and its note above Entry and Exit. Entry and Exit should be side by side on desktop and stack on narrow screens. The prototype already implements this layout in its whole-page evidence view.

## Rules

1. Keep original owner-supplied files unchanged; place working copies elsewhere if edits are needed.
2. Record the source and purpose of each asset.
3. Do not treat an unreviewed draft as final approval.
4. Do not introduce new screens or product features merely because a design reference contains them; reconcile design with workbook scope.
5. Update `docs/PROGRESS.md` when new design material is received and reviewed.
