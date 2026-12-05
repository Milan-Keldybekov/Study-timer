// =========================================================
// Runs in the <head> of the start page. If we just came from the
// Back button (the other page left a "fromBack" note), mark the page
// so the CSS slides the sword in from the left. The note is deleted
// straight away, so reloading the page won't replay it.
// =========================================================
if (sessionStorage.getItem('fromBack') === '1') {
  sessionStorage.removeItem('fromBack');
  document.documentElement.classList.add('arrive-back');
}
