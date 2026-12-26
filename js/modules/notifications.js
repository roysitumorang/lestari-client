/**
 * NOTIFICATIONS: messages from the server, such as sales made offline that took the stock below zero.
 */
(function (root) {
  const L = root.Lestari;
  const T = (s, v) => (root.I18n ? root.I18n.t(s, v) : s);

  L.register({
    kind: 'crud', id: 'notifications', cashier: true, title: 'Notifications', singular: 'Notification', icon: 'fa-regular fa-bell',
    endpoint: '/notifications', ops: ['list', 'read'], readOnly: true, titleKey: 'title', defaultSort: 'created_at', defaultOrder: 'desc',
    filters: [{ key: 'start_date', label: 'From', type: 'date' }, { key: 'end_date', label: 'To', type: 'date' }],
    columns: [{ key: 'created_at', label: 'Time', format: 'datetime' }, { key: 'title', label: 'Title' }, { key: 'message', label: 'Message' }, { key: 'read_at', label: 'Read', render: (v) => (v ? '<i class="fa-solid fa-check text-success" aria-label="Read"></i>' : '<span class="badge text-bg-primary">' + T('New') + '</span>') }],
    fields: [{ key: 'title', label: 'Title' }, { key: 'message', label: 'Message' }, { key: 'created_at', label: 'Time', type: 'datetime' }, { key: 'source', label: 'Source' }, { key: 'link_route', label: 'Related page' }, { key: 'attachment_url', label: 'Attachment', type: 'image' }],
    toolbar: [{ id: 'read_all', label: 'Mark all as read', icon: 'fa-solid fa-check-double', method: 'POST', path: '/notifications/read-all', success: 'All marked as read', after: () => App.refreshBadge(), response: { data: { updated: 'integer' } } }],
    rowActions: [
      { id: 'read', label: 'Mark as read', icon: 'fa-solid fa-check', when: (r) => !r.read_at, method: 'POST', path: '/notifications/{id}/read', success: 'Marked as read', after: () => App.refreshBadge(), response: { data: '<Notification>' } },
      { id: 'open', label: 'Open related page', icon: 'fa-solid fa-arrow-up-right-from-square', when: (r) => r.link_route, onClick: (r) => { location.hash = '#/' + r.link_route; } },
    ],
  });
})(window);
