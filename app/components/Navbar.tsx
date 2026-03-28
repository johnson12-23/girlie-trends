"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/cart", label: "Cart" },
  { href: "/orders", label: "Track Your Order" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastScrollY = useRef(0);
  const shouldHideNavbar = pathname.startsWith("/admin") || pathname.startsWith("/edit");

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }

    return pathname.startsWith(href);
  };

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => {
      const currentY = window.scrollY;

      if (currentY < 20) {
        setHidden(false);
      } else if (currentY > lastScrollY.current) {
        setHidden(true);
        setOpen(false);
      } else {
        setHidden(false);
      }

      lastScrollY.current = currentY;
    };

    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  if (shouldHideNavbar) {
    return null;
  }

  return (
    <nav aria-label="Primary" className={`fixed top-0 w-full z-50 px-4 md:px-8 py-3 transition-transform duration-500 ${hidden ? "-translate-y-full" : "translate-y-0"}`}>
      <div className="max-w-7xl mx-auto rounded-full bg-[#f9f7f2]/80 border border-[#c18c72]/20 backdrop-blur-md px-5 md:px-7 py-2.5 flex justify-between items-center shadow-[0_8px_24px_rgba(45,45,45,0.08)]">
        <Link href="/" className="text-lg md:text-xl font-semibold font-playfair tracking-[0.12em] text-[#2d2d2d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c18c72]">
          GIRLIE TRENDS
        </Link>

        <div className="hidden md:flex gap-6 font-poppins text-[0.68rem] uppercase tracking-[0.16em] font-medium text-[#2d2d2d]">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={`rounded-full px-3 py-1.5 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c18c72] ${isActive(link.href) ? "bg-[#c18c72]/15 text-[#a67558] shadow-[inset_0_0_0_1px_rgba(193,140,114,0.35)]" : "hover:text-[#c18c72] hover:bg-[#c18c72]/8"}`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <button
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label="Toggle menu"
          className="md:hidden text-xl text-[#2d2d2d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c18c72]"
        >
          ☰
        </button>
      </div>

      {open && (
        <motion.div
          id="mobile-nav"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 mx-2 rounded-3xl bg-[#f9f7f2]/90 border border-[#c18c72]/25 backdrop-blur-md flex flex-col items-center gap-5 py-5 md:hidden font-poppins text-[#2d2d2d] uppercase text-[0.68rem] tracking-[0.15em]"
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={`rounded-full px-4 py-1.5 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c18c72] ${isActive(link.href) ? "bg-[#c18c72]/15 text-[#a67558] shadow-[inset_0_0_0_1px_rgba(193,140,114,0.35)]" : "hover:text-[#c18c72] hover:bg-[#c18c72]/8"}`}
            >
              {link.label}
            </Link>
          ))}
        </motion.div>
      )}
    </nav>
  );
}
