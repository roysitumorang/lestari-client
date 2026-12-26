/**
 * DATABASE group: products, stock, categories, discounts, taxes, fees, cash drawers, stock opname.
 */
(function (root) {
  const L = root.Lestari;
  const T = (s, v) => (root.I18n ? root.I18n.t(s, v) : s);
  const lk = L.lookups;
  const O = L.options;

  L.register({
    kind: 'crud', id: 'products', title: 'Products & Services', singular: 'Product', icon: 'fa-solid fa-boxes-stacked',
    description: 'Items you sell, with prices, stock, units, variants and wholesale tiers.',
    endpoint: '/products',
    ops: ['list', 'create', 'read', 'update', 'delete', 'bulk_delete', 'import', 'export'],
    importModes: [{ value: 'create', label: 'Add new products' }, { value: 'update', label: 'Update existing products (matched by SKU)' }],
    searchPlaceholder: 'Search name, SKU or barcode',
    formSize: 'xl',
    children: { key: 'variants', on: 'name', label: '{n} variants' },
    filters: [
      { key: 'category_id', label: 'Category', type: 'select', lookup: lk.categories },
      { key: 'item_type', label: 'Type', type: 'select', options: O.itemType },
      { key: 'stock_status', label: 'Stock', type: 'select', options: [{ value: 'in_stock', label: 'In stock' }, { value: 'low', label: 'Low stock' }, { value: 'out', label: 'Out of stock' }] },
    ],
    columns: [
      { key: 'image_url', label: '', type: 'image', sortable: false },
      { key: 'name', label: 'Name' },
      { key: 'sku', label: 'SKU' },
      { key: 'category.name', label: 'Category' },
      { key: 'selling_price', label: 'Selling price', format: 'money' },
      { key: 'purchase_price', label: 'Cost', format: 'money' },
      { key: 'stock', label: 'Stock', format: 'number' },
      { key: 'updated_at', label: 'Updated', format: 'datetime' },
    ],
    fields: [
      { type: 'heading', label: 'Basic information' },
      { key: 'image_url', label: 'Photo', type: 'image', col: 12 },
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'item_type', label: 'Type', type: 'select', options: O.itemType, default: 'product', required: true },
      { key: 'sku', label: 'SKU / code', type: 'text', help: 'Leave blank to generate one automatically.' },
      { key: 'barcode', label: 'Barcode', type: 'text', help: 'Scan the barcode on the goods. Leave blank to generate a retail barcode (EAN-13) for use in your shop.' },
      { key: 'category_id', label: 'Category', type: 'select', lookup: lk.categories },
      { key: 'unit', label: 'Unit', type: 'text', placeholder: 'pcs, box, kg…' },
      { type: 'heading', label: 'Pricing' },
      { key: 'selling_price', label: 'Selling price', type: 'money', required: true, requiredUnless: 'variants', min: 0, help: 'With variants, each variant has its own price.' },
      { key: 'purchase_price', label: 'Purchase price (cost)', type: 'money', min: 0 },
      { key: 'price_type', label: 'Price type', type: 'select', options: O.priceType, default: 'single' },
      { key: 'tax_id', label: 'Tax', type: 'select', lookup: { endpoint: '/taxes', value: 'id', label: 'name' } },
      { key: 'discount_type', label: 'Discount type', type: 'select', options: O.discountType },
      { key: 'discount_value', label: 'Discount value', type: 'number', min: 0 },
      { key: 'wholesale_prices', label: 'Wholesale tiers', type: 'items', showIf: { key: 'price_type', in: ['wholesale'] },
        fields: [{ key: 'min_quantity', label: 'Min. qty', type: 'number' }, { key: 'price', label: 'Price', type: 'money' }] },
      { type: 'heading', label: 'Stock' },
      { key: 'track_stock', label: 'Track stock', type: 'switch', default: true, list: false },
      { key: 'stock', label: 'Current stock', type: 'number', help: 'Only used when creating; adjust later from Stock Management. With variants, each variant has its own stock.' },
      { key: 'minimum_stock', label: 'Low-stock alert at', type: 'number', min: 0 },
      { key: 'shelf_location', label: 'Shelf location', type: 'text' },
      { key: 'weight_grams', label: 'Weight (grams)', type: 'number', min: 0 },
      { key: 'track_imei', label: 'Track IMEI / serial numbers', type: 'switch', list: false },
      { key: 'units', label: 'Multiple units', type: 'items', help: 'E.g. sell by box of 12 and by piece.',
        fields: [{ key: 'name', label: 'Unit', type: 'text' }, { key: 'conversion', label: 'Qty of base unit', type: 'number' }, { key: 'selling_price', label: 'Price', type: 'money' }, { key: 'barcode', label: 'Barcode', type: 'text' }] },
      { key: 'variants', label: 'Variants', type: 'items', col: 12, keepId: true, help: 'E.g. sizes or colours. Each has its own price, cost, barcode and stock. A variant that was already sold can be switched off, not removed.',
        fields: [{ key: 'name', label: 'Variant', type: 'text' }, { key: 'sku', label: 'SKU', type: 'text' }, { key: 'barcode', label: 'Barcode', type: 'text' }, { key: 'selling_price', label: 'Price', type: 'money' }, { key: 'purchase_price', label: 'Cost', type: 'money' }, { key: 'stock', label: 'Stock', type: 'number', createOnly: true }, { key: 'minimum_stock', label: 'Alert at', type: 'number' }, { key: 'is_available', label: 'For sale', type: 'switch', default: true }] },
      { key: 'ingredients', label: 'Recipe / raw materials', type: 'items', help: 'Stock of these products is reduced when this item is sold.',
        fields: [{ key: 'product_id', label: 'Raw material', type: 'select', lookup: lk.products }, { key: 'quantity', label: 'Qty', type: 'number' }, { key: 'unit', label: 'Unit', type: 'select', options: O.unitBase }] },
      { type: 'heading', label: 'Other' },
      { key: 'description', label: 'Notes', type: 'textarea', col: 12 },
    ],
    toolbar: [
      { id: 'barcodes', label: 'Export barcodes', icon: 'fa-solid fa-barcode', method: 'GET', path: '/products/barcodes', download: 'barcodes.pdf',
        summary: 'Printable barcode / QR sheet (PDF).',
        form: [
          { key: 'product_ids', label: 'Products (empty = all)', type: 'multiselect', lookup: lk.products, col: 12 },
          { key: 'symbology', label: 'Barcode type', type: 'select', options: [{ value: 'auto', label: 'Retail (EAN-13) where possible' }, { value: 'code128', label: 'Code 128' }, { value: 'qr', label: 'QR code' }], default: 'auto' },
          { key: 'copies', label: 'Copies per product', type: 'number', default: 1, min: 1 },
          { key: 'paper_size', label: 'Paper', type: 'select', options: ['a4', 'label_33x15', 'label_50x25'], default: 'a4' },
          { key: 'show_price', label: 'Print price', type: 'switch', default: true },
        ] },
      { id: 'labels', label: 'Export label maker', icon: 'fa-solid fa-tags', method: 'GET', path: '/products/labels', download: 'labels.xlsx',
        summary: 'Spreadsheet for label-printer software (name, SKU, price, barcode).',
        form: [{ key: 'product_ids', label: 'Products (empty = all)', type: 'multiselect', lookup: lk.products, col: 12 }] },
    ],
    rowActions: [
      { id: 'duplicate', label: 'Duplicate', icon: 'fa-regular fa-copy', method: 'POST', path: '/products/{id}/duplicate', success: 'Product duplicated', summary: 'Copy a product (new SKU is generated).', response: { data: '<Product>' } },
    ],
    endpoints: [
      { method: 'GET', path: '/products/generate-sku', summary: 'Suggest the next free SKU.', query: { category_id: 'string (uuid)?' }, response: { data: { sku: 'string' } } },
      { method: 'GET', path: '/products/check-sku', summary: 'Check whether a SKU is already used.', query: { sku: 'string', exclude_id: 'string (uuid)?' }, response: { data: { available: 'boolean' } } },
    ],
  });

  L.register({
    kind: 'crud', id: 'stock', title: 'Stock Management', singular: 'Stock', icon: 'fa-solid fa-warehouse',
    description: 'Current stock of every tracked product. Adjust counts and view movement history.',
    endpoint: '/inventory/stocks', idKey: 'product_id', titleKey: 'name',
    ops: ['list', 'import', 'export'],
    searchPlaceholder: 'Search product',
    filters: [{ key: 'category_id', label: 'Category', type: 'select', lookup: lk.categories }, { key: 'stock_status', label: 'Stock', type: 'select', options: [{ value: 'low', label: 'Low stock' }, { value: 'out', label: 'Out of stock' }] }],
    columns: [
      { key: 'image_url', label: '', type: 'image', sortable: false },
      { key: 'name', label: 'Product' }, { key: 'sku', label: 'SKU' }, { key: 'category_name', label: 'Category' },
      { key: 'stock', label: 'Stock', format: 'number' }, { key: 'unit', label: 'Unit' },
      { key: 'minimum_stock', label: 'Min.', format: 'number' }, { key: 'stock_value', label: 'Stock value', format: 'money' },
    ],
    fields: [
      { key: 'product_id', label: 'Product ID', type: 'text', readonly: true }, { key: 'name', label: 'Product', type: 'text' }, { key: 'sku', label: 'SKU', type: 'text' },
      { key: 'stock', label: 'Stock', type: 'number' }, { key: 'unit', label: 'Unit', type: 'text' }, { key: 'minimum_stock', label: 'Minimum', type: 'number' },
      { key: 'stock_value', label: 'Stock value', type: 'money' }, { key: 'updated_at', label: 'Updated', type: 'datetime' },
    ],
    toolbar: [
      { id: 'recalculate', label: 'Recalculate stock', icon: 'fa-solid fa-rotate', method: 'POST', path: '/inventory/stocks/recalculate',
        confirm: 'Rebuild stock levels from the transaction history? This can take a while for large catalogs.', success: 'Stock recalculation started',
        summary: 'Rebuild stock from history ("Fix stock data"). Runs as a background job.', response: { data: { job_id: 'string (uuid)', status: '"queued"' } } },
    ],
    rowActions: [
      { id: 'adjust', label: 'Adjust stock', icon: 'fa-solid fa-sliders', method: 'POST', path: '/inventory/stocks/{product_id}/adjustments', success: 'Stock updated',
        values: (row) => ({ quantity: row.stock }),
        form: [
          { key: 'mode', label: 'Adjustment', type: 'select', required: true, default: 'set', options: [{ value: 'set', label: 'Set to exact amount' }, { value: 'add', label: 'Add' }, { value: 'subtract', label: 'Subtract' }] },
          { key: 'quantity', label: 'Quantity', type: 'number', required: true },
          { key: 'unit_cost', label: 'Unit cost (for added stock)', type: 'money', showIf: { key: 'mode', in: ['add'] } },
          { key: 'reason', label: 'Reason', type: 'select', options: ['correction', 'damaged', 'expired', 'lost', 'received', 'other'] },
          { key: 'note', label: 'Note', type: 'textarea', col: 12 },
        ],
        summary: 'Adjust stock of one product.', response: { data: '<StockLevel>' } },
      { id: 'history', label: 'Movement history', icon: 'fa-solid fa-clock-rotate-left', onClick: async (row) => {
        const d = UI.modal({ title: T('Stock history') + ' · ' + row.name, body: UI.spinner(), size: 'lg', footer: '<button class="btn btn-light" data-bs-dismiss="modal">' + T('Close') + '</button>' });
        try {
          const r = await Api.get('/inventory/stocks/' + row.product_id + '/movements', { per_page: 100 });
          const cols = [{ key: 'created_at', label: 'Date', format: 'datetime' }, { key: 'type', label: 'Type' }, { key: 'reference', label: 'Reference' }, { key: 'quantity_change', label: 'Qty change', format: 'number' }, { key: 'stock_after', label: 'Stock after', format: 'number' }, { key: 'actor_name', label: 'By' }];
          d.body.innerHTML = (r.data || []).length ? '<div class="table-responsive"><table class="table table-sm"><thead><tr>' + cols.map((c) => '<th>' + T(c.label) + '</th>').join('') + '</tr></thead><tbody>' +
            r.data.map((x) => '<tr>' + cols.map((c) => '<td>' + UI.formatValue(c, x) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' : UI.emptyState('No movements yet');
        } catch (e) { d.body.innerHTML = UI.emptyState(e.message, 'fa-triangle-exclamation'); }
      } },
    ],
    endpoints: [
      { method: 'GET', path: '/inventory/stocks/{product_id}/movements', summary: 'Stock movement log for one product.', query: { page: 'integer', per_page: 'integer', start_date: 'date?', end_date: 'date?' },
        response: { data: [{ id: 'string (uuid)', created_at: 'datetime', type: '"sale" | "purchase" | "adjustment" | "opname" | "transfer_in" | "transfer_out" | "return"', reference: 'string', quantity_change: 'number', stock_after: 'number', actor_name: 'string' }], meta: '<Pagination>' } },
    ],
  });

  L.register({
    kind: 'crud', id: 'categories', title: 'Categories', singular: 'Category', icon: 'fa-solid fa-folder-tree',
    endpoint: '/categories', ops: ['list', 'create', 'read', 'update', 'delete', 'bulk_delete'],
    searchPlaceholder: 'Search category',
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'color', label: 'Color', type: 'color', default: '#0f9d76' },
      { key: 'sort_order', label: 'Sort order', type: 'number' },
      { key: 'product_count', label: 'Products', type: 'number', form: false },
      { key: 'description', label: 'Description', type: 'textarea', col: 12 },
    ],
  });

  L.register({
    kind: 'crud', id: 'discounts', title: 'Discounts', singular: 'Discount', icon: 'fa-solid fa-percent',
    endpoint: '/discounts', ops: ['list', 'create', 'read', 'update', 'delete', 'bulk_delete'],
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'type', label: 'Discount type', type: 'select', options: O.discountType, required: true, default: 'percent' },
      { key: 'value', label: 'Value', type: 'number', required: true, min: 0 },
      { key: 'is_active', label: 'Active', type: 'switch', default: true },
    ],
  });

  L.register({
    kind: 'crud', id: 'taxes', title: 'Taxes', singular: 'Tax', icon: 'fa-solid fa-file-invoice-dollar',
    endpoint: '/taxes', ops: ['list', 'create', 'read', 'update', 'delete', 'bulk_delete'],
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'rate', label: 'Rate', type: 'percent', required: true, min: 0, max: 100 },
      { key: 'is_inclusive', label: 'Price already includes this tax', type: 'switch' },
      { key: 'is_active', label: 'Active', type: 'switch', default: true },
    ],
  });

  L.register({
    kind: 'crud', id: 'fees', title: 'Fee Module', singular: 'Fee', icon: 'fa-solid fa-hand-holding-dollar',
    description: 'Extra charges the cashier can add to a sale or purchase (packaging, delivery, etc.).',
    endpoint: '/fees', ops: ['list', 'create', 'read', 'update', 'delete'],
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'amount_type', label: 'Type', type: 'select', options: O.discountType, default: 'amount', required: true },
      { key: 'amount', label: 'Amount', type: 'number', required: true, min: 0 },
      { key: 'applies_to', label: 'Applies to', type: 'select', options: [{ value: 'sale', label: 'Sales' }, { value: 'purchase', label: 'Purchases' }, { value: 'both', label: 'Both' }], default: 'sale' },
    ],
  });

  L.register({
    kind: 'crud', id: 'cash-drawers', title: 'Cash Drawers', singular: 'Cash drawer', icon: 'fa-solid fa-cash-register',
    endpoint: '/cash-drawers', ops: ['list', 'create', 'read', 'update', 'delete'],
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'is_active', label: 'Active', type: 'switch', default: true },
      { key: 'current_shift_status', label: 'Shift', type: 'text', form: false },
    ],
  });

  L.register({
    kind: 'crud', id: 'stock-opnames', title: 'Stock Opname', singular: 'Stock opname', icon: 'fa-solid fa-clipboard-check',
    description: 'Physical stock counts. Approving an opname sets stock to the counted quantity.',
    endpoint: '/stock-opnames', ops: ['list', 'create', 'read', 'delete', 'bulk_delete', 'import'],
    titleKey: 'code',
    columns: [{ key: 'code', label: 'Number' }, { key: 'opname_date', label: 'Date', format: 'date' }, { key: 'performed_by_name', label: 'Counted by' }, { key: 'item_count', label: 'Items', format: 'number' }, { key: 'difference_value', label: 'Difference value', format: 'money' }, { key: 'status', label: 'Status', format: 'badge' }],
    fields: [
      { key: 'opname_date', label: 'Date', type: 'date', required: true },
      { key: 'performed_by_name', label: 'Counted by', type: 'text', required: true },
      { key: 'performed_by_role', label: 'Role', type: 'select', options: O.actorRole, required: true },
      { key: 'items', label: 'Counted items', type: 'items', col: 12,
        fields: [{ key: 'product_id', label: 'Product', type: 'select', lookup: lk.products }, { key: 'physical_stock', label: 'Counted qty', type: 'number' }, { key: 'note', label: 'Note', type: 'text' }] },
      { key: 'note', label: 'Note', type: 'textarea', col: 12 },
    ],
    detailFields: [
      { key: 'code', label: 'Number' }, { key: 'opname_date', label: 'Date', type: 'date' }, { key: 'performed_by_name', label: 'Counted by' }, { key: 'status', label: 'Status' },
      { key: 'items', label: 'Items', type: 'items', fields: [{ key: 'product_name', label: 'Product' }, { key: 'system_stock', label: 'System', format: 'number' }, { key: 'physical_stock', label: 'Counted', format: 'number' }, { key: 'difference', label: 'Difference', format: 'number' }, { key: 'note', label: 'Note' }] },
      { key: 'note', label: 'Note' },
    ],
    rowActions: [
      { id: 'approve', label: 'Approve & apply', icon: 'fa-solid fa-check', when: (r) => r.status === 'pending', method: 'POST', path: '/stock-opnames/{id}/approve', confirm: 'Apply counted quantities to stock?', success: 'Stock opname applied', response: { data: '<StockOpname>' } },
      { id: 'reject', label: 'Reject', icon: 'fa-solid fa-xmark', variant: 'danger', when: (r) => r.status === 'pending', method: 'POST', path: '/stock-opnames/{id}/reject', form: [{ key: 'reason', label: 'Reason', type: 'textarea', col: 12 }], success: 'Stock opname rejected', response: { data: '<StockOpname>' } },
      { id: 'download', label: 'Download', icon: 'fa-solid fa-file-arrow-down', method: 'GET', path: '/stock-opnames/{id}/export', download: 'stock-opname.xlsx', reload: false },
    ],
  });
})(window);
