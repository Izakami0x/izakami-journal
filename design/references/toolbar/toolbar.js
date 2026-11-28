(function () {
  var bar = document.getElementById('toolbar');
  var pages = Array.prototype.slice.call(bar.querySelectorAll('[data-page]'));
  var flashTimer;

  function setActive(page) {
    pages.forEach(function (btn) {
      var on = btn.dataset.page === page;
      btn.classList.toggle('is-active', on);
      if (on) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
  }

  function go(page) {
    setActive(page);
    // "flash" mode: show the label for a moment after switching
    var active = bar.querySelector('.is-active');
    clearTimeout(flashTimer);
    pages.forEach(function (b) { b.classList.remove('is-flashing'); });
    if (active) {
      active.classList.add('is-flashing');
      flashTimer = setTimeout(function () { active.classList.remove('is-flashing'); }, 1800);
    }
    document.dispatchEvent(new CustomEvent('toolbar:navigate', { detail: { page: page } }));
  }

  function add() {
    document.dispatchEvent(new CustomEvent('toolbar:add'));
  }

  pages.forEach(function (btn) {
    btn.addEventListener('click', function () { go(btn.dataset.page); });
  });
  bar.querySelector('[data-action="add"]').addEventListener('click', add);

  // Keyboard shortcuts: N = add, 1 to 5 = pages. Ignored while typing.
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    if (e.target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
    if (e.key === 'n' || e.key === 'N') { e.preventDefault(); add(); return; }
    var i = parseInt(e.key, 10);
    if (i >= 1 && i <= pages.length) go(pages[i - 1].dataset.page);
  });

  // Call this from your own router when the page changes some other way
  window.IzakamiToolbar = { setActive: setActive };
})();
