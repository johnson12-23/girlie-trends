import Link from "next/link";

const values = [
  {
    title: "Refined Curation",
    text: "Every collection is selected to feel timeless, elevated, and easy to style across occasions.",
  },
  {
    title: "Craft & Quality",
    text: "We focus on fabric, cut, and finish so each piece holds up beautifully over time.",
  },
  {
    title: "Personal Experience",
    text: "From discovery to checkout, each detail is designed to feel intentional and premium.",
  },
];

export default function AboutPage() {
  return (
    <div className="pb-10 md:pb-14 page-reveal">
      <section className="px-6 md:px-10 py-10 md:py-12">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-[1.3fr_1fr] gap-5">
          <div className="glass-card rounded-[1.4rem] p-6 md:p-7">
            <p className="font-poppins uppercase tracking-[0.24em] text-[0.66rem] text-[#c18c72] mb-2">About Girlie Trends</p>
            <h1 className="font-playfair text-3xl md:text-5xl text-[#2d2d2d] leading-tight">Quiet Luxury for Modern Women</h1>
            <p className="font-poppins text-xs md:text-sm text-[#6a625a] mt-4 max-w-2xl leading-relaxed">
              Girlie Trends is a modern boutique platform built around thoughtful styling, confident silhouettes,
              and elegant everyday fashion. Our goal is simple: help women feel polished without sacrificing comfort.
            </p>
            <Link href="/shop" className="inline-block mt-6 bg-[#2d2d2d] text-[#f9f7f2] px-5 py-3 uppercase tracking-[0.14em] text-[0.68rem] font-poppins hover:bg-[#3a3632] transition-colors">
              Explore The Shop
            </Link>
          </div>

          <div
            className="rounded-[1.4rem] min-h-[18rem] bg-cover bg-center border border-[#2d2d2d]/10"
            style={{
              backgroundImage:
                "linear-gradient(to bottom, rgba(45,45,45,0.18), rgba(45,45,45,0.48)), url('https://images.unsplash.com/photo-1464863979621-258859e62245?auto=format&fit=crop&w=1400&q=80')",
            }}
          />
        </div>
      </section>

      <section className="px-6 md:px-10 py-2">
        <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-4">
          {values.map((value) => (
            <article key={value.title} className="glass-card rounded-[1rem] p-4 md:p-5">
              <h2 className="font-playfair text-2xl text-[#2d2d2d]">{value.title}</h2>
              <p className="font-poppins text-xs md:text-sm text-[#6a625a] mt-2 leading-relaxed">{value.text}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
