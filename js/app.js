/**
 * Application shell: session check, sidebar, top bar, branch switcher and hash router.
 * Routes look like  #/products  — the part after "#/" is a page id from the registry.
 */
(function (root) {
  const L = root.Lestari;
  const cfg = root.LESTARI_CONFIG;
  const K = cfg.storageKeys;
  const E = UI.esc;
  const T = (s, v) => (root.I18n ? root.I18n.t(s, v) : s);

  const App = {
    user: null,
    current: null,

    async start() {
      if (!Api.store.get(K.token)) { location.replace('index.html'); return; }
      this.applyDisplay(safeJson(Api.store.get(K.theme)) || {});
      I18n.applyDom();
      this.renderSidebar();
      bindShell();
      try {
        await this.refreshUser();
      } catch (e) {
        if (e.status === 401) return; // api.js redirects
        UI.errorToast(e);
      }
      this.refreshBadge();
      if (this.user && this.user.role !== 'cashier') Api.get('/settings/display').then((r) => this.applyDisplay(r.data || {})).catch(() => {});
      window.addEventListener('hashchange', () => this.route());
      this.route();
    },

    async refreshUser() {
      const me = (await Api.get('/auth/me')).data || {};
      this.user = me;
      Api.store.set(K.user, JSON.stringify(me));
      document.querySelector('[data-user-name]').textContent = me.name || me.email || '';
      document.querySelector('[data-user-role]').textContent = (me.branch && me.branch.name ? me.branch.name + ' · ' : '') + T(me.role || '');
      document.querySelector('[data-store-name]').textContent = (me.store && me.store.name) || cfg.appName;
      if (me.avatar_url) { const a = document.querySelector('[data-avatar]'); a.src = me.avatar_url; a.hidden = false; }
      this.renderSidebar();
      this.loadBranches();
      return me;
    },

    async refreshBadge() {
      try {
        const n = (await Api.get('/notifications/unread-count')).data.count || 0;
        const b = document.querySelector('[data-badge]');
        b.textContent = n > 99 ? '99+' : n;
        b.hidden = !n;
      } catch (_) { /* badge is optional */ }
    },

    async loadBranches() {
      const box = document.querySelector('[data-branches]');
      if (!(this.user.features || {}).branches || this.user.role !== 'owner') { box.closest('.dropdown').hidden = true; Api.store.set(K.branch, null); return; }
      try {
        const rows = (await Api.get('/branches', { per_page: 100 })).data || [];
        if (rows.length < 2) { box.closest('.dropdown').hidden = true; return; }
        const cur = String(Api.store.get(K.branch) || (this.user.branch && this.user.branch.id) || '');
        box.innerHTML = rows.map((b) => '<li><button class="dropdown-item d-flex justify-content-between' + (String(b.id) === cur ? ' active' : '') + '" data-branch="' + b.id + '">' +
          E(b.name) + (b.is_head_office ? ' <span class="badge text-bg-light border ms-2">' + T('Head office') + '</span>' : '') + '</button></li>').join('');
        const current = rows.find((b) => String(b.id) === cur);
        document.querySelector('[data-branch-label]').textContent = current ? current.name : T('Branch');
        box.closest('.dropdown').hidden = false;
      } catch (_) { box.closest('.dropdown').hidden = true; }
    },

    switchBranch(id) {
      Api.store.set(K.branch, String(id));
      UI.clearLookups();
      UI.toast(T('Switched branch'));
      this.refreshUser().then(() => this.route(true)).catch(UI.errorToast);
    },

    applyDisplay(d) {
      const theme = d.color_theme || 'emerald';
      document.documentElement.dataset.appTheme = theme;
      document.documentElement.setAttribute('data-bs-theme', theme === 'charcoal' ? 'dark' : 'light');
      document.documentElement.classList.toggle('hide-breadcrumbs', d.show_breadcrumbs === false);
      Api.store.set(K.theme, JSON.stringify(d));
      // the account's language (Back Office Appearance) wins; I18n reloads the page when it changes
      if (d.language && I18n.LANGS[d.language]) I18n.setLang(d.language);
    },

    /** Change language: save it to the account (best effort — cashiers may not edit settings), then reload. */
    async setLanguage(l) {
      const d = Object.assign(safeJson(Api.store.get(K.theme)) || {}, { language: l });
      Api.store.set(K.theme, JSON.stringify(d));
      try { if (!this.user || this.user.role !== 'cashier') await Api.put('/settings/display', { language: l }); } catch (_) { /* keep the local choice */ }
      I18n.setLang(l);
    },

    /** The definition without the fields and buttons the signed-in user has no use for. */
    fit(def) {
      const owner = !this.user || this.user.role !== 'cashier';
      const keep = (x) => (owner || !x.ownerOnly) && (!x.feature || !!((this.user || {}).features || {})[x.feature]);
      const out = Object.assign({}, def);
      ['fields', 'toolbar', 'rowActions'].forEach((k) => { if (def[k]) out[k] = def[k].filter(keep); });
      if (!owner && def.id === 'profile') out.info = T('Sell with the Lestari app on Android. Here you can change your own profile and read notifications.');
      return out;
    },

    /** Whether the signed-in user sees a page or menu group: optional parts follow GET /auth/me → features, and a
     *  cashier, who sells in the Android app, only sees the pages marked `cashier`. */
    allowed(def) {
      const me = this.user || safeJson(Api.store.get(K.user)) || {};
      if (def.feature && !(me.features || {})[def.feature]) return false;
      return me.role !== 'cashier' || !!def.cashier || !def.id;
    },

    go(id, force) {
      if (location.hash === '#/' + id && force) this.route(true);
      else location.hash = '#/' + id;
    },

    route() {
      const id = (location.hash.replace(/^#\/?/, '').split('?')[0]) || 'dashboard';
      const known = [L.getPage(id), L.getPage('dashboard'), L.getPage('profile')];
      const def = this.fit(known.find((d) => d && this.allowed(d)));
      const main = document.getElementById('main');
      this.current = def.id;
      document.title = def.title + ' · ' + cfg.appName;
      this.markActive();
      document.querySelector('[data-breadcrumb]').innerHTML = breadcrumb(def.id);
      const oc = bootstrap.Offcanvas.getInstance(document.getElementById('sidebar'));
      if (oc) oc.hide();
      // dialogs belong to the page that opened them
      document.querySelectorAll('.modal').forEach((m) => { const inst = bootstrap.Modal.getInstance(m); if (inst) inst.hide(); else m.remove(); });

      main.innerHTML = '';
      const view = document.createElement('div');
      view.className = 'view';
      main.appendChild(view);
      try {
        if (def.kind === 'crud') CrudPage.render(view, def);
        else if (def.kind === 'report') ReportPage.render(view, def);
        else if (def.kind === 'settings') SettingsPage.render(view, def);
        else def.render(view, { app: this });
      } catch (e) {
        console.error(e);
        view.innerHTML = UI.emptyState(T('This page failed to load: {error}', { error: e.message }), 'fa-bug');
      }
      main.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    },

    /** Highlights the current page in the sidebar and opens the groups around it. */
    markActive() {
      document.querySelectorAll('.nav-link[data-page]').forEach((a) => {
        const on = a.dataset.page === this.current;
        a.classList.toggle('active', on);
        if (on) {
          a.setAttribute('aria-current', 'page');
          let p = a.parentElement.closest('.collapse');
          while (p) { p.classList.add('show'); const t = document.querySelector('[data-bs-target="#' + p.id + '"]'); if (t) t.setAttribute('aria-expanded', 'true'); p = p.parentElement.closest('.collapse'); }
        } else a.removeAttribute('aria-current');
      });
    },

    renderSidebar() {
      let n = 0;
      const link = (id, depth) => {
        const p = L.getPage(id);
        if (!p) { console.warn('Menu refers to unknown page', id); return ''; }
        if (!this.allowed(p)) return '';
        return '<li><a class="nav-link depth-' + depth + '" href="#/' + p.id + '" data-page="' + p.id + '">' +
          (depth === 0 ? '<i class="' + E(p.icon) + ' fa-fw"></i>' : '') + '<span>' + E(p.title) + '</span></a></li>';
      };
      const group = (g, depth) => {
        const items = g.items.map((it) => (typeof it === 'string' ? link(it, depth + 1) : group(it, depth + 1))).join('');
        if (!items || !this.allowed(g)) return '';
        const cid = 'nav-c' + (++n);
        return '<li><button class="nav-link nav-toggle depth-' + depth + ' collapsed" data-bs-toggle="collapse" data-bs-target="#' + cid + '" aria-expanded="false" aria-controls="' + cid + '">' +
          (g.icon ? '<i class="' + E(g.icon) + ' fa-fw"></i>' : '') + '<span>' + E(g.label) + '</span><i class="fa-solid fa-chevron-down chev"></i></button>' +
          '<ul class="collapse list-unstyled" id="' + cid + '">' + items + '</ul></li>';
      };
      document.querySelector('[data-nav]').innerHTML = L.groups.map((g) => {
        if (g.items.length === 1 && typeof g.items[0] === 'string') return link(g.items[0], 0);
        return group(g, 0);
      }).join('');
      this.markActive();
    },
  };

  function breadcrumb(id) {
    const path = [];
    const walk = (items, trail) => items.some((it) => {
      if (typeof it === 'string') { if (it === id) { path.push(...trail); return true; } return false; }
      return walk(it.items, trail.concat(it.label));
    });
    L.groups.some((g) => walk(g.items, g.items.length > 1 ? [g.label] : []));
    const p = L.getPage(id);
    return '<ol class="breadcrumb mb-0">' + path.map((x) => '<li class="breadcrumb-item">' + E(x) + '</li>').join('') + '<li class="breadcrumb-item active" aria-current="page">' + E(p.title) + '</li></ol>';
  }

  function safeJson(s) { try { return JSON.parse(s); } catch (_) { return null; } }

  function bindShell() {
    document.addEventListener('click', async (ev) => {
      const b = ev.target.closest('[data-branch]');
      if (b) { App.switchBranch(b.dataset.branch); return; }
      if (ev.target.closest('[data-logout]')) {
        ev.preventDefault();
        try { await Api.post('/auth/logout'); } catch (_) { /* ignore */ }
        Object.values(K).forEach((k) => { if (k !== K.theme) Api.store.set(k, null); });
        location.replace('index.html');
      }
      const lb = ev.target.closest('[data-lang]');
      if (lb) { ev.preventDefault(); App.setLanguage(lb.dataset.lang); return; }
      if (ev.target.closest('[data-change-password]')) {
        ev.preventDefault();
        const prof = L.getPage('profile');
        Actions.run(prof.toolbar.find((a) => a.id === 'password'), null, null);
      }
    });
    const search = document.querySelector('[data-nav-search]');
    search.addEventListener('input', () => {
      const q = search.value.trim().toLowerCase();
      document.querySelectorAll('[data-nav] a.nav-link').forEach((a) => {
        a.parentElement.hidden = !!q && !a.textContent.toLowerCase().includes(q);
      });
      document.querySelectorAll('[data-nav] .collapse').forEach((c) => {
        const any = [...c.querySelectorAll('a.nav-link')].some((a) => !a.parentElement.hidden);
        c.parentElement.hidden = !!q && !any;
        if (q) c.classList.add('show');
      });
    });
    setInterval(() => App.refreshBadge(), 60000);
  }

  root.App = App;
  document.addEventListener('DOMContentLoaded', () => App.start());
})(window);
