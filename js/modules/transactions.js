/**
 * TRANSACTIONS group (sales, cash in/out) plus returns.
 */
(function (root) {
  const L = root.Lestari;
  const T = (s, v) => (root.I18n ? root.I18n.t(s, v) : s);
  const lk = L.lookups;
  const O = L.options;

  const saleLineFields = [
    { key: 'product_name', label: 'Item' }, { key: 'variant_name', label: 'Variant' }, { key: 'quantity', label: 'Qty', format: 'number' },
    { key: 'unit_price', label: 'Price', format: 'money' }, { key: 'discount_amount', label: 'Discount', format: 'money' }, { key: 'subtotal', label: 'Subtotal', format: 'money' },
  ];

  const saleDetail = [
    { key: 'receipt_number', label: 'Receipt number' }, { key: 'created_at', label: 'Date', type: 'datetime' },
    { key: 'cashier_name', label: 'Cashier' },
    { key: 'payment_method', label: 'Payment method' },
    { key: 'items', label: 'Items', type: 'items', fields: saleLineFields },
    { key: 'subtotal', label: 'Subtotal', type: 'money' }, { key: 'discount_total', label: 'Discount', type: 'money' },
    { key: 'tax_total', label: 'Tax', type: 'money' }, { key: 'service_charge', label: 'Service charge', type: 'money' },
    { key: 'fee_total', label: 'Fees', type: 'money' }, { key: 'rounding', label: 'Rounding', type: 'money' },
    { key: 'grand_total', label: 'Total', type: 'money' }, { key: 'paid_amount', label: 'Paid', type: 'money' },
    { key: 'change_amount', label: 'Change', type: 'money' }, { key: 'profit', label: 'Profit', type: 'money' },
    { key: 'label', label: 'Label / table' }, { key: 'note', label: 'Note' },
  ];
  L.saleDetailFields = saleDetail;

  L.register({
    kind: 'crud', id: 'sales', title: 'Sales', singular: 'Sale', icon: 'fa-solid fa-receipt',
    description: 'Sales recorded by the cashier app. Open a sale to see its receipt.',
    endpoint: '/sales', ops: ['list', 'read', 'delete', 'export'], readOnly: true, titleKey: 'receipt_number',
    searchPlaceholder: 'Search receipt number or label',
    defaultSort: 'created_at', defaultOrder: 'desc',
    filters: [
      { key: 'start_date', label: 'From', type: 'date' }, { key: 'end_date', label: 'To', type: 'date' },
      { key: 'payment_method', label: 'Payment method', type: 'select', options: O.salesPaymentMethods },
      { key: 'cashier_id', label: 'Cashier', type: 'select', lookup: lk.staff },
    ],
    columns: [
      { key: 'created_at', label: 'Date', format: 'datetime' }, { key: 'receipt_number', label: 'Receipt' },
      { key: 'cashier_name', label: 'Cashier' }, { key: 'payment_method', label: 'Method' },
      { key: 'grand_total', label: 'Total', format: 'money' },
    ],
    fields: saleDetail,
    detailFields: saleDetail,
    rowActions: [
      { id: 'receipt', label: 'Download receipt', icon: 'fa-solid fa-print', method: 'GET', path: '/sales/{id}/receipt', download: 'receipt.pdf', reload: false, summary: 'Receipt as PDF (uses Receipt settings).' },
      { id: 'delivery_note', label: 'Delivery note', icon: 'fa-solid fa-file-pdf', method: 'GET', path: '/sales/{id}/delivery-note', download: 'delivery-note.pdf', reload: false, summary: 'Delivery note (surat jalan) PDF.' },
    ],
  });

  const entryTypes = [{ value: 'income', label: 'Income' }, { value: 'expense', label: 'Expense' }];
  const entryCategory = (v) => UI.esc(v === 'Shift expense' ? T('Shift expense') : v);
  L.register({
    kind: 'crud', id: 'finance', title: 'Cash In & Out', singular: 'Entry', icon: 'fa-solid fa-money-bill-transfer',
    description: 'Income and expenses outside sales (rent, salaries, capital injections…). Leave out goods bought for sale: profit already counts their cost when they are sold. Expenses recorded by cashiers during a shift appear here too and cannot be changed.',
    locked: (r) => !!r.shift_id,
    columns: [{ key: 'entry_date', label: 'Date', format: 'date' }, { key: 'type', label: 'Type', type: 'select', options: entryTypes }, { key: 'category', label: 'Category', render: entryCategory }, { key: 'description', label: 'Description' }, { key: 'amount', label: 'Amount', format: 'money' }, { key: 'payment_method', label: 'Paid with', type: 'select', options: O.salesPaymentMethods }],
    endpoint: '/finance-entries', ops: ['list', 'create', 'read', 'update', 'delete', 'export'], titleKey: 'description',
    defaultSort: 'entry_date', defaultOrder: 'desc',
    tabs: { key: 'type', options: [{ value: '', label: 'All' }, { value: 'income', label: 'Income' }, { value: 'expense', label: 'Expense' }] },
    filters: [{ key: 'start_date', label: 'From', type: 'date' }, { key: 'end_date', label: 'To', type: 'date' }],
    fields: [
      { key: 'entry_date', label: 'Date', type: 'date', required: true },
      { key: 'type', label: 'Type', type: 'select', required: true, options: entryTypes },
      { key: 'category', label: 'Category', type: 'text', placeholder: 'Rent, salary, capital…', required: true, render: entryCategory },
      { key: 'amount', label: 'Amount', type: 'money', required: true, min: 0 },
      { key: 'payment_method', label: 'Paid with', type: 'select', options: O.salesPaymentMethods },
      { key: 'cash_drawer_id', label: 'Cash drawer', type: 'select', lookup: lk.cashDrawers, list: false },
      { key: 'description', label: 'Description', type: 'textarea', col: 12 },
      { key: 'attachment_url', label: 'Receipt photo', type: 'image', col: 12, list: false },
    ],
  });

  // ---- Returns ----
  L.register({
    kind: 'crud', id: 'sales-returns', title: 'Sales Returns', singular: 'Sales return', icon: 'fa-solid fa-rotate-left',
    endpoint: '/sales-returns', ops: ['list', 'read', 'export'], readOnly: true, titleKey: 'return_number', defaultSort: 'created_at', defaultOrder: 'desc',
    searchPlaceholder: 'Search receipt number',
    filters: [{ key: 'start_date', label: 'From', type: 'date' }, { key: 'end_date', label: 'To', type: 'date' }],
    columns: [{ key: 'created_at', label: 'Date', format: 'datetime' }, { key: 'return_number', label: 'Return no.' }, { key: 'receipt_number', label: 'Original receipt' }, { key: 'item_count', label: 'Items', format: 'number' }, { key: 'refund_amount', label: 'Refund', format: 'money' }, { key: 'cashier_name', label: 'By' }],
    fields: [
      { key: 'return_number', label: 'Return number' }, { key: 'receipt_number', label: 'Original receipt' }, { key: 'created_at', label: 'Date', type: 'datetime' },
      { key: 'refund_method', label: 'Refund method' }, { key: 'refund_amount', label: 'Refund', type: 'money' }, { key: 'reason', label: 'Reason' },
      { key: 'items', label: 'Items', type: 'items', fields: [{ key: 'product_name', label: 'Item' }, { key: 'quantity', label: 'Qty', format: 'number' }, { key: 'unit_price', label: 'Price', format: 'money' }, { key: 'subtotal', label: 'Subtotal', format: 'money' }] },
    ],
  });
})(window);
