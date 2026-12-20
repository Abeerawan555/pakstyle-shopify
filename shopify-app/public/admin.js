'use strict';

const Admin = (() => {
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const page = document.body.dataset.page;
  const inventory = page === 'products' && params.get('view') === 'inventory';
  const current = inventory ? 'inventory' : page;
  const links = [
    ['dashboard', 'Overview', '/dashboard', 'grid'],
    ['products', 'Products', '/products', 'bag'],
    ['inventory', 'Inventory', '/products?view=inventory', 'box'],
    ['discounts', 'Discounts', '/discounts', 'discount'],
  ];
  const title = links.find(([key]) => key === current)[1];
  const number = n => Number.isFinite(n) ? n.toLocaleString('en-US') : '—';
  const label = text => text ? text[0].toUpperCase() + text.slice(1).toLowerCase().replaceAll('_', ' ') : 'Unknown';
  function el(tag, cls, ...children) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    node.append(...children);
    return node;
  }
  function icon(id) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(ns, 'use');
    use.setAttribute('href', '/public/icons.svg#' + id);
    svg.append(use);
    return svg;
  }
  function link(href, ...children) {
    const a = el('a', '', ...children);
    a.href = href;
    return a;
  }
  function button(title, glyph, fn, cls = '') {
    const b = el('button', cls, icon(glyph), title);
    b.type = 'button';
    b.onclick = fn;
    return b;
  }
  function badge(text, cls = '') { return el('span', 'badge ' + cls, text); }
  const levels = { healthy: 'In stock', low: 'Low stock', out: 'Out of stock', untracked: 'Untracked', unknown: 'Unknown' };
  function productName(p, subtitle) {
    const thumbnail = el('span', 'thumb', icon('bag'));
    if (p.image) {
      const image = el('img');
      image.alt = '';
      image.loading = 'lazy';
      image.referrerPolicy = 'no-referrer';
      image.onerror = () => image.remove();
      image.src = p.image;
      thumbnail.append(image);
    }
    return el('div', 'item', thumbnail, el('div', '', el('strong', '', p.title), el('small', '', subtitle || '—')));
  }
  function table(headings, rows) {
    const tr = (tag, fields) => el('tr', '', ...fields.map(field => el(tag, '', field)));
    return el('div', 'scroll', el('table', '', el('thead', '', tr('th', headings)),
      el('tbody', '', ...rows.map(row => tr('td', row)))));
  }
  function empty(heading, detail, glyph = 'search') {
    return el('div', 'empty', icon(glyph), el('strong', '', heading), el('p', '', detail));
  }
  function feedback(message, error = false) {
    $('feedback').replaceChildren(el('div', 'notice' + (error ? ' error' : ''), icon(error ? 'alert' : 'shield'), message));
  }
  function writeReason(data, capability, scope) {
    const reasons = [];
    if (!data.permissions[capability]) reasons.push('Missing Shopify permission ' + scope + '.');
    if (data.access.role !== 'operator') reasons.push('Only operators can apply changes.');
    else if (!data.access.writes) reasons.push('Shopify writes are disabled in this local app.');
    return reasons.join(' ');
  }
  async function request(url, body) {
    const response = await fetch('/api/' + url, {
      method: body ? 'POST' : 'GET', cache: 'no-store', redirect: 'error',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body && JSON.stringify(body), signal: AbortSignal.timeout(body ? 90000 : 40000),
    }).catch(() => null);
    const data = await response?.json().catch(() => null);
    if (!response?.ok || !data) throw new Error(data?.error || 'Local connection interrupted. Refresh to check the current state.');
    return data;
  }
  const logo = el('img');
  logo.src = '/public/pakstyle.svg';
  logo.alt = 'PakStyle';
  const nav = el('nav');
  for (const [key, name, path, glyph] of links) {
    const a = link(path, icon(glyph), name);
    if (key === current) a.setAttribute('aria-current', 'page');
    nav.append(a);
  }
  const store = el('strong', '', 'Store');
  const role = badge('Local');
  const updated = el('span', 'stamp');
  $('sidebar').append(link('/dashboard', logo), el('div', 'workspace', icon('store'), el('div', '', store, el('small', '', 'Shopify Admin'))),
    el('p', 'eyebrow', 'Workspace'), nav, el('div', 'private', icon('shield'), 'Local only'));
  $('bar').append(el('div', 'crumb', 'Admin', icon('next'), el('strong', '', title)),
    el('div', 'identity', el('span', 'local', icon('lock'), 'Local only'), role));
  const refresh = button('Refresh', 'refresh', () => load());
  const download = button('Export CSV', 'download', exportRows, 'primary');
  let csv = [];
  let data, render;
  function exportRows() {
    if (!csv.length || !data?.inventoryAvailable) return;
    const bytes = inventoryCsv(csv, state.threshold, data.kpis.shop.currencyCode);
    const url = URL.createObjectURL(new Blob([bytes], { type: 'text/csv;charset=utf-8' }));
    const a = link(url);
    a.download = 'pakstyle-' + current + '-' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function setExport(rows) {
    csv = rows;
    download.disabled = !data?.inventoryAvailable || !rows.length;
    download.title = 'Download all matching rows, including other pages';
  }
  const initial = params.get('threshold');
  const state = { threshold: /^\d{1,6}$/.test(initial) ? Number(initial) : 5 };
  const threshold = el('input');
  threshold.type = 'number';
  threshold.min = '0';
  threshold.max = '999999';
  threshold.value = String(state.threshold);
  threshold.required = true;
  threshold.onchange = () => {
    if (!threshold.checkValidity()) { threshold.reportValidity(); threshold.value = state.threshold; return; }
    state.threshold = threshold.valueAsNumber;
    render(data);
  };
  const cutoff = el('label', 'threshold', 'Low stock ≤', threshold);
  const actions = el('div', 'actions', refresh);
  if (page !== 'discounts') actions.append(download);
  const heading = page === 'dashboard' ? 'Store overview' : title;
  document.title = heading + ' · PakStyle Admin';
  $('heading').append(el('div', '', el('h1', '', heading), updated), actions);

  async function load(message) {
    if (refresh.disabled) return;
    refresh.disabled = download.disabled = threshold.disabled = true;
    cutoff.hidden = true;
    $('content').hidden = true;
    $('feedback').replaceChildren(el('div', 'skeleton', 'Loading Shopify data…'));
    updated.textContent = 'Refreshing…';
    try {
      data = await request(page === 'discounts' ? 'discounts' : 'dashboard');
      store.textContent = (data.shop || data.kpis.shop).name;
      role.replaceChildren(icon('person'), label(data.access.role));
      updated.textContent = 'Updated ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      $('feedback').replaceChildren();
      if (page !== 'discounts') {
        if (!data.products) return feedback('Product data unavailable. Missing Shopify permission read_products.', true);
        if (!data.inventoryAvailable) feedback('Inventory and alerts unavailable. Shopify denied access to stock fields.', true);
        else cutoff.hidden = threshold.disabled = false;
        data.variants = data.products.flatMap(product => product.variants.map(variant => ({ product, variant })));
      }
      render(data, true);
      $('content').hidden = false;
      if (message) feedback(message.text, message.error);
    } catch (error) {
      updated.textContent = 'Refresh failed';
      feedback([message?.text, error.message].filter(Boolean).join(' '), true);
      $('feedback').firstChild.append(button('Retry', 'refresh', () => load()));
    } finally {
      refresh.disabled = false;
    }
  }
  function start(handler) { render = handler; load(); }
  return { $, el, icon, link, button, badge, empty, table, number, label, levels, productName, writeReason, refresh,
    inventory, params, cutoff, state, setExport, request, start, load, feedback };
})();
