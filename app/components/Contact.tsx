"use client";

import { useState } from "react";

export default function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusText, setStatusText] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      return;
    }

    setIsSubmitting(true);
    setStatusText("");

    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          message,
        }),
      });

      const payload = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(payload.message ?? "Unable to send message.");
      }

      setStatusText("Message sent successfully. Our team will get back to you soon.");
      setName("");
      setEmail("");
      setMessage("");
    } catch (error) {
      setStatusText(error instanceof Error ? error.message : "Failed to send message.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="section-shell px-6 md:px-10 pt-12 pb-10 bg-[#2d2d2d] text-[#f9f7f2]">
      <div className="max-w-7xl mx-auto relative z-10 grid lg:grid-cols-2 gap-7 items-start">
        <div>
          <p className="font-poppins uppercase tracking-[0.24em] text-[0.66rem] text-[#c18c72] mb-2">About Girlie Trends</p>
          <h2 className="text-3xl md:text-4xl mb-4 font-playfair">Send Us a Message</h2>
          <p className="font-poppins text-xs md:text-sm text-[#f9f7f2]/80 max-w-lg leading-relaxed">
            Questions about orders, tracking, products, or returns? Send your message here and our team will respond quickly.
          </p>
          <p className="mt-7 font-poppins text-[0.68rem] uppercase tracking-[0.12em] text-[#f9f7f2]/55">
            Girlie Trends 2026. Quiet Luxury for Modern Women.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="border border-[#f9f7f2]/25 p-5 md:p-6 bg-[#f9f7f2]/5">
          <label htmlFor="contact-name" className="block font-poppins uppercase tracking-[0.14em] text-[0.66rem] text-[#f9f7f2]/75 mb-2">
            Full Name
          </label>
          <input
            id="contact-name"
            type="text"
            placeholder="Your Name"
            className="w-full px-4 py-3 bg-transparent border border-[#f9f7f2]/40 text-[#f9f7f2] placeholder:text-[#f9f7f2]/45 focus:outline-none focus:border-[#c18c72] font-poppins text-sm"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <label htmlFor="newsletter-email" className="mt-3 block font-poppins uppercase tracking-[0.14em] text-[0.66rem] text-[#f9f7f2]/75 mb-2">
            Email Address
          </label>
          <input
            id="newsletter-email"
            type="email"
            placeholder="you@example.com"
            className="w-full px-4 py-3 bg-transparent border border-[#f9f7f2]/40 text-[#f9f7f2] placeholder:text-[#f9f7f2]/45 focus:outline-none focus:border-[#c18c72] font-poppins text-sm"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label htmlFor="contact-message" className="mt-3 block font-poppins uppercase tracking-[0.14em] text-[0.66rem] text-[#f9f7f2]/75 mb-2">
            Message
          </label>
          <textarea
            id="contact-message"
            rows={4}
            placeholder="Tell us how we can help"
            className="w-full px-4 py-3 bg-transparent border border-[#f9f7f2]/40 text-[#f9f7f2] placeholder:text-[#f9f7f2]/45 focus:outline-none focus:border-[#c18c72] font-poppins text-sm"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
          />

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-3 w-full bg-[#c18c72] text-[#2d2d2d] py-3 uppercase tracking-[0.14em] text-[0.68rem] font-poppins hover:bg-[#d7ab96] transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Sending..." : "Send Message"}
          </button>
          {statusText ? <p className="mt-3 text-[0.72rem] text-[#f9f7f2]/75 font-poppins">{statusText}</p> : null}
        </form>
      </div>
    </section>
  );
}
