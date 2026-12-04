/**
 * Motion tokens. Mirrors the CSS easing tokens in styles.css (@theme), for Framer Motion.
 *
 * One curve does almost everything: a long expo ease-out, fast to respond and slow to settle,
 * which is what makes the site feel calm rather than bouncy.
 */
export const EASE = [0.16, 1, 0.3, 1] as const; // --ease-out-expo
export const EASE_IN_OUT = [0.83, 0, 0.17, 1] as const; // --ease-in-out-quint

/** Seconds. */
export const DURATION = {
  /** Hover, focus, small state changes. */
  fast: 0.25,
  /** Panels, tabs, step transitions. */
  base: 0.45,
  /** Scroll reveals. */
  slow: 1,
  /** First paint of the hero. */
  cinematic: 1.4,
} as const;

/** Delay between items in a staggered reveal. */
export const STAGGER = 0.06;
