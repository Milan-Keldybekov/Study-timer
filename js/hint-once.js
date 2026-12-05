// =========================================================
// Runs in the <head> of the start page.
// The "Grab the hilt and draw the sword" hint is shown only the
// first time you open the site. We leave a note the first time;
// on every later visit (coming back, reloading) the note is there,
// so the page gets the "hint-seen" class and the CSS hides the hint.
// The note lasts until the browser tab is closed, so opening the
// site fresh in a new tab shows the hint once again.
// =========================================================
if (sessionStorage.getItem('hintShown') === '1') {
  document.documentElement.classList.add('hint-seen');
} else {
  sessionStorage.setItem('hintShown', '1');
}
