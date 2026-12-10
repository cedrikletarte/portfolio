/**
 * The site's small interface script: the Copy button of the Contact section, the phone menu and
 * the phone header that hides while scrolling down. Every page works without it.
 */

function setUpCopy() {
  const button = document.querySelector<HTMLButtonElement>('[data-copy]');
  const status = document.querySelector<HTMLElement>('[data-copy-status]');
  if (!button || !status || !navigator.clipboard) return;
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy ?? '');
    } catch {
      return;
    }
    // Emptied first, so a second copy is announced again
    status.textContent = '';
    requestAnimationFrame(() => {
      status.textContent = status.dataset.message ?? '';
    });
  });
}

function setUpMenu() {
  const open = document.querySelector<HTMLButtonElement>('[data-menu-open]');
  const menu = document.querySelector<HTMLDialogElement>('[data-menu]');
  if (!open || !menu || typeof menu.showModal !== 'function') return;
  open.hidden = false;
  open.setAttribute('aria-expanded', 'false');
  // A modal dialog makes the rest of the page inert (the focus trap) and closes on Escape
  open.addEventListener('click', () => {
    menu.showModal();
    open.setAttribute('aria-expanded', 'true');
  });
  menu.addEventListener('close', () => {
    open.setAttribute('aria-expanded', 'false');
    open.focus();
  });
  menu.querySelector('[data-menu-close]')?.addEventListener('click', () => menu.close());
  // Following a link (a home section) closes the sheet
  menu.addEventListener('click', (event) => {
    if ((event.target as Element).closest('a')) menu.close();
  });
}

function setUpHideOnScroll() {
  const header = document.querySelector<HTMLElement>('[data-site-header]');
  if (!header) return;
  let last = window.scrollY;
  let ticking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        // Hidden only past the header's own height; any scroll up brings it back
        if (Math.abs(y - last) > 4) header.classList.toggle('is-hidden', y > last && y > 56);
        last = y;
        ticking = false;
      });
    },
    { passive: true },
  );
}

setUpCopy();
setUpMenu();
setUpHideOnScroll();
