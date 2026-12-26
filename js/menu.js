/**
 * Sidebar structure. Items are page ids from the modules; nested { label, items } make sub-groups.
 * A group with `feature` is shown only while the backend has that part switched on (App.allowed).
 */
(function (root) {
  const G = root.Lestari.group;

  G({ label: 'Dashboard', icon: 'fa-solid fa-gauge-high', items: ['dashboard'] });
  G({ label: 'Products & Stock', icon: 'fa-solid fa-boxes-stacked', items: ['products', 'categories', 'stock', 'stock-opnames'] });
  G({ label: 'Transactions', icon: 'fa-solid fa-cart-shopping', items: ['sales', 'purchases', 'finance'] });
  G({ label: 'Reports', icon: 'fa-solid fa-chart-pie', items: [
    'report-profit-loss', 'report-cash-flow', 'report-capital',
    { label: 'Sales', items: ['report-daily-sales', 'report-sales-transactions', 'report-sales-by-product', 'report-sales-by-category'] },
    { label: 'Purchases', items: ['report-daily-purchases', 'report-purchase-transactions'] },
    { label: 'Returns', items: ['sales-returns', 'purchase-returns'] },
    'report-shifts', 'report-taxes', 'report-fees-sales',
  ] });
  G({ label: 'Branches', icon: 'fa-solid fa-sitemap', feature: 'branches', items: [
    'branch-dashboard', 'branch-products', 'stock-transfers',
    { label: 'Transfer Reports', items: ['report-transfers', 'report-transfer-confirmations'] },
    'branches',
  ] });
  G({ label: 'Settings', icon: 'fa-solid fa-gear', items: [
    'profile', 'store', 'staff',
    { label: 'Payment', items: ['payment-methods', 'cash-drawers', 'service-charge', 'rounding'] },
    { label: 'Discounts, Taxes & Fees', items: ['discounts', 'taxes', 'default-tax', 'fees'] },
    'receipt', 'display', 'reset-data',
  ] });
  G({ label: 'Notifications', icon: 'fa-regular fa-bell', items: ['notifications'] });
})(window);
