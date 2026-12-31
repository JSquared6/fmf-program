/* Builds the page from elements and text, never from strings of HTML. */

/** The element with an id. @returns {any} */
export const byId = id => document.getElementById(id);

/** Sets the attributes of an element and adds what goes inside. Empty things (null, '', undefined) are left out. */
function fill(element, attributes, inside) {
  for (const [name, value] of Object.entries(attributes || {})) element.setAttribute(name, value);
  element.append(...inside.flat().filter(item => item || item === 0));
  return element;
}

/** An HTML element: html('p', { class: 'soft' }, 'Some text', anotherElement). */
export const html = (tag, attributes, ...inside) =>
  fill(document.createElement(tag), attributes, inside);

/** The same for the parts of a drawing. */
export const svg = (tag, attributes, ...inside) =>
  fill(document.createElementNS('http://www.w3.org/2000/svg', tag), attributes, inside);
