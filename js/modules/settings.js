/**
 * SETTINGS group: profile, store, payments, receipt, data reset, cashier accounts, back-office display.
 */
(function (root) {
  const L = root.Lestari;
  const T = (s, v) => (root.I18n ? root.I18n.t(s, v) : s);
  const lk = L.lookups;
  const O = L.options;
  const S = (def) => L.register(Object.assign({ kind: 'settings' }, def));

  // ---------- Profile ----------
  S({
    id: 'profile', cashier: true, title: 'Profile', icon: 'fa-solid fa-user', endpoint: '/account/profile',
    fields: [
      { key: 'avatar_url', label: 'Photo', type: 'image', col: 12 },
      { key: 'name', label: 'Full name', type: 'text', required: true },
      { key: 'username', label: 'Username', type: 'text' },
      { key: 'email', label: 'Email', type: 'email', readonly: true, help: 'Contact support to change the login email.' },
      { key: 'phone', label: 'Phone (e.g. +628…)', type: 'tel' },
      { key: 'phone_verified', label: 'Phone verified', type: 'switch', readonly: true },
      { key: 'birth_year', label: 'Birth year', type: 'number', min: 1900, max: new Date().getFullYear() },
      { key: 'gender', label: 'Gender', type: 'select', options: O.gender },
      { key: 'address', label: 'Address', type: 'textarea', col: 12 },
    ],
    toolbar: [
      { id: 'password', label: 'Change password', icon: 'fa-solid fa-key', method: 'PUT', path: '/auth/password', reload: false, success: 'Password changed',
        form: [{ key: 'current_password', label: 'Current password', type: 'password', required: true, col: 12 }, { key: 'new_password', label: 'New password', type: 'password', required: true, col: 12 }, { key: 'new_password_confirmation', label: 'Repeat new password', type: 'password', required: true, col: 12 }] },
      { id: 'verify_phone', label: 'Verify phone', icon: 'fa-solid fa-mobile-screen-button', onClick: () => verifyPhone() },
      { id: 'two_factor', label: 'Two-step verification', icon: 'fa-solid fa-shield-halved', onClick: () => twoFactor() },
      { id: 'activity', ownerOnly: true, label: 'Owner activity log', icon: 'fa-solid fa-clock-rotate-left', onClick: () => activityLog('/account/activity-logs', 'Owner activity log') },
      { id: 'deactivate', ownerOnly: true, label: 'Deactivate account', icon: 'fa-solid fa-user-slash', variant: 'danger', method: 'POST', path: '/account/deactivation-requests', success: 'Deactivation requested',
        confirm: 'Request deactivation of this account? Your data stays until support processes the request.', typeToConfirm: 'DEACTIVATE',
        response: { data: { id: 'string (uuid)', status: '"pending"', created_at: 'datetime' } } },
    ],
    endpoints: [
      { method: 'POST', path: '/account/phone-verification', summary: 'Send an OTP to the phone number (SMS or WhatsApp).', body: { phone: 'string', channel: '"sms" | "whatsapp"' }, response: { data: { expires_in: 'integer (seconds)' } } },
      { method: 'POST', path: '/account/phone-verification/confirm', summary: 'Confirm the phone OTP.', body: { phone: 'string', code: 'string (4–6 digits)' }, response: { data: { phone_verified: 'boolean' } } },
      { method: 'POST', path: '/account/two-factor/setup', summary: 'Start authenticator-app setup.', response: { data: { secret: 'string', otpauth_url: 'string', qr_code_svg: 'string' } } },
      { method: 'POST', path: '/account/two-factor/enable', summary: 'Enable 2FA after confirming a code from the app.', body: { code: 'string (6 digits)' }, response: { data: { enabled: 'boolean', recovery_codes: ['string'] } } },
      { method: 'POST', path: '/account/two-factor/disable', summary: 'Turn 2FA off.', body: { password: 'string (base64)' }, response: { data: { enabled: 'boolean' } } },
      { method: 'GET', path: '/account/activity-logs', summary: 'Sign-ins and important changes by the owner.', query: { page: 'integer', per_page: 'integer' }, response: { data: [{ id: 'string (uuid)', created_at: 'datetime', action: 'string', description: 'string', ip_address: 'string', user_agent: 'string' }], meta: '<Pagination>' } },
    ],
    afterSave: (data) => { if (window.App) App.refreshUser(); return data; },
  });

  async function verifyPhone() {
    let phone = '';
    UI.formModal({
      title: 'Verify phone number', submitText: 'Send code',
      fields: [{ key: 'phone', label: 'Phone (+628…)', type: 'tel', required: true, col: 12 }, { key: 'channel', label: 'Send code by', type: 'select', options: [{ value: 'whatsapp', label: 'WhatsApp' }, { value: 'sms', label: 'SMS' }], default: 'whatsapp', col: 12 }],
      onSubmit: async (d) => {
        phone = d.phone;
        await Api.post('/account/phone-verification', d);
        setTimeout(() => UI.formModal({
          title: 'Enter verification code', submitText: 'Verify',
          fields: [{ key: 'code', label: 'Code', type: 'text', required: true, col: 12 }],
          onSubmit: async (c) => { await Api.post('/account/phone-verification/confirm', { phone, code: c.code }); UI.toast('Phone verified'); App.go('profile', true); },
        }), 400);
      },
    });
  }

  async function twoFactor() {
    try {
      const me = App.user || {};
      if (me.two_factor_enabled) {
        UI.formModal({ title: 'Turn off two-step verification', submitText: 'Turn off', fields: [{ key: 'password', label: 'Password', type: 'password', required: true, col: 12 }],
          onSubmit: async (d) => { await Api.post('/account/two-factor/disable', d); UI.toast('Two-step verification turned off'); App.refreshUser(); } });
        return;
      }
      const s = (await Api.post('/account/two-factor/setup')).data;
      const d = UI.modal({
        title: 'Two-step verification',
        body: '<p class="small">' + T('Scan this code with Google Authenticator or a similar app, then enter the 6-digit code.') + '</p>' +
          '<div class="text-center mb-3 qr-box">' + (s.qr_code_svg || '') + '</div><p class="small text-center">' + T('Or enter key:') + ' <code>' + UI.esc(s.secret) + '</code></p>' +
          '<input class="form-control" inputmode="numeric" maxlength="6" placeholder="000000" data-code aria-label="Code">',
        footer: '<button class="btn btn-light" data-bs-dismiss="modal">' + T('Cancel') + '</button><button class="btn btn-primary" data-ok>' + T('Enable') + '</button>',
      });
      d.el.querySelector('[data-ok]').addEventListener('click', async () => {
        try {
          const r = (await Api.post('/account/two-factor/enable', { code: d.el.querySelector('[data-code]').value })).data;
          d.body.innerHTML = '<div class="alert alert-success">Two-step verification is on. Keep these recovery codes somewhere safe:</div><pre class="bg-body-tertiary p-3 rounded">' + UI.esc((r.recovery_codes || []).join('\n')) + '</pre>';
          d.el.querySelector('[data-ok]').remove();
          App.refreshUser();
        } catch (e) { UI.errorToast(e); }
      });
    } catch (e) { UI.errorToast(e); }
  }

  async function activityLog(path, title) {
    const d = UI.modal({ title, body: UI.spinner(), size: 'lg', footer: '<button class="btn btn-light" data-bs-dismiss="modal">' + T('Close') + '</button>' });
    try {
      const rows = (await Api.get(path, { per_page: 100 })).data || [];
      const cols = [{ key: 'created_at', label: 'Time', format: 'datetime' }, { key: 'action', label: 'Action' }, { key: 'description', label: 'Detail' }, { key: 'ip_address', label: 'IP' }];
      d.body.innerHTML = rows.length ? '<div class="table-responsive"><table class="table table-sm"><thead><tr>' + cols.map((c) => '<th>' + T(c.label) + '</th>').join('') + '</tr></thead><tbody>' +
        rows.map((r) => '<tr>' + cols.map((c) => '<td>' + UI.formatValue(c, r) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' : UI.emptyState('No activity');
    } catch (e) { d.body.innerHTML = UI.emptyState(e.message, 'fa-triangle-exclamation'); }
  }
  L.activityLog = activityLog;

  // ---------- Store ----------
  const businessTypes = ['Pharmacy & beauty', 'Workshop & car wash', 'Phone & credit counter', 'Laundry', 'Food & beverage', 'Grocery / minimarket', 'Fashion', 'Building materials', 'Services', 'Other'];
  S({
    id: 'store', title: 'Physical Store', icon: 'fa-solid fa-shop', endpoint: '/settings/store',
    fields: [
      { key: 'logo_url', label: 'Store logo', type: 'image' },
      { key: 'cover_url', label: 'Cover photo', type: 'image' },
      { key: 'name', label: 'Store name', type: 'text', required: true },
      { key: 'owner_name', label: 'Owner name', type: 'text' },
      { key: 'phone', label: 'Store phone', type: 'tel' },
      { key: 'motto', label: 'Tagline', type: 'text' },
      { key: 'business_type', label: 'Business type', type: 'select', options: businessTypes },
      { key: 'business_type_other', label: 'Describe your business', type: 'text', showIf: { key: 'business_type', in: ['Other'] } },
      { key: 'address', label: 'Address', type: 'textarea', col: 12 },
      { key: 'country_code', label: 'Country', type: 'select', default: 'ID', options: [{ value: 'ID', label: 'Indonesia' }, { value: 'MY', label: 'Malaysia' }, { value: 'SG', label: 'Singapore' }, { value: 'TL', label: 'Timor-Leste' }] },
      { key: 'province_id', label: 'Province', type: 'select', lookup: { endpoint: '/regions/provinces', value: 'id', label: 'name' } },
      { key: 'city_id', label: 'City / regency', type: 'select', lookup: { endpoint: '/regions/cities', value: 'id', label: 'name' } },
      { key: 'postal_code', label: 'Postal code', type: 'text' },
      { key: 'latitude', label: 'Latitude', type: 'number', step: '0.000001' },
      { key: 'longitude', label: 'Longitude', type: 'number', step: '0.000001' },
      { type: 'heading', label: 'Accounting' },
      { key: 'stock_valuation_method', label: 'Stock valuation', type: 'select', default: 'average', options: [{ value: 'default', label: 'Last purchase price' }, { value: 'fifo', label: 'FIFO' }, { value: 'lifo', label: 'LIFO' }, { value: 'average', label: 'Weighted average' }], help: 'Changing this recalculates cost of goods for future sales.' },
      { key: 'currency', label: 'Currency', type: 'select', default: 'IDR', options: ['IDR', 'MYR', 'SGD', 'USD', 'AUD', 'EUR'] },
      { key: 'timezone', label: 'Time zone', type: 'select', default: 'Asia/Jakarta', options: ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'] },
    ],
    endpoints: [
      { method: 'GET', path: '/regions/provinces', summary: 'Province list for address pickers.', query: { country_code: 'string', q: 'string?' }, response: { data: [{ id: 'string (uuid)', code: 'string (Kemendagri code)', name: 'string' }] } },
      { method: 'GET', path: '/regions/cities', summary: 'City / regency list.', query: { province_id: 'string (uuid)?', q: 'string?' }, response: { data: [{ id: 'string (uuid)', name: 'string', province_id: 'string (uuid)' }] } },
    ],
  });

  // ---------- Payment ----------
  L.register({
    kind: 'crud', id: 'payment-methods', title: 'Payment Methods', singular: 'Payment method', icon: 'fa-solid fa-wallet',
    description: 'Methods shown to the cashier, with optional MDR fee per method.',
    endpoint: '/payment-methods', ops: ['list', 'create', 'read', 'update', 'delete'],
    columns: [{ key: 'name', label: 'Name' }, { key: 'type', label: 'Type', format: 'badge' }, { key: 'mdr_type', label: 'MDR type' }, { key: 'mdr_value', label: 'MDR', format: 'number' }, { key: 'is_active', label: 'Active', format: 'boolean' }],
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'type', label: 'Type', type: 'select', required: true, options: O.salesPaymentMethods },
      { key: 'code', label: 'Code', type: 'text', help: 'Optional short code used in exports.' },
      { key: 'mdr_type', label: 'MDR fee type', type: 'select', options: O.discountType },
      { key: 'mdr_value', label: 'MDR fee', type: 'number', min: 0 },
      { key: 'charge_fee_to_customer', label: 'Add the fee to the customer\'s bill', type: 'switch' },
      { key: 'edc_card_rates', label: 'EDC card rates', type: 'items', col: 12, showIf: { key: 'type', in: ['debit', 'credit_card'] }, help: 'Different MDR per card brand on the same EDC machine.',
        fields: [{ key: 'card_brand', label: 'Card', type: 'select', options: ['visa', 'mastercard', 'amex', 'jcb', 'unionpay', 'debit', 'flazz', 'other'] }, { key: 'mdr_percent', label: 'MDR %', type: 'percent' }] },
      { key: 'is_active', label: 'Active', type: 'switch', default: true },
    ],
  });

  S({ id: 'default-tax', title: 'Default Tax', icon: 'fa-solid fa-percent', endpoint: '/settings/default-tax',
    fields: [{ key: 'is_enabled', label: 'Apply a default tax to every sale', type: 'switch', col: 12 }, { key: 'rate', label: 'Default tax rate', type: 'percent', min: 0, max: 100 }, { key: 'is_inclusive', label: 'Prices already include tax', type: 'switch' }] });

  S({ id: 'service-charge', title: 'Service Charge', icon: 'fa-solid fa-bell-concierge', endpoint: '/settings/service-charge',
    fields: [{ key: 'is_enabled', label: 'Add a service charge', type: 'switch', col: 12 }, { key: 'name', label: 'Label on receipt', type: 'text', default: 'Service charge' }, { key: 'rate', label: 'Rate', type: 'percent', min: 0, max: 100 }, { key: 'apply_before_tax', label: 'Calculate before tax', type: 'switch' }] });

  S({ id: 'rounding', title: 'Rounding', icon: 'fa-solid fa-arrow-down-1-9', endpoint: '/settings/rounding',
    fields: [{ key: 'is_enabled', label: 'Round the total', type: 'switch', col: 12 }, { key: 'mode', label: 'Direction', type: 'select', default: 'nearest', options: [{ value: 'nearest', label: 'Nearest' }, { value: 'up', label: 'Up' }, { value: 'down', label: 'Down' }] }, { key: 'multiple', label: 'Round to multiples of', type: 'select', default: 100, options: [50, 100, 500, 1000].map((n) => ({ value: n, label: 'Rp ' + n })) }] });

  L.register({
    kind: 'custom', id: 'reset-data', title: 'Reset Data', icon: 'fa-solid fa-trash-arrow-up',
    endpoints: [
      { method: 'POST', path: '/settings/reset-data/otp', summary: 'Send a one-time code to the owner before a reset.', body: { channel: '"email" | "whatsapp"' }, response: { data: { expires_in: 'integer (seconds)', sent_to: 'string (masked)' } } },
      { method: 'POST', path: '/settings/reset-data', summary: 'Permanently delete the selected data.', body: { data_types: ['"images" | "products" | "sales" | "purchases" | "staff" | "taxes" | "discounts" | "categories" | "fees" | "shifts"'], scope: '"all" | "year" | "month"', year: 'integer?', month: 'integer? (1-12)', otp: 'string' }, response: { data: { job_id: 'string (uuid)', status: '"queued"' } } },
    ],
    render: (container) => {
      const types = [['images', 'Product images'], ['products', 'Products'], ['sales', 'Sales & reports'], ['purchases', 'Purchases'], ['staff', 'Cashier accounts'], ['taxes', 'Taxes'], ['discounts', 'Discounts'], ['categories', 'Categories'], ['fees', 'Fee module'], ['shifts', 'Cashier shifts']];
      container.innerHTML = CrudPage.pageHeader({ title: 'Reset Data', icon: 'fa-solid fa-trash-arrow-up', description: 'Permanently delete store data. This cannot be undone.' }) +
        '<div class="alert alert-danger"><i class="fa-solid fa-triangle-exclamation me-2"></i>' + T('Deleted data cannot be recovered. Download any reports you need first.') + '</div>' +
        '<div class="card"><div class="card-body" data-form></div><div class="card-footer bg-transparent d-flex flex-wrap gap-2 justify-content-end">' +
        '<button class="btn btn-outline-secondary" data-otp><i class="fa-solid fa-paper-plane me-1"></i>' + T('Send code') + '</button><button class="btn btn-danger" data-reset><i class="fa-solid fa-trash me-1"></i>' + T('Reset now') + '</button></div></div>';
      const thisYear = new Date().getFullYear();
      const form = UI.buildForm(container.querySelector('[data-form]'), [
        { key: 'data_types', label: 'What to delete', type: 'multiselect', required: true, col: 12, options: types.map(([v, l]) => ({ value: v, label: l })) },
        { key: 'scope', label: 'Period', type: 'select', required: true, default: 'all', options: [{ value: 'all', label: 'All time' }, { value: 'year', label: 'One year' }, { value: 'month', label: 'One month' }] },
        { key: 'year', label: 'Year', type: 'select', options: [thisYear, thisYear - 1, thisYear - 2, thisYear - 3].map((y) => ({ value: y, label: String(y) })), showIf: { key: 'scope', in: ['year', 'month'] } },
        { key: 'month', label: 'Month', type: 'select', options: Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: new Date(2000, i, 1).toLocaleString(root.I18n && root.I18n.lang === 'id' ? 'id-ID' : 'en', { month: 'long' }) })), showIf: { key: 'scope', in: ['month'] } },
        { key: 'otp', label: 'Verification code', type: 'text', required: true, help: 'Press "Send code" to receive it.' },
      ], {});
      container.querySelector('[data-otp]').addEventListener('click', async (ev) => {
        ev.target.disabled = true;
        try { const r = (await Api.post('/settings/reset-data/otp', { channel: 'email' })).data; UI.toast(T('Code sent to {to}', { to: r.sent_to })); }
        catch (e) { UI.errorToast(e); } finally { setTimeout(() => { ev.target.disabled = false; }, 30000); }
      });
      container.querySelector('[data-reset]').addEventListener('click', async () => {
        if (!form.validate()) return;
        const data = form.read();
        if (!(await UI.confirm(T('Delete {n} kind(s) of data permanently?', { n: data.data_types.length }), { title: T('Reset data'), okText: T('Reset'), typeToConfirm: 'RESET' }))) return;
        try { await Api.post('/settings/reset-data', data); UI.toast('Reset started. You will be notified when it is done.'); } catch (e) { if (e.fields) form.setErrors(e.fields); UI.errorToast(e); }
      });
    },
  });

  S({
    id: 'receipt', title: 'Receipt', icon: 'fa-solid fa-receipt', endpoint: '/settings/receipt',
    fields: [
      { key: 'logo_url', label: 'Receipt logo', type: 'image', col: 12 },
      { key: 'header_note', label: 'Header text', type: 'textarea', col: 6 },
      { key: 'footer_note', label: 'Footer text', type: 'textarea', col: 6 },
      { type: 'heading', label: 'Show on receipt' },
      ...[
        ['show_logo', 'Store logo'], ['auto_print', 'Print automatically after payment'], ['show_receipt_number', 'Receipt number'], ['show_receipt_code', 'Receipt barcode'],
        ['show_sequence_number', 'Daily sequence number'], ['show_unit', 'Unit next to quantity'], ['show_total_quantity', 'Total quantity'],
        ['show_signature', 'Signature column'], ['show_price_type', 'Price type'], ['separate_admin_fee', 'Show admin fee separately'],
        ['hide_tax_percentage', 'Hide tax percentage'], ['show_qr_code', 'Store QR code'],
      ].map(([k, l]) => ({ key: k, label: l, type: 'switch', col: 4 })),
    ],
  });

  // ---------- Cashiers ----------
  L.register({
    kind: 'crud', id: 'staff', title: 'Cashiers', singular: 'Cashier', icon: 'fa-solid fa-users',
    description: 'Accounts for the people who sell. A cashier can sell, take returns and open or close a shift, but cannot see cost prices, profit, reports or settings.',
    endpoint: '/staff', ops: ['list', 'create', 'read', 'update', 'delete', 'bulk_delete'],
    columns: [{ key: 'name', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'phone', label: 'Phone' }, { key: 'status', label: 'Status', format: 'badge' }, { key: 'last_login_at', label: 'Last sign-in', format: 'datetime' }],
    fields: [
      { key: 'name', label: 'Full name', type: 'text', required: true },
      { key: 'email', label: 'Email', type: 'email', required: true },
      { key: 'password', label: 'Password', type: 'password', help: 'Leave blank when editing to keep the current password.' },
      { key: 'phone', label: 'Phone', type: 'tel' },
      { key: 'branch_id', label: 'Branch', type: 'select', lookup: lk.branches, feature: 'branches' },
      { key: 'address', label: 'Address', type: 'textarea', col: 12 },
    ],
    rowActions: [
      { id: 'resend', label: 'Resend invitation email', icon: 'fa-regular fa-envelope', when: (r) => r.status === 'invited', method: 'POST', path: '/staff/{id}/resend-invitation', confirm: 'Send the confirmation email again?', success: 'Invitation sent', response: { data: { sent: 'boolean' } } },
      { id: 'log', label: 'Activity log', icon: 'fa-solid fa-clock-rotate-left', onClick: (r) => L.activityLog('/staff/' + r.id + '/activity-logs', 'Activity · ' + r.name) },
    ],
    endpoints: [
      { method: 'GET', path: '/staff/{id}/activity-logs', summary: 'What a cashier did.', query: { page: 'integer', per_page: 'integer' }, response: { data: [{ id: 'string (uuid)', created_at: 'datetime', action: 'string', description: 'string', ip_address: 'string' }], meta: '<Pagination>' } },
    ],
  });

  S({
    id: 'display', title: 'Back Office Appearance', icon: 'fa-solid fa-palette', endpoint: '/settings/display',
    fields: [
      { key: 'color_theme', label: 'Color theme', type: 'select', default: 'emerald', options: [{ value: 'emerald', label: 'Emerald' }, { value: 'ivory', label: 'White ivory' }, { value: 'charcoal', label: 'Black charcoal' }] },
      { key: 'show_breadcrumbs', label: 'Show breadcrumbs', type: 'switch', default: true },
      { key: 'language', label: 'Language', type: 'select', default: 'en', options: [{ value: 'en', label: 'English' }, { value: 'id', label: 'Bahasa Indonesia' }] },
    ],
    afterSave: (d) => { if (window.App) App.applyDisplay(d); },
  });
})(window);
