"use client";

import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";

export function Swap({ id, children, delay = 0, reduce = false }) {
  const [ghosts, setGhosts] = useState([]);
  const last = useRef({ key: id, node: children });
  const current = useRef(null);
  const shown = useRef(null);
  const ghostEls = useRef(new Map());
  const count = useRef(0);

  useLayoutEffect(() => {
    if (last.current.key === id) {
      last.current.node = children;
      shown.current = current.current;
      return;
    }
    const prev = shown.current;
    const inline = prev?.style.opacity;
    const opacity = inline ? Number(inline) : 1;
    const y = prev ? Number(gsap.getProperty(prev, "y")) || 0 : 0;
    if (prev) gsap.killTweensOf(prev);
    const gone = {
      key: `${last.current.key}~${count.current++}`,
      node: last.current.node,
      opacity,
      y,
    };
    last.current = { key: id, node: children };
    shown.current = current.current;
    setGhosts((list) => [...list, gone]);
    const el = current.current;
    if (el) {
      gsap.killTweensOf(el);
      if (reduce) {
        gsap.fromTo(el, { opacity: 0, y: 0 }, { opacity: 1, duration: 0.2, delay });
      } else {
        gsap.fromTo(
          el,
          { y: 7, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.28, delay: 0.1 + delay, ease: "power3.out" },
        );
      }
    }
  });

  useLayoutEffect(() => {
    for (const g of ghosts) {
      const el = ghostEls.current.get(g.key);
      if (!el || el.dataset.leaving) continue;
      el.dataset.leaving = "1";
      gsap.fromTo(
        el,
        { opacity: g.opacity, y: g.y },
        {
          y: reduce ? g.y : g.y - 6,
          opacity: 0,
          duration: reduce ? 0.15 : 0.13,
          ease: "power2.in",
          onComplete: () =>
            setGhosts((list) => list.filter((x) => x.key !== g.key)),
        },
      );
    }
  }, [ghosts, reduce]);

  return (
    <span className="tf-swap">
      {ghosts.map((g) => (
        <span
          key={g.key}
          className="tf-swap__item"
          aria-hidden="true"
          ref={(el) => {
            if (el) ghostEls.current.set(g.key, el);
            else ghostEls.current.delete(g.key);
          }}
        >
          {g.node}
        </span>
      ))}
      <span key={id} ref={current} className="tf-swap__item">
        {children}
      </span>
    </span>
  );
}
