// Tapping a number selects all of it, so the next digits replace it (v1.20.0). The tap itself puts the cursor back in, so it selects once more
// after the click. A second tap in the same box places the cursor as usual.
document.addEventListener('focusin', e => {
  const i = e.target;
  if (!i.matches('input[inputmode="decimal"], input[inputmode="numeric"]')) return;
  i.dataset.was = i.value;
  if (!i.value) return;
  try {
    i.select();
  } catch (x) {}
  i.addEventListener(
    'click',
    () => {
      try {
        i.select();
      } catch (x) {}
    },
    { once: true },
  );
});

document.addEventListener('focusout', e => {
  if (e.target.dataset) delete e.target.dataset.was;
});

// When the number pad opens, scroll the active set row to the middle of what's left of the screen.
export function keepInView(e) {
  if (!e.target.matches('input, textarea')) return;
  document.body.classList.add('typing');
  const el = e.target.closest('.set, .tres') || e.target;
  setTimeout(() => {
    if (typeof el.scrollIntoView !== 'function' || !el.isConnected) return;
    try {
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    } catch (x) {
      try {
        el.scrollIntoView();
      } catch (y) {}
    }
  }, 300);
}

document.addEventListener('focusout', () =>
  setTimeout(() => {
    if (!document.activeElement || !document.activeElement.matches('input, textarea, select'))
      document.body.classList.remove('typing');
  }, 50),
);
