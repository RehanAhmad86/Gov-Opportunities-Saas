/**
 * Smoothly scrolls back to the top of the viewport after a pagination action,
 * falling back to instant scroll when the user prefers reduced motion.
 */
export function scrollToPageTop(): void {
  if (typeof window === "undefined") return;
  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({
    top: 0,
    behavior: prefersReducedMotion ? "auto" : "smooth",
  });
}
