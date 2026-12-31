import { DEEP_FLOWS } from './deep.js';
import { HIP_FLOWS } from './hip.js';
import { RUN_FLOWS } from './run.js';
import { UPPER_FLOWS } from './upper.js';

/**
 * A movement of a flow.
 * @typedef {object} FlowMove
 * @property {string} name
 * @property {string} dose "5 reps each side"
 * @property {string} [how] left out where the book teaches it: load-flows.js fills it in from the book's page
 * @property {boolean} [isQuick] one of the three movements of the quick flow
 */
/**
 * A mobility flow. It has `moves`, or `steps` when it is one linked movement.
 * @typedef {object} Flow
 * @property {'Hip'|'Upper'|'Run'|'Deep'} kind
 * @property {number} n its number within its kind, from 1
 * @property {string} sub what sets it apart: "Floor"
 * @property {string} [note] a line on top
 * @property {string} [quickNote] the same for the quick flow
 * @property {FlowMove[]} [moves]
 * @property {string[]} [steps]
 */

/** Every flow. @type {Flow[]} */
export const FLOWS = [...UPPER_FLOWS, ...HIP_FLOWS, ...RUN_FLOWS, ...DEEP_FLOWS];

/** The kinds, in the order the app lists them. */
export const FLOW_KINDS = ['Hip', 'Upper', 'Run', 'Deep'];

export const REAR_DELT = 'Chest-Supported Rear Delt Fly';

/** "Hip Flow 2" */
export const flowName = flow => `${flow.kind} Flow ${flow.n}`;

/** @param {string} kind @param {number|string} number @returns {Flow|undefined} */
export const flowOf = (kind, number) =>
  FLOWS.find(flow => flow.kind === kind && flow.n === +number);

/** Where a flow is in TY.flows. Without a number: the list of that kind to pick from. */
export const flowIndex = (kind, number) =>
  TY.flows.findIndex(flow => flow.kind === kind && (number ? flow.n === +number : flow.pick));
