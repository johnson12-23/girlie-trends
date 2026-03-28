import Link from "next/link";
import Hero from "./components/Hero";
import Testimonials from "./components/Testimonials";

export default function Home() {
  const featuredPages = [
    {
      title: "Shop",
      description: "Browse curated categories from clothing to statement accessories.",
      href: "/shop",
      image:
        "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=1400&q=80",
    },
    {
      title: "Cart",
      description: "Review selected items and move to checkout in one clean flow.",
      href: "/cart",
      image:
        "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1400&q=80",
    },
    {
      title: "About",
      description: "Discover the vision and craftsmanship behind Girlie Trends.",
      href: "/about",
      image:
        "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1400&q=80",
    },
  ];

  return (
    <div className="relative pb-10 md:pb-14 page-reveal">
      <Hero />

      <section className="section-shell px-6 md:px-10 py-12 md:py-14">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-end justify-between gap-4 mb-7">
            <div>
              <p className="font-poppins uppercase tracking-[0.24em] text-[0.66rem] text-[#c18c72] mb-2">Explore More</p>
              <h2 className="text-3xl md:text-4xl font-playfair text-[#2d2d2d]">A Modern Multi-Page Experience</h2>
            </div>
            <Link href="/contact" className="hidden md:inline-block font-poppins uppercase tracking-[0.13em] text-[0.68rem] text-[#2d2d2d] hover:text-[#c18c72] transition-colors">
              Contact Us
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {featuredPages.map((item) => (
              <article key={item.href} className="glass-card overflow-hidden rounded-[1.4rem]">
                <div
                  className="h-48 bg-cover bg-center"
                  style={{
                    backgroundImage: `linear-gradient(to bottom, rgba(45,45,45,0.15), rgba(45,45,45,0.4)), url('${item.image}')`,
                  }}
                />
                <div className="p-4 md:p-5">
                  <h3 className="font-playfair text-2xl text-[#2d2d2d]">{item.title}</h3>
                  <p className="font-poppins text-xs md:text-sm text-[#6a625a] mt-2 mb-4 leading-relaxed">{item.description}</p>
                  <Link href={item.href} className="inline-flex items-center gap-2 font-poppins uppercase tracking-[0.13em] text-[0.68rem] text-[#2d2d2d] hover:text-[#c18c72] transition-colors">
                    Visit Page
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <Testimonials />

      <div className="px-6 md:px-10 mt-8">
        <div className="max-w-7xl mx-auto glass-card rounded-[1.4rem] p-6 md:p-7 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="font-poppins uppercase tracking-[0.24em] text-[0.66rem] text-[#c18c72] mb-2">Next Stop</p>
            <h3 className="font-playfair text-2xl md:text-3xl text-[#2d2d2d]">Review your selected pieces</h3>
          </div>
          <Link href="/cart" className="inline-block bg-[#2d2d2d] text-[#f9f7f2] px-5 py-3 uppercase tracking-[0.14em] text-[0.68rem] font-poppins hover:bg-[#3a3632] transition-colors text-center">
            Open Cart
          </Link>
        </div>
      </div>
    </div>
  );
}
