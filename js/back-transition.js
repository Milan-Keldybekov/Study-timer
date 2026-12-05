// =========================================================
// "Go back" transition (blue page).
// Pressing the Back button lets the start page's dark background
// slide down from the top like a curtain. When it covers the screen
// we open the start page, which then slides the sword in from the left
// (it knows to do that because of the "fromBack" note we leave here).
// =========================================================
(() => {
  const back = document.querySelector('.back-button');
  if (!back) return;

  let curtain = null;

  back.addEventListener('click', (event) => {
    event.preventDefault();                  // don't jump to the page straight away
    if (curtain) return;                     // already going

    // fade the music out while the curtain comes down
    if (typeof BlueMusic !== 'undefined') BlueMusic.fadeOut(450);

    curtain = document.createElement('div');
    curtain.className = 'back-curtain';
    document.body.appendChild(curtain);

    curtain.addEventListener('animationend', () => {
      sessionStorage.setItem('fromBack', '1');
      window.location.href = back.href;
    });
  });

  // If you come back here with the browser's own Back arrow, the page may be
  // restored exactly as it was left — so take the curtain away again.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && curtain) {
      curtain.remove();
      curtain = null;
    }
  });
})();
