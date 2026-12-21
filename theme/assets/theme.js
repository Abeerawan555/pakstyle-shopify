(() => {
  'use strict';

  const config = window.PakStyleConfig;
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const parse = html => new DOMParser().parseFromString(html, 'text/html');
  const activeDialog = () => one('dialog[open]');
  let noticeTimer;

  function announce(message) {
    // A modal makes everything outside it inert, including live regions.
    const parent = activeDialog() || document.body;
    const notice = one('#ps-notice');
    if (notice.parentNode !== parent) parent.append(notice);
    clearTimeout(noticeTimer);
    notice.textContent = message;
    noticeTimer = setTimeout(() => { notice.textContent = ''; }, 4500);
  }

  function openPanel(panel, trigger) {
    if (!panel?.showModal || panel.open) return;
    activeDialog()?.close();
    trigger?.setAttribute('aria-expanded', 'true');
    panel.showModal();
    panel.addEventListener('close', () => {
      trigger?.setAttribute('aria-expanded', 'false');
      const notice = one('#ps-notice', panel);
      if (notice) {
        notice.textContent = '';
        document.body.append(notice);
      }
      if (panel.id === 'ps-search') cancelSearch();
      if (panel.id === 'ps-quick') one('[data-quick-body]', panel).replaceChildren();
      if (trigger?.isConnected && !activeDialog()) trigger.focus({ preventScroll: true });
    }, { once: true });
  }

  function closeMenus(except) {
    all('.ps-header__nav details[open], .ps-facets details[open]').forEach(menu => {
      // Mobile facets expand in flow. Closing a sibling on focus would
      // move the target out from under the pointer before click fires.
      if (except && menu.closest('.ps-facets') && matchMedia('(max-width: 999px)').matches) return;
      if (!menu.contains(except)) menu.open = false;
    });
  }

  document.addEventListener('focusin', event => closeMenus(event.target));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !activeDialog()) {
      const menu = event.target.closest('details[open]');
      closeMenus(null);
      if (menu && !menu.open) one('summary', menu).focus();
    }
  });

  // Retain saved IDs from both earlier versions of the theme. Cache only
  // display details, so price and availability always come from Shopify.
  const wishlistKey = 'pakstyle-wishlist';
  const recentKey = 'pakstyle-recently-viewed';
  const dismissedKey = 'pakstyle_announcement_dismissed';
  function read(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) ?? localStorage.getItem(key.replaceAll('-', '_')) ?? '[]');
      if (Array.isArray(value)) return value.filter(Boolean).map(item => ({
        id: String(item.id ?? item), title: item.title, url: item.url, image: item.image
      })).filter(item => /^\d+$/.test(item.id));
    } catch { /* Private browsing or an invalid saved value. */ }
    return [];
  }

  function save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch { return false; }
  }

  function snapshot(button) {
    const { save: id, title, url, image } = button.dataset;
    return { id, title, url, image };
  }

  function safeUrl(value, image = false) {
    if (typeof value !== 'string' || !value) return null;
    try {
      const url = new URL(value, location.href);
      if (url.origin === location.origin && /^https?:$/.test(url.protocol)) return url.href;
      if (image && url.protocol === 'https:' && url.hostname === 'cdn.shopify.com') return url.href;
    } catch { /* Ignore malformed entries. */ }
    return null;
  }

  function savedLink(item, recent = false) {
    const url = safeUrl(item.url);
    const link = document.createElement(url ? 'a' : 'span');
    link.className = recent ? 'ps-card' : 'ps-row';
    if (url) link.href = url;
    const image = safeUrl(item.image, true);
    if (image) {
      const img = new Image();
      img.loading = 'lazy';
      img.src = image;
      img.alt = '';
      link.append(img);
    }
    const title = document.createElement('strong');
    title.textContent = item.title || 'Saved product · ' + item.id;
    link.append(title);
    return link;
  }

  let saved = read(wishlistKey);
  function renderWishlist() {
    let enriched = false;
    for (const button of all('[data-save]')) {
      const index = saved.findIndex(item => item.id === button.dataset.save);
      button.setAttribute('aria-pressed', String(index >= 0));
      if (index >= 0 && !saved[index].url) {
        saved[index] = snapshot(button);
        enriched = true;
      }
    }
    if (enriched) save(wishlistKey, saved);
    for (const count of all('[data-ps-wishlist-count]')) {
      count.hidden = !saved.length;
      count.textContent = saved.length;
      count.closest('button').setAttribute('aria-label', config.wishlistLabel + ' (' + saved.length + ')');
    }
    const list = one('[data-wishlist-list]');
    list.replaceChildren();
    if (!saved.length) list.textContent = 'Your wishlist is empty. Tap a heart to save a product.';
    for (const item of saved) {
      const row = document.createElement('div');
      row.className = 'ps-result';
      const remove = document.createElement('button');
      remove.className = 'link';
      remove.type = 'button';
      remove.dataset.removeSaved = item.id;
      remove.textContent = 'Remove';
      remove.setAttribute('aria-label', 'Remove ' + (item.title || 'saved product'));
      row.append(savedLink(item), remove);
      list.append(row);
    }
  }

  function toggleSaved(button) {
    const id = button.dataset.save || button.dataset.removeSaved;
    const index = saved.findIndex(item => item.id === id);
    if (index >= 0) saved.splice(index, 1);
    else if (button.hasAttribute('data-save')) saved.unshift(snapshot(button));
    const persisted = save(wishlistKey, saved);
    renderWishlist();
    if (button.dataset.removeSaved) {
      const buttons = all('[data-remove-saved]');
      (buttons[index] || buttons.at(-1) || one('#ps-wishlist [data-close]')).focus();
    }
    const action = index < 0 ? 'Added to wishlist' : 'Removed from wishlist';
    announce(persisted ? action : action + ' for this page only. Storage is unavailable.');
  }

  window.addEventListener('storage', event => {
    if (!event.key || event.key === wishlistKey) {
      saved = read(wishlistKey);
      renderWishlist();
    }
  });

  function initRecent() {
    const section = one('[data-recent]');
    if (!section) return;
    const current = snapshot(one('[data-pdp] [data-save]'));
    const others = read(recentKey).filter(item => item.id !== current.id && safeUrl(item.url)).slice(0, 4);
    one('.ps-grid', section).replaceChildren(...others.map(item => savedLink(item, true)));
    section.hidden = !others.length;
    save(recentKey, [current, ...others]);
  }

  const announcement = one('[data-ps-announcement]');
  if (announcement) {
    const message = announcement.textContent.trim();
    try { announcement.hidden = localStorage.getItem(dismissedKey) === message; } catch { /* optional */ }
    one('[data-dismiss]', announcement).onclick = () => {
      announcement.hidden = true;
      try { localStorage.setItem(dismissedKey, message); } catch { /* optional */ }
    };
  }

  let searchTimer, searchController;
  function cancelSearch() {
    clearTimeout(searchTimer);
    searchController?.abort();
    const results = one('#ps-suggestions');
    results.replaceChildren();
    results.removeAttribute('aria-busy');
  }

  async function suggest(query) {
    const controller = new AbortController();
    searchController = controller;
    const results = one('#ps-suggestions');
    const url = new URL(config.predictiveUrl, location.origin);
    url.search = new URLSearchParams({
      q: query, 'resources[type]': 'product', 'resources[limit]': '5', section_id: 'predictive-search'
    });
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error();
      const suggestions = one('[data-suggestions]', parse(await response.text()));
      if (!suggestions) throw new Error();
      if (!controller.signal.aborted) results.replaceChildren(suggestions);
    } catch {
      if (!controller.signal.aborted) results.textContent = 'Suggestions unavailable. Press Search to see results.';
    } finally {
      if (!controller.signal.aborted) results.removeAttribute('aria-busy');
    }
  }

  document.addEventListener('input', event => {
    if (!event.target.matches('[data-predictive] input')) return;
    cancelSearch();
    const query = event.target.value.trim();
    if (!query) return;
    one('#ps-suggestions').setAttribute('aria-busy', 'true');
    searchTimer = setTimeout(() => suggest(query), 200);
  });

  document.addEventListener('keydown', event => {
    const form = event.target.closest('[data-predictive]');
    if (!form || !['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    const choices = all('input, a', form);
    if (choices.length < 2) return;
    event.preventDefault();
    const delta = event.key === 'ArrowDown' ? 1 : -1;
    choices[(choices.indexOf(event.target) + delta + choices.length) % choices.length].focus();
  });

  // Keep real next-page links available if auto-loading fails or is disabled.
  function initPagination() {
    const section = one('[data-auto-page]');
    const next = section && one('[rel="next"]', section);
    if (!next || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const grid = one('[data-products]', section);
      grid.setAttribute('aria-busy', 'true');
      try {
        const response = await fetch(next.href);
        if (!response.ok) throw new Error();
        const page = parse(await response.text());
        const items = all('[data-products] > .ps-card', page);
        const pagination = one('.ps-pagination', page);
        if (!pagination || !items.length) throw new Error();
        grid.append(...items);
        one('.ps-pagination', section).replaceWith(pagination);
        renderWishlist();
        initPagination();
      } catch {
        announce('Use the next page link to see more products.');
      } finally {
        grid.removeAttribute('aria-busy');
      }
    });
    observer.observe(next);
  }

  function selectMedia(control) {
    const gallery = control.closest('.ps-gallery');
    const thumbs = all('[data-thumb]', gallery);
    const current = thumbs.findIndex(button => button.getAttribute('aria-pressed') === 'true');
    const next = control.dataset.step
      ? thumbs[(current + Number(control.dataset.step) + thumbs.length) % thumbs.length]
      : control;
    for (const thumb of thumbs) thumb.setAttribute('aria-pressed', String(thumb === next));
    for (const slide of all('[data-slide]', gallery)) {
      slide.hidden = slide.dataset.slide !== next.dataset.thumb;
      if (slide.hidden) {
        one('video', slide)?.pause();
        const iframe = one('iframe', slide);
        if (iframe?.hasAttribute('src')) iframe.src = iframe.src;
      }
    }
    next.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  let stickyObserver;
  function observePurchase() {
    stickyObserver?.disconnect();
    const bar = one('.ps-sticky');
    if (!bar || !('IntersectionObserver' in window)) return;
    stickyObserver = new IntersectionObserver(([entry]) => {
      bar.hidden = entry.isIntersecting || entry.boundingClientRect.top > 0;
    }, { rootMargin: '-110px 0px 0px 0px' });
    stickyObserver.observe(one('[data-pdp] button[type="submit"]'));
  }

  // Resolve the whole option combination on Shopify instead of serializing
  // a limited variant array. Never submit the previous ID while resolving.
  let optionRequest;
  async function selectVariant(select) {
    const pdp = select.closest('[data-pdp]');
    const product = select.selectedOptions[0].dataset.productUrl || pdp.dataset.product;
    const url = new URL(product, location.origin);
    if (url.origin !== location.origin) return;
    url.searchParams.delete('variant');
    url.searchParams.set('option_values', all('[data-option]', pdp).map(option => option.value).join(','));
    if (url.pathname !== location.pathname && product !== pdp.dataset.product) {
      location.assign(url);
      return;
    }
    optionRequest?.abort();
    const controller = new AbortController();
    optionRequest = controller;
    pdp.setAttribute('aria-busy', 'true');
    const form = one('[data-add]', pdp);
    one('[name="id"]', form).disabled = true;
    for (const button of all('[type="submit"]', pdp)) button.disabled = true;
    const endpoint = new URL(url);
    endpoint.searchParams.set('section_id', pdp.dataset.section);
    try {
      const response = await fetch(endpoint, { signal: controller.signal });
      if (!response.ok) throw new Error();
      const updated = one('[data-pdp]', parse(await response.text()));
      if (controller.signal.aborted) return;
      if (!updated || updated.dataset.section !== pdp.dataset.section) throw new Error();
      const quantity = one('[name="quantity"]', form);
      const newQuantity = one('[name="quantity"]', updated);
      if (quantity && newQuantity) {
        newQuantity.value = quantity.value;
        if (!newQuantity.validity.valid) newQuantity.value = newQuantity.defaultValue;
      }
      const focused = document.activeElement?.dataset.option;
      pdp.replaceWith(updated);
      if (updated.dataset.variant) {
        url.searchParams.delete('option_values');
        url.searchParams.set('variant', updated.dataset.variant);
      }
      history.replaceState(history.state, '', location.pathname + url.search + location.hash);
      renderWishlist();
      observePurchase();
      if (focused) one('[data-option="' + focused + '"]', updated)?.focus({ preventScroll: true });
      announce(one('.ps-price', updated).textContent.trim() + ' · ' + one('[type="submit"]', updated).textContent.trim());
    } catch {
      if (controller.signal.aborted) return;
      pdp.removeAttribute('aria-busy');
      const retry = document.createElement('a');
      retry.href = url;
      retry.className = 'link';
      retry.textContent = 'Reload this selection';
      one('[data-retry]', pdp)?.remove();
      retry.dataset.retry = '';
      form.append(retry);
      announce('Could not verify this selection. Try again or reload.');
    }
  }

  let cartBusy = false;
  const cart = () => one('#ps-cart');

  async function refreshCart(html) {
    let body = html && one('[data-cart-body]', parse(html));
    if (!body) {
      const url = new URL(config.cartUrl, location.origin);
      url.searchParams.set('section_id', 'cart-drawer');
      const response = await fetch(url, { cache: 'no-store' });
      if (response.ok) body = one('[data-cart-body]', parse(await response.text()));
    }
    if (!body) throw new Error();
    one('[data-cart-body]', cart()).replaceWith(body);
    all('[data-cart-count]').forEach(badge => {
      badge.hidden = body.dataset.count === '0';
      badge.textContent = body.dataset.count;
      badge.closest('a').setAttribute('aria-label', cart().getAttribute('aria-label') + ' (' + body.dataset.count + ')');
    });
  }

  async function updateCart({ form, line, quantity, trigger }) {
    if (cartBusy) return;
    cartBusy = true;
    const source = form || line;
    const context = { sections: 'cart-drawer', sections_url: location.pathname + location.search };
    const options = { method: 'POST', headers: { Accept: 'application/json' } };
    const lineIndex = line && all('[data-line]', cart()).indexOf(line);
    if (form) {
      const data = new FormData(form);
      const choice = one('select[name="id"]', form)?.selectedOptions[0];
      if (choice) data.set('quantity', choice.dataset.min || '1');
      for (const [key, value] of Object.entries(context)) data.set(key, value);
      options.body = data;
    } else {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify({ id: line.dataset.line, quantity, ...context });
    }
    source.setAttribute('aria-busy', 'true');
    cart().setAttribute('aria-busy', 'true');
    let confirmed = false;
    try {
      const endpoint = (form ? config.addUrl : config.changeUrl) + '.js';
      const response = await fetch(endpoint, options);
      const result = await response.json();
      if (!response.ok || result.status >= 400 || result.errors) {
        const error = typeof result.description === 'string' ? result.description : 'Could not update the cart. Check the quantity and try again.';
        if (line) {
          await refreshCart(result.sections?.['cart-drawer']);
          if (cart().open) one('[data-close]', cart()).focus({ preventScroll: true });
        }
        announce(error);
        return;
      }
      confirmed = true;
      await refreshCart(result.sections?.['cart-drawer']);
      if (one('[data-cart-page]')) {
        location.reload();
        return;
      }
      if (form) {
        const quick = form.closest('#ps-quick');
        const opener = quick ? one('[data-open="ps-cart"]') : trigger;
        if (!quick || quick.open) openPanel(cart(), opener);
      } else if (cart().open) {
        const replacement = all('[data-line]', cart())[lineIndex];
        const selector = trigger.dataset.change ? '[data-change="' + trigger.dataset.change + '"]' : 'input';
        (replacement?.querySelector(selector) || one('[data-close]', cart())).focus({ preventScroll: true });
      }
      announce(form ? 'Added to cart' : quantity === 0 ? 'Item removed' : 'Cart updated');
    } catch {
      if (confirmed) {
        location.assign(config.cartUrl);
        return;
      }
      if (line) one('input', line).value = one('input', line).defaultValue;
      announce('Cart update could not be confirmed. Check your cart before trying again.');
    } finally {
      cartBusy = false;
      source.removeAttribute('aria-busy');
      cart().removeAttribute('aria-busy');
    }
  }

  function changeLine(trigger) {
    const line = trigger.closest('[data-line]');
    const input = one('input', line);
    if (cartBusy) return;
    const step = trigger.dataset.change;
    if (step === '1') input.stepUp();
    if (step === '-1') input.stepDown();
    if (step !== '0' && !input.reportValidity()) return;
    if (line.closest('[data-cart-page]')) {
      if (step === '0') location.assign(trigger.href);
      // The cart page posts all quantities together via its native update button.
      return;
    }
    const quantity = step === '0' ? 0 : input.valueAsNumber;
    if (quantity !== Number(input.defaultValue)) updateCart({ line, quantity, trigger });
  }

  document.addEventListener('submit', event => {
    if (event.defaultPrevented) return;
    const form = event.target;
    if (form.matches('.ps-cart-form') && cartBusy) event.preventDefault();
    if (!form.matches('[data-add]')) return;
    event.preventDefault();
    const id = one('[name="id"]', form);
    if (id.disabled || !/^\d+$/.test(id.value) || one('button[type="submit"]:disabled', form)) return;
    updateCart({ form, trigger: event.submitter });
  });

  document.addEventListener('change', event => {
    const input = event.target;
    if (input.matches('[data-option]')) selectVariant(input);
    if (input.matches('#ps-cart [data-line] input')) changeLine(input);
  });

  async function share(button) {
    try {
      if (button.hasAttribute('data-share') && navigator.share) {
        await navigator.share({ title: document.title, url: location.href });
      } else {
        await navigator.clipboard.writeText(location.href);
        announce('Product link copied');
      }
    } catch (error) {
      if (error.name !== 'AbortError') announce('Copy the link from the address bar to share this product.');
    }
  }

  document.addEventListener('click', event => {
    closeMenus(event.target);
    if (event.target.matches('dialog')) {
      const rect = event.target.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
        event.target.close();
      }
    }
    const button = event.target.closest('button, a');
    if (!button || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (button.dataset.open && window.HTMLDialogElement) {
      const dialog = document.getElementById(button.dataset.open);
      if (!dialog) return;
      event.preventDefault();
      openPanel(dialog, button);
    } else if (button.matches('[data-close]')) {
      button.closest('dialog').close();
    } else if (button.matches('[data-save], [data-remove-saved]')) {
      toggleSaved(button);
    } else if (button.matches('[data-quick]')) {
      const template = one('template', button.closest('.ps-card'));
      one('[data-quick-body]').replaceChildren(template.content.cloneNode(true));
      openPanel(one('#ps-quick'), button);
      one('#ps-quick select').focus();
    } else if (button.matches('[data-change]')) {
      event.preventDefault();
      changeLine(button);
    } else if (button.matches('[data-share], [data-copy]')) {
      share(button);
    } else if (button.matches('[data-thumb], [data-step]')) {
      selectMedia(button);
    } else if (button.matches('[data-zoom]') && window.HTMLDialogElement) {
      event.preventDefault();
      const image = new Image();
      image.src = button.href;
      image.alt = one('img', button).alt;
      one('[data-enlarged]').replaceChildren(image);
      openPanel(one('.ps-zoom'), button);
    }
  });

  function init() {
    renderWishlist();
    initRecent();
    observePurchase();
    initPagination();
  }
  init();
  document.addEventListener('shopify:section:load', init);
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    saved = read(wishlistKey);
    renderWishlist();
    if (one('[data-cart-page]')) location.reload();
    else refreshCart().catch(() => announce('Open your cart page to check the latest items.'));
  });
})();
