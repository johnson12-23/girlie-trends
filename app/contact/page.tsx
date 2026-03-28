import Contact from "../components/Contact";

export default function ContactPage() {
  return (
    <div className="pb-10 md:pb-14 page-reveal">
      <section className="px-6 md:px-10 py-10 md:py-12">
        <div className="max-w-7xl mx-auto glass-card rounded-[1.4rem] p-6 md:p-7">
          <p className="font-poppins uppercase tracking-[0.24em] text-[0.66rem] text-[#c18c72] mb-2">Contact</p>
          <h1 className="font-playfair text-3xl md:text-5xl text-[#2d2d2d]">Let&apos;s Connect</h1>
          <p className="font-poppins text-xs md:text-sm text-[#6a625a] mt-3 max-w-2xl leading-relaxed">
            Reach our support team for order help, product questions, tracking updates, and general inquiries.
          </p>
        </div>
      </section>

      <Contact />
    </div>
  );
}
