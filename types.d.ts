/* What the type checker (npm run typecheck) can't see in the code: names that come from the plain scripts index.html loads. */

/** The book, from data.js: every cycle, week, day, page and glossary entry. js/program/prepare.js changes it before use. */
declare const TY: any;

/** js/gate.js */
declare const Gate: { visitor(): boolean; go(): boolean; chose(): void; early(): Promise<void> };

/** vendor/qrcode.js */
declare function qrcode(
  type: number,
  errorCorrection: string,
): { addData(text: string): void; make(): void; createSvgTag(options?: object): string };

interface Window {
  fmfStarted?: boolean;
}

interface Navigator {
  /** iPhone: true in the home screen app */
  standalone?: boolean;
}

/* Events and querySelector() give the app elements it knows the kind of. Without these lines every use would need a cast. */
interface EventTarget {
  closest?(selector: string): any;
  matches?: any;
  click?(): void;
  dataset?: DOMStringMap;
  value?: any;
}
interface Element extends HTMLOrSVGElement, ElementCSSInlineStyle {}

/* Only in Safari */
interface Window {
  webkitAudioContext?: typeof AudioContext;
}
interface Navigator {
  audioSession?: { type: string };
}
