"use client";

import { useEffect, useId, useRef } from "react";
import styles from "./landing.module.css";

/**
 * A large headline that ripples like type seen through water where the pointer
 * crosses it, then settles back to crisp type within about a second. One SVG
 * filter, put on the headline only while the ripple lives. Ported from the
 * taste skill's liquid-type moment. Touch screens, reduced motion and no
 * script: plain type. The filter is set through the CSSOM, which the strict
 * Content-Security-Policy allows.
 */
export function LiquidType({ children, id }: { children: React.ReactNode; id?: string }) {
  const filterId = `lt-${useId().replace(/[^a-zA-Z0-9-]/g, "")}`;
  const headRef = useRef<HTMLHeadingElement>(null);
  const turbRef = useRef<SVGFETurbulenceElement>(null);
  const dispRef = useRef<SVGFEDisplacementMapElement>(null);

  useEffect(() => {
    const type = headRef.current;
    const turb = turbRef.current;
    const disp = dispRef.current;
    if (!type || !turb || !disp) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || window.matchMedia("(pointer: coarse)").matches) return;

    let energy = 0;
    let raf = 0;
    let on = false;
    let lastX = 0;
    let lastY = 0;
    let hasLast = false;
    let t0 = 0;
    let px = 0.5;

    const apply = () => {
      const sc = Math.min(44, energy);
      if (sc < 0.6) {
        if (on) {
          type.style.filter = "";
          on = false;
        }
        return false;
      }
      disp.setAttribute("scale", sc.toFixed(1));
      const dx = 0.006 + (px - 0.5) * 0.002;
      const dy = 0.013 + Math.sin(t0 / 700) * 0.003;
      turb.setAttribute("baseFrequency", `${dx.toFixed(4)} ${dy.toFixed(4)}`);
      if (!on) {
        type.style.filter = `url(#${filterId})`;
        on = true;
      }
      return true;
    };
    const tick = (now: number) => {
      raf = 0;
      t0 = now;
      energy *= 0.93;
      if (apply()) raf = requestAnimationFrame(tick);
      else energy = 0;
    };
    const move = (e: PointerEvent) => {
      const r = type.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const inside = x > -r.width * 0.04 && x < r.width * 1.04 && y > -r.height * 0.2 && y < r.height * 1.2;
      if (!inside) {
        hasLast = false;
        return;
      }
      px = Math.min(1, Math.max(0, x / r.width));
      if (hasLast) {
        const v = Math.hypot(e.clientX - lastX, e.clientY - lastY);
        energy = Math.min(44, energy + Math.min(9, v * 0.3) * 0.8);
      }
      lastX = e.clientX;
      lastY = e.clientY;
      hasLast = true;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const leave = () => {
      hasLast = false;
    };
    const host = type.parentElement ?? type;
    host.addEventListener("pointermove", move, { passive: true });
    host.addEventListener("pointerleave", leave);
    return () => {
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      if (raf) cancelAnimationFrame(raf);
      type.style.filter = "";
    };
  }, [filterId]);

  return (
    <>
      <svg className={styles.filterDefs} width="0" height="0" aria-hidden="true" focusable="false">
        <filter id={filterId} x="-5%" y="-20%" width="110%" height="140%" colorInterpolationFilters="sRGB">
          <feTurbulence ref={turbRef} type="fractalNoise" baseFrequency="0.006 0.013" numOctaves={1} seed={7} result="n" />
          <feDisplacementMap ref={dispRef} in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <h2 ref={headRef} id={id} className={styles.liquid} data-moment="liquid-type">
        {children}
      </h2>
    </>
  );
}
