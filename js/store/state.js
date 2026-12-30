import { BLANK } from './defaults.js';

export let state = BLANK();

export function setState(next) {
  state = next;
}
