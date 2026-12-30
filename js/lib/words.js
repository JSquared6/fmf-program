/** A count with its word: "1 lift", "3 lifts". */
export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
