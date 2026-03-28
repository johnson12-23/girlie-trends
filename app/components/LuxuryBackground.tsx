"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

type ItemType = "handbag" | "heels" | "sunglasses" | "shopping-bag" | "lipstick" | "perfume";

type FloatingItem = {
  type: ItemType;
  top: string;
  left: string;
  size: number;
  depth: number;
  blur?: boolean;
  mobile: boolean;
  duration: string;
  delay: string;
  opacity: number;
};

const floatingItems: FloatingItem[] = [
  {
    type: "handbag",
    top: "16%",
    left: "8%",
    size: 112,
    depth: -36,
    blur: true,
    mobile: false,
    duration: "11s",
    delay: "0s",
    opacity: 0.34,
  },
  {
    type: "heels",
    top: "24%",
    left: "74%",
    size: 104,
    depth: -58,
    mobile: true,
    duration: "12s",
    delay: "0.8s",
    opacity: 0.4,
  },
  {
    type: "sunglasses",
    top: "50%",
    left: "14%",
    size: 116,
    depth: 50,
    mobile: false,
    duration: "13s",
    delay: "1.4s",
    opacity: 0.32,
  },
  {
    type: "shopping-bag",
    top: "60%",
    left: "78%",
    size: 108,
    depth: 64,
    blur: true,
    mobile: true,
    duration: "12.5s",
    delay: "0.4s",
    opacity: 0.3,
  },
  {
    type: "lipstick",
    top: "77%",
    left: "34%",
    size: 96,
    depth: 40,
    mobile: true,
    duration: "10.8s",
    delay: "1.2s",
    opacity: 0.44,
  },
  {
    type: "perfume",
    top: "35%",
    left: "46%",
    size: 118,
    depth: -44,
    mobile: true,
    duration: "14s",
    delay: "0.2s",
    opacity: 0.3,
  },
];

function FashionIcon({ type }: { type: ItemType }) {
  const stroke = "#b88f50";
  const fill = "#fff7f3";

  if (type === "handbag") {
    return (
      <svg viewBox="0 0 100 100" className="luxury-svg" aria-hidden="true">
        <rect x="16" y="36" width="68" height="44" rx="12" fill={fill} stroke={stroke} strokeWidth="3" />
        <path d="M34 38c0-11 5-17 16-17s16 6 16 17" fill="none" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (type === "heels") {
    return (
      <svg viewBox="0 0 100 100" className="luxury-svg" aria-hidden="true">
        <path d="M22 62h36c9 0 19-8 25-16l-9-4c-5 6-11 9-18 9H36l-5-12h-9z" fill={fill} stroke={stroke} strokeWidth="3" strokeLinejoin="round" />
        <rect x="70" y="62" width="8" height="16" rx="3" fill={stroke} />
      </svg>
    );
  }

  if (type === "sunglasses") {
    return (
      <svg viewBox="0 0 100 100" className="luxury-svg" aria-hidden="true">
        <rect x="14" y="40" width="28" height="20" rx="9" fill={fill} stroke={stroke} strokeWidth="3" />
        <rect x="58" y="40" width="28" height="20" rx="9" fill={fill} stroke={stroke} strokeWidth="3" />
        <path d="M42 49h16" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (type === "shopping-bag") {
    return (
      <svg viewBox="0 0 100 100" className="luxury-svg" aria-hidden="true">
        <rect x="22" y="28" width="56" height="52" rx="8" fill={fill} stroke={stroke} strokeWidth="3" />
        <path d="M36 35c0-8 4-12 14-12s14 4 14 12" fill="none" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (type === "lipstick") {
    return (
      <svg viewBox="0 0 100 100" className="luxury-svg" aria-hidden="true">
        <rect x="38" y="22" width="24" height="22" rx="4" fill="#f7b3ba" stroke={stroke} strokeWidth="3" />
        <rect x="34" y="44" width="32" height="18" rx="4" fill={fill} stroke={stroke} strokeWidth="3" />
        <rect x="30" y="62" width="40" height="16" rx="4" fill="#f1d7bb" stroke={stroke} strokeWidth="3" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 100 100" className="luxury-svg" aria-hidden="true">
      <rect x="24" y="32" width="52" height="44" rx="10" fill={fill} stroke={stroke} strokeWidth="3" />
      <rect x="40" y="20" width="20" height="12" rx="3" fill="#f1d7bb" stroke={stroke} strokeWidth="3" />
      <circle cx="50" cy="54" r="8" fill="#ffe9e5" stroke={stroke} strokeWidth="3" />
    </svg>
  );
}

export default function LuxuryBackground() {
  const reduceMotion = useReducedMotion();
  const [scrollPosition, setScrollPosition] = useState(0);

  useEffect(() => {
    let animationFrame = 0;

    const handleScroll = () => {
      if (animationFrame) {
        return;
      }

      animationFrame = window.requestAnimationFrame(() => {
        setScrollPosition(window.scrollY);
        animationFrame = 0;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (animationFrame) {
        window.cancelAnimationFrame(animationFrame);
      }
    };
  }, []);

  return (
    <div className="luxury-bg" aria-hidden="true">
      <div className="luxury-vignette" />
      <div className="luxury-soft-light luxury-soft-light-a" />
      <div className="luxury-soft-light luxury-soft-light-b" />

      {floatingItems.map((item, index) => {
        const parallaxY = reduceMotion ? 0 : (scrollPosition / 2000) * item.depth;
        const topPosition = reduceMotion ? item.top : `calc(${item.top} + ${parallaxY}px)`;

        return (
          <motion.div
            key={`${item.type}-${index}`}
            className={`luxury-float-item ${item.blur ? "luxury-blur-item" : ""} ${item.mobile ? "" : "hidden md:flex"}`}
            style={{
              top: topPosition,
              left: item.left,
              width: item.size,
              height: item.size,
              opacity: item.opacity,
              animationDuration: reduceMotion ? "0s" : item.duration,
              animationDelay: reduceMotion ? "0s" : item.delay,
            }}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: item.opacity, scale: 1 }}
            transition={{ duration: 1.3, delay: 0.15 * index }}
          >
            <div className="luxury-item-glow" />
            <div className="luxury-item-shell">
              <FashionIcon type={item.type} />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
