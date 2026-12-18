<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- One document editor at `/` with an Invoice / Delivery Note switch sharing the same product rows; delivery mode hides price, VAT columns and the totals/bank footer, and carries no signature footer, so products are entered once.
- Batch number and expiry date are maintained only on the saved product (product list section) and render read-only on documents, so a document row can never disagree with the product record.
- Document PDF exports use a fixed paper-width, high-resolution lossless PNG capture after fonts load, with clone animations disabled and row-aware slices with repeated headings; this prevents faded text, compression artifacts, viewport-dependent columns and split rows.
- Saved products, customers, and documents are accessible only through encrypted-session-gated server functions; database grants exclude anonymous and authenticated clients, because the shared-password gate must protect data as well as navigation.
- Customer/document operations remain in records.functions.ts; documents use type + number for overwrite identity.
- Keep editor navigation in the document workspace shell with workspace-only theme tokens, a collapsible desktop icon rail, and a controlled mobile Sheet sharing the same section list; document markup and export styling remain isolated so navigation changes do not change printed documents.
- Printing must output only the document: hide editor chrome from the print media block in src/styles.css (plain-CSS `display` rules beat Tailwind's layered `print:hidden`), and give the printed table its own column widths so narrow headings like VAT% are not clipped.
- Shared-password access uses server-only secrets, timing-safe verification, an encrypted one-day cookie tied to the current password, and a database-backed attempt limiter; every private read/write uses requireWorkspace before loading the privileged client.
- Keep private company/address/payment literals in gated server handlers, not route modules, so locked browsers receive only generic public branding.
- The standalone delivery receipt lives in its own workspace section and renders a separate export/print article; keep its receiver signature and box count isolated from the shared product-based document editor to preserve existing documents.
- Inventory uses saved product IDs and gated server functions; a transaction-locked, idempotent database adjustment records each movement and prevents negative stock. Receive/deliver actions are manual, never triggered by document saves or exports, to avoid double deductions.
- Inventory customer downloads include all saved products with current batch, expiry and quantity; generate the PDF with vector text and prepare it before the download click for crisp, reliable exports.
