'use strict';

(() => {
  const { $, el, icon, button, badge, empty, productName, table, label, number, levels, state, cutoff,
    inventory, params, setExport, request, load, writeReason, feedback } = Admin;
  const search = $('search'), status = $('status'), level = $('level');
  const dialog = $('editor'), form = $('tagForm'), save = form.querySelector('button');
  const selected = new Set();
  let page = 0;
  let data;
  const limit = 10;
  const edit = button('Edit tags', 'tag', openEditor);
  if (inventory) edit.hidden = true;
  $('edit').append(cutoff, edit);
  search.before(icon('search'));
  if ([...level.options].some(o => o.value === params.get('level'))) level.value = params.get('level');

  function matchesStock(variant) {
    const key = stockLevel(variant, state.threshold);
    return !level.value || level.value === key || (level.value === 'alerts' && ['low', 'out'].includes(key));
  }

  function checkbox(name, checked, change) {
    const input = el('input');
    input.type = 'checkbox';
    input.checked = checked;
    input.setAttribute('aria-label', name);
    input.onchange = () => change(input.checked);
    return input;
  }

  function render() {
    const term = search.value.trim().toLowerCase();
    const matches = values => values.join(' ').toLowerCase().includes(term);
    const filtered = [], csv = [];
    for (const product of data.products) {
      if (status.value && product.status !== status.value) continue;
      const common = matches([product.title, product.handle, product.productType, product.vendor, ...product.tags]);
      const variants = product.variants.filter(v => (common || matches([v.sku, v.title])) && matchesStock(v));
      if (!variants.length && (product.variants.length || !common || level.value)) continue;
      const rows = variants.map(variant => ({ product, variant }));
      if (inventory) {
        filtered.push(...rows);
        csv.push(...rows);
      } else {
        filtered.push({ product });
        csv.push(...(rows.length ? rows : [{ product }]));
      }
    }
    if (inventory) filtered.sort((a,b) => (a.variant.quantity ?? Infinity) - (b.variant.quantity ?? Infinity));
    const total = filtered.length;
    const last = Math.max(0, Math.ceil(total / limit) - 1);
    page = Math.min(last, page);
    const visible = filtered.slice(page * limit, (page + 1) * limit);
    setExport(csv);
    $('total').textContent = number(total) + (inventory ? ' variants' : ' products') +
      (selected.size ? ' · ' + selected.size + ' selected' : '');
    edit.disabled = !selected.size;
    if (!total) {
      $('rows').replaceChildren(empty('No matching results', 'Try a different search or reset your filters.'));
      $('pages').replaceChildren();
      return;
    }

    function choose(products, active) {
      const next = new Set(selected);
      for (const { product } of products) {
        if (active) next.add(product.id);
        else next.delete(product.id);
      }
      if (next.size > 50) {
        feedback('Select up to 50 products at a time.', true);
      } else {
        selected.clear();
        for (const id of next) selected.add(id);
      }
      const focused = document.activeElement?.getAttribute('aria-label');
      render();
      [...$('rows').querySelectorAll('input')].find(c => c.getAttribute('aria-label') === focused)?.focus({ preventScroll: true });
    }
    const count = visible.filter(row => selected.has(row.product.id)).length;
    const all = checkbox('Select this page', count === visible.length, value => choose(visible, value));
    all.indeterminate = count > 0 && count < visible.length;
    const columns = inventory ? ['Product / Variant', 'SKU', 'Quantity', 'Stock level'] :
      [all, 'Product', 'Status', 'Variants', 'Stock units', 'Tags'];
    const rows = visible.map(({ product: p, variant: v }) => {
      if (inventory) {
        const key = stockLevel(v, state.threshold);
        return [productName(p, v.title === 'Default Title' ? p.handle : v.title), v.sku || '—', number(v.quantity), badge(levels[key], key)];
      }
      const known = p.variants.filter(item => item.quantity !== null);
      const partial = known.length > 0 && known.length < p.variants.length;
      const stock = known.length ? number(known.reduce((n, item) => n + item.quantity, 0)) : '—';
      const tags = el('div', 'tags', ...p.tags.map(tag => badge(tag, 'tag')));
      return [checkbox('Select ' + p.title, selected.has(p.id), active => choose([{ product: p }], active)),
        productName(p, p.productType || p.handle), badge(label(p.status), p.status === 'ACTIVE' ? 'healthy' : 'unknown'),
        el('span', p.variants.length === 1 ? 'single' : '', number(p.variants.length)),
        partial ? el('span', '', stock, el('small', '', 'Partial')) : stock, p.tags.length ? tags : '—'];
    });
    $('rows').replaceChildren(table(columns, rows));
    const prev = button('Previous', 'prev', () => changePage(-1));
    const next = button('Next', 'next', () => changePage(1));
    prev.disabled = !page;
    next.disabled = page === last;
    $('pages').replaceChildren('Page ' + (page + 1) + ' of ' + (last + 1), el('div', 'actions', prev, next));
  }

  function changePage(step) {
    page += step;
    render();
    $('catalog').scrollIntoView({ block: 'start' });
  }
  function filter() {
    page = 0;
    selected.clear();
    render();
  }
  $('reset').onclick = () => {
    search.value = status.value = level.value = '';
    filter();
  };
  search.oninput = status.onchange = level.onchange = filter;

  function openEditor() {
    const reason = writeReason(data, 'tags', 'write_products');
    const items = data.products.filter(p => selected.has(p.id));
    const { action, tag } = form.elements;
    form.reset();
    $('tagLock').textContent = reason || 'Applying changes updates these products in Shopify.';
    let affected = [];
    function review() {
      const value = tag.value.trim().toLowerCase();
      tag.setCustomValidity(!value || value.includes(',') ? 'Enter one tag without commas.' : '');
      const hasTag = p => p.tags.some(t => t.toLowerCase() === value);
      affected = tag.validity.valid ? items.filter(p => hasTag(p) === (action.value === 'remove')) : [];
      $('review').replaceChildren(el('strong', '', 'Preview · ' + affected.length + ' of ' + items.length + ' would change'),
        el('ul', '', ...items.map(p => el('li', '', p.title, el('small', '', affected.includes(p) ? label(action.value) : 'No change')))));
      save.disabled = !!reason || !affected.length;
      save.textContent = reason ? 'Preview only' : 'Apply changes';
    }
    review();
    form.oninput = review;
    $('cancel').onclick = () => dialog.close();
    form.onsubmit = async event => {
      event.preventDefault();
      if (reason || save.disabled || !affected.length) return;
      const payload = { action: action.value, tag: tag.value.trim(), productIds: affected.map(p => p.id) };
      if (!confirm(label(payload.action) + ' “' + payload.tag + '” on ' + affected.length + ' Shopify products?')) return;
      const controls = [save, tag, action, $('cancel')];
      controls.forEach(control => control.disabled = true);
      dialog.oncancel = e => e.preventDefault();
      save.textContent = 'Applying…';
      let message;
      try {
        const { results, complete } = await request('products/bulk-tag', payload);
        const changed = results.filter(result => result.ok).length;
        message = { text: changed + ' of ' + affected.length + ' updates confirmed.' +
          (complete ? '' : ' Review the refreshed catalog before retrying.'), error: !complete };
      } catch (error) {
        message = { text: error.message, error: true };
      } finally {
        controls.forEach(control => control.disabled = false);
        dialog.oncancel = null;
        dialog.close();
      }
      await load(message);
    };
    dialog.showModal();
    tag.focus();
  }

  Admin.start((fresh, reloaded) => {
    data = fresh;
    if (reloaded) {
      const previous = status.value;
      status.replaceChildren(new Option('All statuses', ''));
      for (const key of new Set(data.products.map(p => p.status))) status.add(new Option(label(key), key));
      status.value = [...status.options].some(o => o.value === previous) ? previous : '';
    }
    level.disabled = !data.inventoryAvailable;
    if (level.disabled) level.value = '';
    filter();
  });
})();
