import { useRef, type TouchEvent } from "react";

interface UseSwipeOptions {
  disabled: boolean;
  onSwipeRight: () => void;
  onSwipeLeft: () => void;
}

/** Handle horizontal touch swipe gestures on cards without blocking vertical scroll. */
export function useSwipe({
  disabled,
  onSwipeRight,
  onSwipeLeft,
}: UseSwipeOptions) {
  const startX = useRef(0);
  const startY = useRef(0);
  const deltaX = useRef(0);
  const active = useRef(false);

  const onTouchStart = (ev: TouchEvent<HTMLElement>) => {
    if (disabled) return;
    if ((ev.target as HTMLElement).closest("button")) return;
    startX.current = ev.touches[0].clientX;
    startY.current = ev.touches[0].clientY;
    deltaX.current = 0;
    active.current = true;
  };

  const onTouchMove = (ev: TouchEvent<HTMLElement>) => {
    if (!active.current) return;
    const dx = ev.touches[0].clientX - startX.current;
    const dy = ev.touches[0].clientY - startY.current;
    if (Math.abs(dy) > Math.abs(dx)) return;
    deltaX.current = dx;
    const el = ev.currentTarget;
    el.style.transform = `translateX(${dx}px)`;
    el.style.background = dx > 0 ? "#ffd93d" : "#8ce99a";
  };

  const onTouchEnd = (ev: TouchEvent<HTMLElement>) => {
    if (!active.current) return;
    active.current = false;
    const el = ev.currentTarget;
    el.style.transform = "";
    el.style.background = "";
    const dx = deltaX.current;
    deltaX.current = 0;
    if (dx > 90) onSwipeRight();
    else if (dx < -90) onSwipeLeft();
  };

  return { onTouchStart, onTouchMove, onTouchEnd };
}
