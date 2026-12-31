import { DRAWINGS } from './drawings.js';
import { svg } from './elements.js';

/** Turns a drawing's lists into SVG elements. */
const toElements = shapes =>
  shapes.map(([tag, attributes, ...inside]) => svg(tag, attributes, ...toElements(inside)));

/** The shapes of a drawing, to put in a larger one. @param {string} name in drawings.js */
export const shapesOf = name => toElements(DRAWINGS[name].g);

/** A drawing by itself. */
export const drawing = (name, attributes) =>
  svg('svg', { viewBox: DRAWINGS[name].v, 'aria-hidden': 'true', ...attributes }, shapesOf(name));
