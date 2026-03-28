import Link from "next/link";

export default function Shop() {
  const editItems = [
    {
      name: "Sculpted Satin Dress",
      type: "Must-Have",
      price: "GHS 320",
      image:
        "https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=1000&q=80",
      className: "md:col-span-2 md:row-span-2 h-[34rem]",
    },
    {
      name: "Leather Mini Bag",
      type: "Accessory",
      price: "GHS 240",
      image:
        "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1000&q=80",
      className: "h-[16rem]",
    },
    {
      name: "Signature Gold Heels",
      type: "Footwear",
      price: "GHS 280",
      image:
        "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=1000&q=80",
      className: "h-[16rem]",
    },
    {
      name: "Linen Tailored Set",
      type: "Ready-To-Wear",
      price: "GHS 290",
      image:
        "https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&w=1000&q=80",
      className: "md:col-span-2 h-[18rem]",
    },
  ];

  return (
    <section className="section-shell py-24 px-6 md:px-10 bg-[#f9f7f2]/75">
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-12">
          <div>
            <p className="font-poppins uppercase tracking-[0.28em] text-xs text-[#c18c72] mb-3">The Edit</p>
            <h2 className="text-4xl md:text-5xl font-playfair text-[#2d2d2d]">Seasonal Must-Haves</h2>
          </div>
          <Link href="/shop" className="font-poppins uppercase tracking-[0.15em] text-xs text-[#2d2d2d] hover:text-[#c18c72] transition-colors">
            View Full Shop
          </Link>
        </div>

        <div className="grid md:grid-cols-4 gap-5 auto-rows-min">
          {editItems.map((item) => (
            <article key={item.name} className={`group relative overflow-hidden ${item.className}`}>
              <div
                className="h-full w-full bg-cover bg-center transition-transform duration-[1400ms] group-hover:scale-105"
                style={{
                  backgroundImage: `linear-gradient(to bottom, rgba(45,45,45,0.06), rgba(45,45,45,0.52)), url('${item.image}')`,
                }}
              />
              <div className="absolute inset-0 border border-[#f9f7f2]/45" />
              <div className="absolute left-0 right-0 bottom-0 p-5 md:p-6 bg-gradient-to-t from-black/55 via-black/30 to-transparent text-[#f9f7f2]">
                <p className="font-poppins uppercase tracking-[0.18em] text-[0.65rem] mb-2 text-[#f9f7f2]/80">{item.type}</p>
                <h3 className="font-playfair text-2xl leading-tight">{item.name}</h3>
                <p className="font-poppins text-sm mt-1 text-[#f9f7f2]/90">{item.price}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
