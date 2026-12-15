import { ACCENT_PALETTE } from "./types";

/** Launch a small neobrutalist confetti burst from an anchor element. */
export function burstConfetti(el: HTMLElement | null): void {
  if (!el) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const rect = el.getBoundingClientRect();
  for (let n = 0; n < 12; n++) {
    const dot = document.createElement("i");
    const angle = Math.random() * 6.28;
    const dist = 40 + Math.random() * 50;
    dot.className = "cf";
    dot.style.left = `${rect.left + rect.width / 2}px`;
    dot.style.top = `${rect.top}px`;
    dot.style.background = ACCENT_PALETTE[n % ACCENT_PALETTE.length];
    dot.style.setProperty("--x", `${Math.cos(angle) * dist}px`);
    dot.style.setProperty("--y", `${Math.sin(angle) * dist - 30}px`);
    dot.style.setProperty("--r", `${Math.random() * 360}deg`);
    document.body.append(dot);
    window.setTimeout(() => dot.remove(), 750);
  }

  el.classList.remove("ok");
  void el.offsetWidth;
  el.classList.add("ok");
}
