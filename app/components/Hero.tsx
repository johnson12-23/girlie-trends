import Link from "next/link";

export default function Hero() {
  return (
    <section className="relative min-h-[74vh] w-full flex items-end md:items-center px-6 md:px-10 pb-12 md:pb-0">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage:
            "linear-gradient(to bottom, rgba(45,45,45,0.22), rgba(45,45,45,0.45)), url('https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1800&q=80')",
        }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(249,247,242,0.35),transparent_42%)]" />

      <div className="relative z-10 max-w-5xl text-[#f9f7f2]">
        <p className="font-poppins uppercase tracking-[0.28em] text-[0.66rem] md:text-xs mb-3">Spring / Summer 2026</p>
        <h1 className="font-playfair text-4xl md:text-6xl lg:text-7xl leading-[1] mb-4">Refined Elegance</h1>
        <p className="font-poppins text-xs md:text-sm text-[#f9f7f2]/90 max-w-xl mb-6 tracking-[0.02em]">
          Quiet luxury silhouettes for modern women. Discover tailored dresses, sculpted layers, and understated statements designed for everyday sophistication.
        </p>
        <Link
          href="/shop"
          className="inline-block border border-[#f9f7f2] text-[#f9f7f2] px-6 py-3 uppercase tracking-[0.18em] text-[0.68rem] font-poppins hover:bg-[#f9f7f2] hover:text-[#2d2d2d] transition-colors duration-300"
        >
          Shop The Collection
        </Link>
      </div>
    </section>
  );
}
