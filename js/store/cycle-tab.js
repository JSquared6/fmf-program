/** The cycle whose tab is open on the Train screen, or null for the one the user is in. */
export let trainTrack = null;

/** Opens another cycle's tab. The screen still has to be drawn again. */
export function setTrainTrack(key) {
  trainTrack = key;
}
