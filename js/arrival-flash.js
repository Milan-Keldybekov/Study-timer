// =========================================================
// Runs in the <head> of the pages opened by the rune buttons.
// The start page leaves a one-time note ("flashbang") right before it
// switches pages. Only if that note is here do we play the white fade —
// and we delete it straight away, so reloading this page won't flash.
// =========================================================
if (sessionStorage.getItem('flashbang') === '1') {
  sessionStorage.removeItem('flashbang');
  document.documentElement.classList.add('arrive-flash');
}
