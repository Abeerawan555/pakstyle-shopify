'use strict';

(() => {
  const { $, el, badge, empty, table, label, request, writeReason, feedback, load } = Admin;
  const form = $('discountForm');
  const submit = form.querySelector('button');
  const { prefix, type, value } = form.elements;
  let submitting = false;
  Admin.start(data => {
    const disabled = writeReason(data, 'createDiscount', 'write_discounts');
    $('discountLock').textContent = disabled || 'Creating a code will change Shopify immediately.';
    submit.disabled = !!disabled;
    submit.textContent = disabled ? 'Creation unavailable' : 'Create discount';
    const codes = $('codes');
    if (!data.discounts) {
      codes.replaceChildren(empty('Code library unavailable', 'Missing Shopify permission read_discounts. You can still preview an offer locally.', 'lock'));
    } else {
      const search = el('input');
      search.type = 'search';
      search.placeholder = 'Find a discount code';
      search.setAttribute('aria-label', search.placeholder);
      const results = el('div');
      function show() {
        const matches = data.discounts.filter(d => [d.title, d.code].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()));
        results.replaceChildren(matches.length ? table(['Discount / First code', 'Status', 'Ends'], matches.map(d => [
          el('div', '', el('strong', '', d.title || 'Discount'), el('small', '', d.code || '—')),
          badge(label(d.status), d.status === 'ACTIVE' ? 'healthy' : 'unknown'),
          d.endsAt ? new Date(d.endsAt).toLocaleDateString() : '—',
        ])) : empty('No matching discounts', 'No codes to display.'));
      }
      codes.replaceChildren(el('div', 'filters', search), results);
      search.oninput = show;
      show();
    }
    function preview() {
      const percent = type.value === 'percentage';
      value.max = percent ? '100' : '999999.99';
      const currency = data.shop.currencyCode;
      $('amount').firstChild.textContent = 'Value (' + (percent ? '%' : currency) + ')';
      const offer = value.validity.valid ? value.value + (percent ? '%' : ' ' + currency) + ' off' : 'Enter an amount';
      $('preview').replaceChildren(el('small', '', 'Local preview'), el('strong', '', offer),
        el('span', '', (prefix.value.toUpperCase() || 'PREFIX') + ' + random suffix'),
        el('p', '', 'All customers and all products. Starts immediately with no expiry.'));
      return offer;
    }
    form.oninput = preview;
    preview();
    form.onsubmit = async event => {
      event.preventDefault();
      if (disabled || submitting || !form.reportValidity()) return;
      if (!confirm('Create a live ' + preview() + ' discount for all customers and products with no expiry?')) return;
      submitting = Admin.refresh.disabled = true;
      submit.disabled = true;
      submit.textContent = 'Creating…';
      try {
        const result = await request('discounts/generate', { prefix: prefix.value, type: type.value, value: value.value });
        form.reset();
        Admin.refresh.disabled = false;
        await load({ text: 'Created discount code ' + result.discountCode.code });
      } catch (error) {
        feedback(error.message + ' Check the code library before retrying.', true);
      } finally {
        submitting = submit.disabled = Admin.refresh.disabled = false;
        submit.textContent = 'Create discount';
      }
    };
  });
})();
