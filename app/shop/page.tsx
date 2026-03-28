"use client";

import Link from "next/link";
import { useState } from "react";
import { type CatalogItem, useCart } from "../components/CartProvider";
import Testimonials from "../components/Testimonials";

const featuredProducts: CatalogItem[] = [
  {
    id: "sculpted-satin-dress",
    name: "Sculpted Satin Dress",
    category: "Must-Have",
    size: "M",
    color: "Champagne",
    price: 320,
    image:
      "https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "signature-gold-heels",
    name: "Signature Gold Heels",
    category: "Footwear",
    size: "39",
    color: "Gold",
    price: 280,
    image:
      "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "leather-mini-bag",
    name: "Leather Mini Bag",
    category: "Accessory",
    size: "One Size",
    color: "Tan",
    price: 240,
    image:
      "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "linen-tailored-set",
    name: "Linen Tailored Set",
    category: "Ready-To-Wear",
    size: "L",
    color: "Sand",
    price: 290,
    image:
      "https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&w=900&q=80",
  },
];

const formatCurrency = (amount: number) => `GHS ${amount.toFixed(2)}`;

export default function ShopPage() {
  const { addItem, itemCount } = useCart();
  const [notice, setNotice] = useState<string>("");

  const handleAddItem = (item: CatalogItem) => {
    addItem(item);
    setNotice(`${item.name} added to cart`);

    window.setTimeout(() => {
      setNotice("");
    }, 1600);
  };

  return (
    <div className="pb-10 md:pb-14 page-reveal">
      <section className="px-6 md:px-10 py-10 md:py-12">
        <div className="max-w-7xl mx-auto glass-card rounded-[1.4rem] p-6 md:p-7">
          <p className="font-poppins uppercase tracking-[0.24em] text-[0.66rem] text-[#c18c72] mb-2">Shop</p>
          <h1 className="font-playfair text-3xl md:text-5xl text-[#2d2d2d]">Curated Categories</h1>
          <p className="font-poppins text-xs md:text-sm text-[#6a625a] mt-3 max-w-2xl leading-relaxed">
            Discover pieces selected for everyday elegance, from elevated essentials to event-ready statements.
          </p>
        </div>
      </section>

      <Testimonials />

      <section className="px-6 md:px-10 py-6 md:py-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-end justify-between gap-4 mb-5">
            <div>
              <p className="font-poppins uppercase tracking-[0.22em] text-[0.66rem] text-[#c18c72] mb-2">Featured Products</p>
              <h2 className="font-playfair text-2xl md:text-4xl text-[#2d2d2d]">Add Items To Cart</h2>
            </div>
            <p className="font-poppins text-[0.66rem] uppercase tracking-[0.14em] text-[#6a625a]">Items in Cart: {itemCount}</p>
          </div>

          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {featuredProducts.map((item) => (
              <article key={item.id} className="glass-card rounded-[1rem] overflow-hidden">
                <div
                  className="h-44 bg-cover bg-center"
                  style={{
                    backgroundImage: `linear-gradient(to bottom, rgba(45,45,45,0.08), rgba(45,45,45,0.36)), url('${item.image}')`,
                  }}
                />
                <div className="p-4">
                  <p className="font-poppins uppercase tracking-[0.16em] text-[0.65rem] text-[#c18c72] mb-2">{item.category}</p>
                  <h3 className="font-playfair text-xl text-[#2d2d2d] leading-tight">{item.name}</h3>
                  <p className="font-poppins text-xs text-[#6a625a] mt-1">{item.color} | Size {item.size}</p>
                  <p className="font-poppins text-xs text-[#2d2d2d] font-semibold mt-2">{formatCurrency(item.price)}</p>
                  <button
                    type="button"
                    onClick={() => handleAddItem(item)}
                    className="mt-3 w-full bg-[#2d2d2d] text-[#f9f7f2] py-2.5 uppercase tracking-[0.13em] text-[0.68rem] font-poppins hover:bg-[#3a3632] transition-colors"
                  >
                    Add to Cart
                  </button>
                </div>
              </article>
            ))}
          </div>

          {notice ? (
            <p className="mt-4 font-poppins text-[0.68rem] uppercase tracking-[0.12em] text-[#2d2d2d]" role="status" aria-live="polite">
              {notice}
            </p>
          ) : null}
        </div>
      </section>

      <div className="px-6 md:px-10">
        <div className="max-w-7xl mx-auto glass-card rounded-[1.4rem] p-6 md:p-7 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="font-poppins uppercase tracking-[0.22em] text-[0.66rem] text-[#c18c72] mb-2">Ready To Checkout?</p>
            <h2 className="font-playfair text-2xl md:text-3xl text-[#2d2d2d]">Review items in your cart</h2>
          </div>
          <Link href="/cart" className="inline-block bg-[#2d2d2d] text-[#f9f7f2] px-5 py-3 uppercase tracking-[0.14em] text-[0.68rem] font-poppins hover:bg-[#3a3632] transition-colors text-center">
            Open Cart
          </Link>
        </div>
      </div>
    </div>
  );
}
