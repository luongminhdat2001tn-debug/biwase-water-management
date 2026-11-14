# Warehouse Page Spec (English)

## Overview
Warehouse management page (`app/warehouse/page.tsx`) for 4 warehouses.
Shared shell via `components/sidebar.tsx`. All Supabase access via `lib/db.ts`.

## Feature: Red Alert for Mandatory Fields in "Nhap Lieu" Form
- Modal: `modalType === 'import'` (used for both create + edit).
- Mandatory fields (8): `code` (Ma hang), `name` (Ten hang), `unit` (Don vi tinh),
  `quantity` (So luong), `weight` (Khoi luong), `weightUnit` (Don vi khoi luong, non-empty),
  `location` (Vi tri), `importDate` (Ngay nhap lieu).
- Optional: `productImage`, `locationImage`. `weightUnit` still initializes to `kg`,
  but clearing it blocks save with `Vui lòng nhập đơn vị khối lượng`.
- Behavior (approved):
  - On Save (`handleSave`), validate all 8 fields first. If any empty, show inline red alert
    per field and block save (no Supabase calls, no generic `alert()` for missing fields).
  - Visual reuses existing duplicate-warning pattern: input `border-red-500 bg-red-50`
    + message `<p class="text-red-600 text-xs mt-1">...</p>` (Vietnamese).
  - Errors clear live: each input `onChange` clears its own error.
  - `formErrors` reset on modal open (`handleImport`, `handleEdit`) and on close.
  - Duplicate code/name checks unchanged and run only after mandatory check passes.
- Files: only `app/warehouse/page.tsx` (+ this spec).

## Feature: Mandatory Export Reason in "Xuat Kho" Modal (via history_log.details)
- Modal: `modalType === 'export'` in `app/warehouse/page.tsx`, section `THÔNG TIN XUẤT KHO`.
- UI: new `Lý do *` field (Textarea) directly below `Số lượng xuất *` input.
- No schema change: reuse existing `history_log.details` (TEXT). No new column on
  `products` or `history_log`; no change to `Product` interface in `lib/constants.ts`.
- Validation:
  - `Số lượng xuất *`: mandatory, must be > 0 and <= stock. Replaces existing
    `alert()` guards with inline red errors below the quantity input (same visual
    pattern as Nhập liệu form). Messages: empty / <= 0 -> `Vui lòng nhập số lượng xuất lớn hơn 0!`;
    > stock -> `Số lượng tồn kho không đủ! Hiện có: {stock} {unit}`.
    Error clears live on change; blocks save with no DB calls when invalid.
  - `Lý do *`: mandatory. Empty = `''`, `null`, `undefined`, or whitespace-only.
    On `Xác Nhận Xuất Kho` (`handleConfirmExport`), if reason is empty:
  - Show inline red error below the field: `Vui lòng nhập lý do xuất kho!`
    (input `border-red-500 bg-red-50` + message `<p class="text-red-600 text-xs mt-1">...</p>`,
    same pattern as Nhập liệu form). No generic `alert()` for this case.
  - Block save: no `updateProduct` / `addHistoryEntry` calls.
  - Error clears live when user types (`onChange` clears its own error).
  - State (`exportReason`, `exportReasonError`, `exportQuantityError`) resets on modal
    open (`handleExport`), on product re-search, and on close (X / Hủy buttons).
- Save behavior: on valid submit, append reason into the existing `details` message, e.g.
  `Xuất {qty} {unit} — Lý do: {reason}`. History page + Excel export show it via the
  existing `Thông tin chức năng` (`details`) column with no changes needed.
- Files: `app/warehouse/page.tsx` (+ this spec). No changes to `lib/db.ts`,
  `lib/constants.ts`, `supabase/schema.sql`, or history page.

## Feature: Per-Warehouse Tab Visibility (via warehouse permission IDs)
- Tabs render from `visibleWarehouses = WAREHOUSES.filter(w => canAccessWarehouse(user, w.id))`
  (`canAccessWarehouse` / `getAccessibleWarehouseIds` in `lib/constants.ts`;
  admin bypasses, others need the matching ID in `chucNang`).
- Default `selectedWarehouse` is the user's first accessible warehouse in `WAREHOUSES`
  array order (not hardcoded `kho-vat-tu`); initial `loadProducts` loads that warehouse. If the current selection
  ever becomes inaccessible, fall back to the first accessible one.
- Empty access: render a notice card
  `Bạn không có quyền truy cập kho nào. Vui lòng liên hệ quản trị viên.`
  instead of the product table.
- No changes to product search, import/export/addmore modals, `loadProducts`, inventory
  page, history page, sidebar, or auth. Tab filtering inherently scopes data because
  everything loads per selected warehouse.
- Permission IDs are defined in `docs/specs/account.md`.

## Feature: Edit & Delete Action Columns ("Thao tác", "Xóa")
- Table gains two columns at the end of the product table in `app/warehouse/page.tsx`:
  - `Thao tác`: ghost icon button (`Edit2`, title `Sửa`) -> opens the edit modal.
  - `Xóa`: ghost icon button (`Trash2`, title `Xóa`) -> confirm + soft delete.
- Gate (approved): BOTH columns (header `th` + cell) render only when `canImport`
  (`user?.isAdmin || chucNang.includes('nhap-lieu')`) — the same constant already used
  for the header buttons (line ~475). Not `ton-kho`.
  - Accepted consequence (explicitly approved): a user with ONLY `ton-kho` /
    `them-tai-khoan` loses edit/delete ability everywhere once the edit form leaves
    the inventory page. Header buttons keep their existing `nhap-lieu`/`xuat-kho` gates;
    `canAccessWarehouse` tab gating unchanged.
- Column count 6 -> 8; the existing `colSpan={8}` on loading/empty rows already matches,
  no colSpan change needed.

### Edit modal (moved from `app/inventory/page.tsx`, behavior unchanged)
- Dedicated modal `isEditModalOpen` (NOT the Nhập Liệu modal): title `Sửa Sản Phẩm Tồn Kho`.
- Quantity: `disabled`, labeled `Số lượng (không thể sửa)`; banner
  `⚠️ Lưu ý: Số lượng tồn kho KHÔNG được phép thay đổi tại đây.` Save keeps `quantity: editingProduct.quantity`.
- Mandatory (7): `code`, `name`, `unit`, `weight` (> 0), `weightUnit`, `location`,
  `importDate`. Optional: `productImage`, `locationImage`.
  - Validate FIRST on `handleSaveEdit`; any invalid -> inline red per field
    (`border-red-500 bg-red-50` + `⚠️ ... <p>`), block save before any DB call.
  - Messages identical to `docs/specs/inventory.md` (feature moved here verbatim).
  - Each input `onChange` clears its own error; `editFormErrors` reset on modal open.
- Duplicate checks (run only after mandatory passes):
  - Code: unique within `selectedWarehouse` only (same as Name). Same code in a different
    warehouse is allowed. Keep original value (`normalizeProductCode` equal) -> allowed;
    changed -> `findProductByCodeInWarehouse(code, selectedWarehouse)`, duplicate only when
    `found && found.id !== editingProduct.id`. Warning
    `Mã hàng này đã tồn tại trong kho này. Vui lòng kiểm tra lại`.
  - Name: unique within `selectedWarehouse` only. Keep original (`trim().toLowerCase()`
    equal) -> allowed; changed -> `findProductByNameInWarehouse`, duplicate only when
    `found && found.id !== editingProduct.id`.
  - 400ms debounce live-check + `editLatestCodeRef` / `editLatestNameRef` race guards;
    states reset on open. Save button disabled while
    `isEditSaving || editCheckingCode || editCheckingName || editDuplicateCode || editDuplicateName`.
- Save: upload new images if files chosen (`uploadImage`), diff old vs new fields into a
  `changes[]` string, `updateProduct`, then `addHistoryEntry` with `action: 'Tồn kho'`,
  `details: changes.join(', ')` (or `Không có thay đổi`), then reload products.

### Delete
- Confirm message (both pages, name injected):
  `Bạn có chắc chắn muốn xóa "{product.name}" khỏi tồn kho?`
- On confirm: `deleteProduct(id)` (soft, `is_deleted: true` — NEVER hard delete),
  then `addHistoryEntry` with `action: 'Xóa sản phẩm'`, `quantity: product.quantity`,
  `details: Xóa {quantity} {unit}` (warehouse delete becomes auditable; it is silent today),
  then `loadProducts(selectedWarehouse)`.

### Removals (one edit form, not two)
- Delete never-rendered `handleEdit` / `handleDelete` (pre-edit versions) from warehouse.
- `Nhập Liệu` modal becomes create-only: unconditional title `Nhập Liệu`, code input
  loses `disabled={!!editingProduct}`, `handleSave` drops the `updateProduct` branch and
  the `if (!editingProduct)` skip around the code check (always check on create),
  `editingProduct` state (import-modal's) removed. Import/create duplicate checks,
  export, addmore, mandatory-8 validation, and history logging unchanged.
- Files: `app/warehouse/page.tsx` (+ this spec). No changes to `lib/db.ts`,
  `lib/constants.ts`, `supabase/schema.sql`, sidebar, or history page.

## Feature: "Mã hàng" unique per warehouse (not globally)
- Rule: within one warehouse, two live (not soft-deleted) products may not share the same
  `code` (case-insensitive, trimmed). The same code IS allowed in a different warehouse,
  matching the existing "Tên hàng" rule. Applies to both modals in `app/warehouse/page.tsx`.
- Data layer (`lib/db.ts`):
  - Add `findProductByCodeInWarehouse(code, warehouseId): Promise<{ id } | null>` —
    `ilike('code', normalizeProductCode(code))` exact match + `.eq('warehouse_id', ...)`
    + `.eq('is_deleted', false)`, mirroring `findProductByNameInWarehouse`.
  - Remove `findProductByCode` (global); both call sites now use the warehouse-scoped helper.
- Create (`Nhập Liệu`) modal:
  - Duplicate-code state becomes a boolean `duplicateCode` (mirrors `duplicateName`);
    `warehouseNameById` is deleted (no remaining use).
  - 400ms debounced live-check against `selectedWarehouse` with the same race guard pattern.
  - Inline warning + `handleSave` alert:
    `Mã hàng này đã tồn tại trong kho này. Vui lòng kiểm tra lại`.
  - Save button keeps being disabled while `duplicateCode` is true.
- Edit (`Sửa Sản Phẩm Tồn Kho`) modal: scoped to `selectedWarehouse`; duplicate only when
  `found && found.id !== editingProduct.id`. Keep the unchanged-value early-out, debounce,
  and race guard. Same message as create.
- History page (`app/history/page.tsx`): the ĐVT lookup built from `getAllProducts()` is keyed
  `${warehouse}|${code}` (warehouse display name from the history row) instead of `code`
  alone, so repeated codes across warehouses resolve to their own unit when printing.
- Enforcement is app-only (approved): no schema/DB change. Known ceiling: two concurrent
  saves can still insert a duplicate. Add a partial unique index
  `UNIQUE (warehouse_id, upper(trim(code))) WHERE is_deleted = false` if that risk matters.
- Files: `app/warehouse/page.tsx`, `lib/db.ts`, `app/history/page.tsx` (+ this spec,
  `docs/specs/history.md`). No changes to `lib/constants.ts`, `supabase/schema.sql`,
  inventory page, or sidebar.
- Manual checklist:
  1. Create with a code that exists in the current warehouse -> red warning + blocked.
  2. Create with the same code in a different warehouse -> allowed.
  3. Edit keeping the product's own code -> allowed.
  4. Edit to another product's code in the same warehouse -> red warning + blocked.
  5. Edit to a code used only in a different warehouse -> allowed.
  6. History print shows the correct ĐVT for rows sharing a code across warehouses.

## Feature: "Có Hình Ảnh" Column (always visible)
- New read-only column `Có Hình Ảnh` in the product table of `app/warehouse/page.tsx`,
  placed **immediately before `Thao tác`** (i.e. after `Vị Trí`).
- Cell: `<Checkbox checked={!!item.productImage} disabled />`
  (`components/ui/checkbox.tsx`). Ticked when `productImage` is a non-empty string;
  unticked otherwise. Display only — no click handler, no DB write.
- NOT permission-gated: visible for every user who sees the table (unlike `Thao tác` /
  `Xóa`, which stay behind `canImport`). The checkbox is `disabled`.
- Column count 8 -> 9 (max, with `Thao tác` + `Xóa`). The hardcoded `colSpan={8}` on the
  loading / empty rows (lines ~815, ~818) becomes dynamic:
  `colSpan={canImport ? 9 : 7}` — required now that a non-gated column was added.
- Files: `app/warehouse/page.tsx` (+ this spec). No changes to `lib/db.ts`,
  `lib/constants.ts`, schema, inventory page, or history page.

## Feature: "Chưa rõ" Weight Checkbox (both forms)
- Applies to BOTH forms in `app/warehouse/page.tsx`: the `Nhập Liệu` modal
  (`formData`) and the `Sửa Sản Phẩm Tồn Kho` modal (`editFormData`).
- UI: next to the `Khối lượng *` label, add a `<Checkbox>` + label `Chưa rõ`
  (same row as the label, right-aligned).
- State: one boolean per form — `weightUnknown` (import) and `editWeightUnknown`
  (edit). Both reset to `false` on modal open (`handleImport`, `handleEdit`).
- Tick behavior: `weight = 0`, `weightUnit = 'Chưa rõ'`, both the weight `<Input>` and
  the weightUnit `<Input>` get `disabled` (plus a muted class
  `bg-gray-100 cursor-not-allowed`, matching the disabled `Số lượng` field in the
  edit modal), and both `formErrors.weight` / `formErrors.weightUnit`
  (`editFormErrors.*`) are cleared.
- Untick behavior: inputs re-enabled; `weight = ''` (import form) / `''` cast for
  the edit form, `weightUnit = 'kg'`; the `> 0` rule applies again.
- Validation: `validateForm()` skips the `weight` and `weightUnit` checks when
  `weightUnknown` is true; `validateEditForm()` does the same for
  `editWeightUnknown`. All other mandatory fields unchanged.
- Save: unchanged code paths — `weight: 0` + `weightUnit: 'Chưa rõ'` are persisted via
  the existing `createProduct` / `updateProduct` mappers. No `lib/db.ts`,
  `lib/constants.ts`, `supabase/schema.sql`, history-log-message, or validation change
  (`lib/db.ts`'s `product.weightUnit || 'kg'` fallback is unaffected — `'Chưa rõ'` is truthy).
- Edit modal open: if the loaded product has `weight <= 0`, the checkbox is
  auto-ticked and `editFormData` is normalized to `weight: 0`, `weightUnit: 'Chưa rõ'`
  (so a legacy `0 kg` row reads back as "chưa rõ" and is re-saved as `0 / Chưa rõ`).
- Known ceiling (accepted): `weight 0` is the flag — a product whose unit is a real
  unit but whose weight is genuinely 0 still reads back as "chưa rõ" on open.
  Add a `weight_unknown` boolean column only if the two must be distinguished later.

## Feature: Weight + Unit Display Format (` - ` separator)
- All weight/unit renderings use `{weight} - {weightUnit}` (hyphen with spaces);
  `'kg'` remains the fallback only where no unit is stored.
- `app/warehouse/page.tsx` product table row: `{item.weight} {item.weightUnit || 'kg'}`
  -> `{item.weight} - {item.weightUnit || 'kg'}`.
- `app/warehouse/page.tsx` Xuất kho summary (`foundProduct` lines): same change.
- `app/warehouse/page.tsx` edit-history diff string (line ~570) becomes
  `Khối lượng: {old.weight} - {old.weightUnit || 'kg'} → {editFormData.weight} - {editFormData.weightUnit}`
  (needed now that a unit can be the multi-word `Chưa rõ`).
- Inventory detail modal lives in `docs/specs/inventory.md`.
- Files: `app/warehouse/page.tsx` (+ this spec). No `lib/db.ts` change.
- Files: only `app/warehouse/page.tsx` (+ this spec).

## Feature: "Danh mục" (category_name) — optional via "Có danh mục" checkbox (both forms)
- DB column already exists: `products.category_name VARCHAR(200) NOT NULL`
  (`supabase/schema.sql`). No schema change: "no category" is stored as `''`, which
  satisfies `NOT NULL`. Downstream already tolerates it — inventory groups
  empty/whitespace under `Chưa phân loại` (`docs/specs/inventory.md`).
- `lib/constants.ts`: `Product.categoryName: string` (non-optional). `lib/db.ts`:
  `mapProductFromDB` maps `categoryName: row.category_name || ''`; `createProduct` inserts
  `category_name: product.categoryName`; `updateProduct` maps `category_name` when
  `updates.categoryName !== undefined`. Unchanged by this feature.
- `app/warehouse/page.tsx`, BOTH forms (`Nhập Liệu` = `formData`,
  `Sửa Sản Phẩm Tồn Kho` = `editFormData`), mirroring the `Chưa rõ` weight checkbox:
  - Plain free-text `<Input>` (no dropdown, no category table), placed immediately AFTER
    `Tên hàng` in both modals.
  - State: `hasCategory` (import) resets to `false` in `handleImport`; `editHasCategory`
    (edit) is set in `handleEdit` to `!!product.categoryName.trim()`, so an existing
    category always opens ticked and is never silently wiped.
  - UI: `<Checkbox>` + label `Có danh mục` on the right of the `Danh mục` label row
    (`flex items-center justify-between`, `cursor-pointer`), same layout as `Chưa rõ`.
    The required asterisk renders only while ticked (`Danh mục *`), never when optional.
  - Untick: `categoryName = ''`, the `<Input>` gets `disabled` plus
    `bg-gray-100 cursor-not-allowed`, and `formErrors.categoryName` /
    `editFormErrors.categoryName` is cleared.
  - Tick: input re-enabled and empty, ready to type.
  - Validation: `validateForm()` / `validateEditForm()` check `categoryName` only when the
    box is ticked; empty / whitespace-only then yields the same inline red
    `Vui lòng nhập danh mục` (`border-red-500 bg-red-50` + `⚠️ ... <p>`), blocking save
    before any DB call. Mandatory field count: import 8 (9 when ticked), edit 7
    (8 when ticked).
  - Errors clear live on `onChange` (`clearFieldError` / `clearEditFieldError`).
  - Edit history diff: `Danh mục: {old} → {new}` when changed, rendering `(trống)` for an
    empty side (unticked box).
- Existing rows: a product whose `category_name` is empty opens the edit modal UNticked
  with the field disabled; ticking it makes it mandatory again.
- Save: unchanged code paths — `categoryName: ''` flows through the existing mappers.
- Out of scope (approved): no `Danh Mục` column in the warehouse product table, no dropdown
  or category table, no `NULL`-able column migration, no change to inventory detail modal,
  Xuất kho / Nhập kho modals, history page, or Excel export.
- Files: `app/warehouse/page.tsx` (+ this spec, + plan).

## Feature: Decimal Quantity (2 decimal places)
- `Số lượng` is no longer integer-only. Users can type decimals such as `1.3`, `1.5`,
  or `1.25` in every quantity input. Precision is **2 decimal places**, stored and
  validated as such.
- Database (`supabase/schema.sql`):
  - `products.quantity` and `history_log.quantity` become `NUMERIC(12,2)`
    (`DEFAULT 0`). Both must change: an export of `1.5` would fail against the old
    integer `history_log.quantity`.
  - Fresh installs: the two `CREATE TABLE` definitions use `NUMERIC(12,2)`.
  - Existing DB: one-time `ALTER TABLE ... ALTER COLUMN quantity TYPE NUMERIC(12,2)
    USING quantity::numeric` statements in the file's "MIGRATION 1 LẦN" section,
    applied manually via the Supabase SQL Editor.
- `lib/db.ts`: `mapProductFromDB` and `mapHistoryFromDB` map
  `quantity: parseFloat(row.quantity) || 0` (same treatment as `weight`), so a
  Postgres `numeric` returned as a string still becomes a JS number.
- `app/warehouse/page.tsx`, three inputs — `Nhập Liệu` form `Số lượng`, `Xuất kho`
  `Số lượng xuất`, and `Nhập Kho Số Lượng` `Số lượng nhập kho`:
  - State holds the **raw string**, not a parsed number, so the decimal point is not
    erased while typing (a controlled number input rewrites `1.` back to `1`).
  - Local helper `sanitizeQuantity(raw)` converts `,` to `.` (Vietnamese decimal
    habit), strips non-digits, collapses extra dots, and caps to 2 decimal places.
    `inputMode` becomes `decimal`; `value` renders the raw string.
  - Validation converts with `Number()` and requires `Number(x) > 0`, so a lone `.`
    (`NaN`) cannot slip through. Messages unchanged: import
    `Vui lòng nhập số lượng lớn hơn 0`, export the same plus
    `Số lượng tồn kho không đủ! Hiện có: ...`, addmore
    `Số lượng nhập kho phải lớn hơn 0!`.
  - Stock arithmetic uses the converted number and rounds to 2 decimals:
    `Number((foundProduct.quantity - qty).toFixed(2))` and
    `Number((addMoreProduct.quantity + qty).toFixed(2))`, preventing floating-point
    artifacts such as `0.30000000000000004`.
  - If `updateProduct` / `createProduct` returns `false`/`null`, show
    `Lỗi cập nhật kho, vui lòng thử lại` / `Lỗi lưu sản phẩm, vui lòng thử lại`,
    and skip the history row + success alert.
  - Display keeps the existing `toLocaleString()` calls (Vietnamese locale renders
    `1,25`); the export summary `Tồn:` also uses `toLocaleString()` for consistency.
- Edit modal `Số lượng (không thể sửa)` remains disabled and keeps
  `quantity: editingProduct.quantity` — unchanged.
- Out of scope: no changes to `app/inventory/page.tsx`, `app/history/page.tsx`,
  the print page, `lib/constants.ts` (`quantity: number` already correct), seed
  data, or validation messages. No new dependency; one local helper
  (`sanitizeQuantity`).
- Known limit: extra decimal places beyond 2 are dropped as typed (`1.234` becomes
  `1.23`), not rounded up.
- Manual checklist: create `1.25`; export `0.5`; add `0.75`; stock becomes
  `1.5`; warehouse table, inventory total, and history/print all show the decimal;
  `npm run build` passes.

## Feature: Image Storage Cleanup (replace / remove / delete product)
- Storage bucket `images`; reuses `deleteImage(url)` already in `lib/db.ts`. It ignores
  empty / non-storage URLs and is best-effort: a storage error never blocks or reports a
  failed DB save.
- `Sửa Sản Phẩm Tồn Kho` (`handleSaveEdit`):
  - If a chosen file's `uploadImage` returns `null`, abort with
    `❌ Upload ảnh sản phẩm thất bại! Vui lòng thử lại.` /
    `❌ Upload ảnh vị trí thất bại! Vui lòng thử lại.` (prevents persisting the `data:`
    preview URL into the DB).
  - After `updateProduct` returns `true`, delete each old URL when it is non-empty and
    differs from the saved URL (`editingProduct.productImage` / `locationImage` vs the new
    value). Covers BOTH replacing the image and clicking X to remove it. Unchanged URL or
    failed save -> no storage delete.
- X (remove preview) buttons in both modals also clear the pending `File` state
  (`setProductImageFile(null)` / `setEditProductImageFile(null)` and the location
  equivalents), so Save no longer re-uploads an image the user just removed.
- `Nhập Liệu` is create-only and uploads only on save, so it has no stored old image to
  delete; the X fix is its only change.
- Product delete (`handleDeleteProduct`): only after `deleteProduct` returns `true`,
  delete both of the product's image URLs, then write the history row and reload. On
  failure show `❌ Xóa sản phẩm thất bại! Vui lòng thử lại.` and skip history/reload.
- Accepted limits: soft-deleted rows keep their stale URL strings (nothing displays them
  and there is no restore flow); a newly uploaded file is orphaned if `updateProduct`
  fails or if the second of the two uploads fails; no schema, `lib/db.ts`, or
  `lib/constants.ts` change.
- Files: `app/warehouse/page.tsx` (+ this spec).

## Feature: Group product table by Danh mục (accordion)
- Changes ONLY the product table in `app/warehouse/page.tsx`. Tabs, search input,
  header buttons, all four modals, permission gates, and history logging unchanged.
- Grouping source: `filteredItems` (existing name/code search filter). Group by
  `categoryName.trim()`; empty/whitespace category -> ordinary product rows rendered
  after the groups, never expandable.
- Category order: `localeCompare('vi')` ascending. `Tổng Số Lượng` = `sum(quantity)`
  of the grouped (already filtered) products, right-aligned in the `Số lượng` column
  with `toLocaleString()`. Accepted ceiling (same as inventory): mixed units are summed
  as plain numbers, no unit on the parent row.
- Parent row: chevron (`ChevronRight` closed / `ChevronDown` open) + category name in a
  `<button>` spanning `Mã Hàng` + `Tên Hàng` + `ĐVT` (`colSpan={3}`), total in
  `Số lượng`, then one empty `td` with `colSpan={canImport ? 5 : 3}`. Open row:
  `bg-blue-100` + `border-l-4 border-l-blue-500`; closed row keeps the current row
  look (`bg-white hover:bg-gray-50`).
- Accordion: single-open `openCategory: string | null`; clicking the open category
  closes it, clicking another closes the previous. Reset to `null` on warehouse tab
  switch (also on the permission fallback switch). While `searchTerm.trim() !== ''`,
  every group renders expanded and the category button is `disabled`, so searching
  cannot silently change `openCategory`.
- Child rows reuse today's row markup, extracted to a local `ProductRow` component:
  `Mã Hàng, Tên Hàng, ĐVT, Số Lượng, Khối Lượng, Vị Trí, Có Hình Ảnh, Thao tác, Xóa`.
  Grouped children get `bg-blue-50` + blue left border (no `STT` column added);
  standalone (uncategorized) rows keep the current plain style. `Thao tác` / `Xóa`
  keep the existing `canImport` gate and behavior.
- Loading / empty rows keep the dynamic `colSpan={canImport ? 9 : 7}`; empty text
  unchanged.
- Files: `app/warehouse/page.tsx` (+ this spec, + plan). No `lib/db.ts`,
  `lib/constants.ts`, `supabase/schema.sql`, inventory page, or history page change.

## Feature: Out-of-stock rows highlighted red
- Display-only, same rule as `docs/specs/inventory.md`. Product row with
  `quantity === 0`: `bg-red-50 border-red-100 hover:bg-red-100` + `Số lượng` renders
  `font-bold text-red-600` (red wins over the blue `nested` tint; blue left border kept).
- Category parent row with `group.total === 0`: red tint, `border-l-red-500` (wins over
  the open blue highlight), bold red total.
- Exact zero only; `Thao tác` / `Xóa` buttons keep their current look and gates.
- Accepted ceiling: while searching, `group.total` sums only the matching products, so a
  category can render red/0 even though non-matching products inside still have stock.
- Files: `app/warehouse/page.tsx` (+ this spec, + plan).

## Feature: Admin-only "Số lượng" edit in "Sửa Sản Phẩm Tồn Kho"
- `isAdmin = !!user?.isAdmin` read from the `localStorage` session (the same flag as
  `canImport` / `canExport`). `user` is already loaded on mount, so no new storage read.
- Non-admin: unchanged — input `disabled` + `bg-gray-100 cursor-not-allowed`, label
  `Số lượng (không thể sửa)`, amber banner shown, save keeps `editingProduct.quantity`
  and no quantity diff is logged.
- Admin: input enabled, label `Số lượng *`, amber banner hidden. Reuses the existing
  `sanitizeQuantity` helper (raw string state like the other quantity inputs,
  `inputMode="decimal"`, accepts `,`, max 2 decimals); `editFormData.quantity` holds that
  raw string (`''` initially, `String(product.quantity)` in `handleEdit`).
- Validation (`validateEditForm`, admin only): `''` / non-numeric / negative ->
  inline red `Vui lòng nhập số lượng hợp lệ (0 hoặc lớn hơn)` in the existing red-alert
  pattern, blocking save before any DB call; clears on change. `0` and decimals are
  valid, so an admin can set a product out of stock.
- Save: `updateProduct({ ..., quantity: isAdmin ? Number(editFormData.quantity) :
  editingProduct.quantity })`. The history row (`action: 'Tồn kho'`) stores the saved
  quantity and `details` gains `Số lượng: {old} → {new}` when it changed. No confirm
  dialog.
- Accepted ceiling: `isAdmin` is client-side session data — a user who edits
  `localStorage` can flip it, same as the app's existing client-side auth. An absolute
  override can also overwrite a concurrent export by another user; that is the point of
  an admin override.
- Files: `app/warehouse/page.tsx` (+ this spec, + plan). No `lib/db.ts`,
  `lib/constants.ts`, schema, or inventory-page change.

## Validation Rules
- Empty = `''`, `null`, `undefined`, or whitespace-only for strings.
- `quantity` / `weight`: empty string counts as missing; `0` is treated as missing
  because quantity/weight must be > 0 to save (consistent with export/addmore `<= 0` guards).
  `quantity` accepts decimals with up to 2 places (see Decimal Quantity feature).
- `importDate`: required, `type="date"` input.

## Manual Test Checklist
1. Open Nhap Lieu empty -> Save -> 7 red messages appear (weightUnit prefilled `kg`), save blocked.
2. Clear Đơn vị khối lượng too -> Save -> 8 red messages including `Vui lòng nhập đơn vị khối lượng`, save blocked.
2. Fill fields one by one -> each red clears live.
3. Valid form -> saves and creates history entry.
4. Edit mode: clear one mandatory field -> Save blocked with red.
5. Duplicate code/name warnings still work after mandatory passes.
6. Export: open Xuat Kho, find product, leave So luong empty/0 -> Confirm -> red
   `Vui lòng nhập số lượng xuất lớn hơn 0!`, save blocked; type valid qty -> red clears.
7. Export: enter qty > stock -> Confirm -> red `Số lượng tồn kho không đủ!...`, save blocked.
8. Export: leave Ly do empty -> Confirm -> red
   `Vui lòng nhập lý do xuất kho!` appears, save blocked.
9. Export: valid qty + reason -> quantity decreases and
   history `details` contains `— Lý do: ...` (visible in Lich Su + Excel).
10. `npm run build` passes.

## Manual Test Checklist (Edit & Delete columns)
11. User with `nhap-lieu` (or admin): both `Thao tác` and `Xóa` columns visible on the
    warehouse product table; user without it: both columns hidden (header + cells), while
    `Xem`-style read access and header buttons behave as before.
12. Click `Sửa` -> "Sửa Sản Phẩm Tồn Kho" opens with quantity DISABLED + amber banner;
    the Nhập Liệu modal still opens create-only from the header button (title `Nhập Liệu`,
    code field editable, save creates a new product).
13. Edit: clear one of the 7 mandatory fields -> red inline error, save blocked; retype ->
    red clears live.
14. Edit: change Mã to a code existing in ANOTHER warehouse -> red warning names that
    warehouse, save blocked; keep original Mã -> allowed.
15. Edit: change Tên to a name existing in the SAME warehouse -> red warning, blocked;
    name existing only in another warehouse -> allowed.
16. Edit valid -> product updated, history row with `action = Tồn kho` and change details
    appears in Lịch Sử; quantity unchanged.
17. Click `Xóa` -> confirm shows the product NAME; cancel leaves it, confirm soft-deletes,
    row disappears, history row `action = Xóa sản phẩm` appears.
18. Repeat 11-17 on the Tồn Kho page for its `Xóa` column (name-injected message) and
    confirm `Thao tác`/edit modal are GONE from Tồn Kho.
19. `npm run build` passes.

## Manual Test Checklist ("Có Hình Ảnh" column)
20. Warehouse table shows `Có Hình Ảnh` between `Vị Trí` and `Thao tác`; a product with
    `productImage` shows a ticked (disabled) checkbox, one without shows unticked.
21. `nhap-lieu`/admin user: column visible with `Thao tác` + `Xóa`; user without
    `nhap-lieu`: column still visible, `Thao tác`/`Xóa` hidden, and the empty-state row
    spans the full width (`canImport ? 9 : 7`).
22. `npm run build` passes.

## Manual Test Checklist ("Chưa rõ" weight checkbox)
23. Nhập Liệu: tick `Chưa rõ` next to `Khối lượng *` -> weight shows `0`, unit shows
    `kg`, both inputs greyed out and unfocusable; error messages (if any) disappear.
24. Nhập Liệu: with `Chưa rõ` ticked, fill the other mandatory fields -> Save succeeds
    (no `Vui lòng nhập khối lượng lớn hơn 0`); table row shows `0 kg`.
25. Nhập Liệu: untick -> inputs become editable again, weight `0` cleared to empty;
    Save with empty weight -> red `Vui lòng nhập khối lượng lớn hơn 0`, save blocked.
26. Sửa Sản Phẩm Tồn Kho: open a product with a real weight (e.g. `5 kg`) -> checkbox
    UNticked, fields enabled. Open a product saved earlier as `0 kg` -> checkbox
    already ticked, both fields disabled showing `0` / `kg`.
27. Sửa: tick the box on a product with weight `5` -> Save -> product becomes `0 kg`,
    history row details contains `Khối lượng: 5kg → 0kg`.
28. Closing and reopening either modal resets the checkbox to unticked (Nhập Liệu) /
    derived from the product (Sửa).
29. Tick `Chưa rõ` -> the unit input shows `Chưa rõ` (not `kg`); Save -> the product
    row and Xuất kho summary show `0 - Chưa rõ`. Untick -> unit input back to `kg`.
30. Warehouse table / Xuất kho summary show `5 - kg` for a normal product (dash, spaces).
31. Edit a product with weight `5` -> tick `Chưa rõ` -> Save -> history detail reads
    `Khối lượng: 5 - kg → 0 - Chưa rõ`; the edit modal reopens already ticked.
32. `npm run build` passes.

## Manual Test Checklist ("Danh mục" field)
33. Nhập Liệu: `Có danh mục` is UNticked on open; the `Danh mục` input is greyed out and
    unfocusable and the label has NO `*`. Fill everything else -> Save succeeds and the
    row persists with an empty category (inventory shows it under `Chưa phân loại`).
34. Nhập Liệu: tick `Có danh mục` -> input enabled, label becomes `Danh mục *`; Save with
    it empty -> red `Vui lòng nhập danh mục`, no DB call, no history row. Type -> red
    clears live.
35. Nhập Liệu: tick + type a category -> Save succeeds; reopen Sửa for that product ->
    box ticked with the same value.
36. Nhập Liệu: tick, type, then untick -> input clears to empty and is disabled; Save ->
    product stored with an empty category.
37. Sửa Sản Phẩm Tồn Kho: a product WITH a category opens ticked; keep it -> `Cập Nhật`
    allowed. Clear the field -> blocked with red; change the value -> history row contains
    `Danh mục: {old} → {new}`.
38. Sửa: untick `Có danh mục` on a product that had one -> `Cập Nhật` succeeds, field
    disabled, history reads `Danh mục: {old} → (trống)`.
39. Sửa: open a product with empty `category_name` -> box UNticked, field disabled; tick
    it -> must fill before `Cập Nhật` passes.
40. Closing and reopening either modal resets the box (Nhập Liệu unticked, Sửa derived
    from the product).
41. `npm run build` passes.

## Manual Test Checklist (Image Storage Cleanup)
42. Sửa sản phẩm: upload ảnh SP mới -> save -> ảnh cũ biến mất khỏi bucket `images`,
    DB trỏ ảnh mới; ảnh vị trí không đổi vẫn còn.
43. Sửa sản phẩm: click X trên ảnh SP rồi `Cập Nhật` -> DB lưu ảnh rỗng, file cũ bị xóa;
    mở lại modal thấy ô ảnh trống.
44. Sửa sản phẩm: chọn ảnh mới rồi click X rồi `Cập Nhật` -> ảnh cũ bị xóa, KHÔNG upload
    ảnh vừa chọn (không tạo file mới trong bucket).
45. Sửa sản phẩm: giữ nguyên ảnh, chỉ đổi tên -> save -> file ảnh cũ vẫn còn trong bucket.
46. Nhập Liệu: chọn ảnh rồi click X -> ô ảnh trống; save -> sản phẩm không có ảnh và
    không có file nào được upload.
47. Xóa sản phẩm có 2 ảnh -> confirm -> cả hai file bị xóa khỏi bucket, history row vẫn
    được ghi; sản phẩm không có ảnh -> xóa bình thường, không lỗi.
48. `npm run build` passes.

## Manual Test Checklist (grouped product table)
49. Warehouse with products in several categories: parent rows are unique category
    names sorted A→Z; each `Tổng Số Lượng` equals the sum of its products' quantities
    and is aligned under the `Số lượng` column.
50. Click a category -> child rows appear with all 9 columns (`canImport` user) and
    `Sửa` / `Xóa` still work inside a child row; click again -> closes.
51. Click category A then B -> A closes, B opens (accordion).
52. Type a product name/code -> only matching categories remain and are expanded;
    clear search -> back to accordion with the previously open category.
53. Product with an empty category (`Nhập Liệu` with `Có danh mục` unticked) -> appears
    as a normal row after the groups, no chevron.
54. User without `nhap-lieu`: parent rows and child rows render without `Thao tác` /
    `Xóa`, and the loading / empty row still spans the full width.
55. `npm run build` passes.

## Manual Test Checklist (out-of-stock highlight)
56. Product with `quantity = 0` -> row is red-tinted with a bold red quantity, including
    its `Sửa` / `Xóa` cells; a `0.5` product stays normal.
57. Zero product inside a category -> red row keeps the blue left border; the category
    row is red when its total is 0, even while collapsed (red beats the open blue).
58. Search, expand/collapse, edit / delete, and the modals behave as before.
59. `npm run build` passes.

## Manual Test Checklist (admin-only quantity edit)
60. Admin opens `Sửa` -> `Số lượng` is enabled, label `Số lượng *`, no amber banner.
    Type `0.5` -> `Cập Nhật` succeeds, table shows `0.5`, history detail reads
    `Số lượng: {old} → 0.5`.
61. Admin clears the field -> `Cập Nhật` blocked with red
    `Vui lòng nhập số lượng hợp lệ (0 hoặc lớn hơn)`; retype -> red clears.
62. Admin sets `0` -> saves; the row turns red (out-of-stock highlight).
63. Non-admin with `nhap-lieu` opens `Sửa` -> field disabled/grey, label
    `Số lượng (không thể sửa)`, amber banner visible; save leaves quantity unchanged and
    history has no `Số lượng:` diff.
64. `npm run build` passes.
