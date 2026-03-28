export default function Testimonials() {
  const categories = [
    {
      name: "Clothing",
      image:
        "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1000&q=80",
    },
    {
      name: "Handbags",
      image:
        "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1000&q=80",
    },
    {
      name: "Jewelry",
      image:
        "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1000&q=80",
    },
    {
      name: "Footwear",
      image:
        "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=1000&q=80",
    },
  ];

  return (
    <section className="section-shell py-12 md:py-14 px-6 md:px-10 bg-[#f9f7f2]">
      <div className="max-w-7xl mx-auto relative z-10">
        <p className="font-poppins uppercase tracking-[0.24em] text-[0.66rem] text-[#c18c72] mb-2 text-center">Shop By Category</p>
        <h2 className="text-3xl md:text-4xl mb-7 font-playfair text-[#2d2d2d] text-center">
          Signature Categories
        </h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((category) => (
            <article key={category.name} className="group relative overflow-hidden h-[18rem] rounded-[1rem]">
              <div
                className="h-full w-full bg-cover bg-center transition-all duration-[1500ms] group-hover:scale-[1.06] group-hover:opacity-90"
                style={{
                  backgroundImage: `linear-gradient(to bottom, rgba(45,45,45,0.08), rgba(45,45,45,0.42)), url('${category.image}')`,
                }}
              />
              <div className="absolute inset-0 border border-[#f9f7f2]/55" />
              <h3 className="absolute left-4 bottom-4 text-[#f9f7f2] font-playfair text-2xl">
                {category.name}
              </h3>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
