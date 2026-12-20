"use client";

import { useEffect } from "react";
import styles from "./picker.module.css";

export function Picker({ id, className = "", ...props }: Omit<React.ComponentPropsWithRef<"div">, "id" | "popover"> & { id: string }) {
  useEffect(() => {
    let cleanupClick: (() => void) | undefined;

    function dismiss(event: PointerEvent) {
      const panel = document.getElementById(id);
      if (!panel?.matches(":popover-open")) return;
      const bounds = panel.getBoundingClientRect();
      const inside = event.composedPath().includes(panel)
        && event.clientX >= bounds.left && event.clientX <= bounds.right
        && event.clientY >= bounds.top && event.clientY <= bounds.bottom;
      if (inside) return;

      event.preventDefault();
      event.stopImmediatePropagation();
      panel.hidePopover();

      cleanupClick?.();
      const swallow = (click: MouseEvent) => {
        click.preventDefault();
        click.stopImmediatePropagation();
        cleanupClick?.();
      };
      let timer: number | undefined;
      const swallowUp = (up: PointerEvent) => {
        if (up.pointerId !== event.pointerId) return;
        up.preventDefault();
        up.stopImmediatePropagation();
        timer = window.setTimeout(() => cleanupClick?.(), 1000);
      };
      const cancel = (cancelled: PointerEvent) => {
        if (cancelled.pointerId === event.pointerId) cleanupClick?.();
      };
      cleanupClick = () => {
        window.clearTimeout(timer);
        document.removeEventListener("click", swallow, true);
        document.removeEventListener("pointerup", swallowUp, true);
        document.removeEventListener("pointercancel", cancel, true);
        cleanupClick = undefined;
      };
      document.addEventListener("click", swallow, true);
      document.addEventListener("pointerup", swallowUp, true);
      document.addEventListener("pointercancel", cancel, true);
    }

    document.addEventListener("pointerdown", dismiss, true);
    return () => {
      document.removeEventListener("pointerdown", dismiss, true);
      cleanupClick?.();
    };
  }, [id]);

  return <div id={id} popover="auto" className={`${styles.picker} ${className}`} {...props} />;
}
