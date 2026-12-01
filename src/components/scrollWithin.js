/**
 * Scroll `container` (not the page) just enough to show `el`.
 * Element.scrollIntoView would also scroll the window, which makes the page
 * jump around while a trace animates.
 * @param {HTMLElement | null} container
 * @param {HTMLElement | null} el
 * @param {number} [stickyTop] height of a sticky header covering the top of the box
 */
export function scrollWithin(container, el, stickyTop = 0) {
  if (!container || !el) return;
  const box = container.getBoundingClientRect();
  const target = el.getBoundingClientRect();
  const above = target.top - (box.top + stickyTop);
  const below = target.bottom - box.bottom;
  if (above < 0) container.scrollTop += above;
  else if (below > 0) container.scrollTop += below;
}
