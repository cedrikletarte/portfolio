/**
 * The site's small interface script: the Copy button of the Contact section. Every page works
 * without it.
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

setUpCopy();
