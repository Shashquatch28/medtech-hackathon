"use client";
/* Small motion primitives shared by the landing page and the app.
   All respect prefers-reduced-motion through framer-motion's useReducedMotion. */
import * as React from "react";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

/** Fade + rise into view once. */
export function Reveal({ children, delay = 0, y = 18, className, as = "div", ...p }: { children: React.ReactNode; delay?: number; y?: number; className?: string; as?: "div" | "section" | "li" } & Omit<HTMLMotionProps<"div">, "children">) {
  const reduce = useReducedMotion();
  const Comp = as === "section" ? motion.section : as === "li" ? motion.li : motion.div;
  return (
    <Comp
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.7, delay, ease: [0.2, 0.8, 0.2, 1] }}
      className={className}
      {...(p as object)}
    >
      {children}
    </Comp>
  );
}

/** Stagger children that use <StaggerItem>. */
export function Stagger({ children, className, gap = 0.08 }: { children: React.ReactNode; className?: string; gap?: number }) {
  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
export function StaggerItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.2, 0.8, 0.2, 1] } } }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Number that counts up when scrolled into view (or when `value` changes). */
export function CountUp({ value, decimals = 0, duration = 1.4, prefix = "", suffix = "", className }: { value: number; decimals?: number; duration?: number; prefix?: string; suffix?: string; className?: string }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => `${prefix}${v.toFixed(decimals)}${suffix}`);
  React.useEffect(() => {
    if (!inView) return;
    if (reduce) { mv.set(value); return; }
    const c = animate(mv, value, { duration, ease: [0.2, 0.8, 0.2, 1] });
    return () => c.stop();
  }, [inView, value, duration, reduce, mv]);
  return <motion.span ref={ref} className={cn("num", className)}>{text}</motion.span>;
}

/** Tracks the cursor and exposes --mx/--my for the .spotlight utilities. */
export function Spotlight({ children, className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  const ref = React.useRef<HTMLDivElement>(null);
  const onMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  return (
    <div ref={ref} onPointerMove={onMove} className={className} {...p}>
      {children}
    </div>
  );
}

/** Infinite horizontal marquee (content duplicated for a seamless loop). */
export function Marquee({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mask-fade-x overflow-hidden", className)}>
      <div className="flex w-max animate-marquee gap-12 hover:[animation-play-state:paused]">
        <div className="flex shrink-0 items-center gap-12">{children}</div>
        <div className="flex shrink-0 items-center gap-12" aria-hidden>{children}</div>
      </div>
    </div>
  );
}
