/**
 * Joins non-empty conditional CSS class names cleanly.
 */
export const cn = (...classes) => classes.filter(Boolean).join(" ");
