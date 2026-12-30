import { BLANK } from './defaults.js';

export let S = BLANK();

export function setState(next) {
  S = next;
}
