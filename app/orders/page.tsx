"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function OrdersPage() {
  const router = useRouter();
  const [searchCode, setSearchCode] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = searchCode.trim();

    if (!code) {
      setError("Please enter an order code");
      return;
    }

    setIsSearching(true);
    setError("");

    // Navigate to the order details page
    // The order page will handle validation and show error if not found
    router.push(`/orders/${code}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f9f7f2] to-white pt-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-playfair text-[#2d2d2d] mb-3">Track Your Order</h1>
          <p className="text-[#6a625a] font-montserrat text-lg">
            Enter your order code to view the status and details of your purchase
          </p>
        </div>

        {/* Search Card */}
        <div className="bg-white/50 backdrop-blur-md rounded-2xl border border-white/20 p-8 shadow-sm mb-8">
          <form onSubmit={handleSearch} className="space-y-6">
            {/* Order Code Input */}
            <div>
              <label htmlFor="order-code" className="block text-sm font-montserrat font-semibold text-[#2d2d2d] mb-2">
                Order Code
              </label>
              <input
                id="order-code"
                type="text"
                placeholder="e.g., GT-ABC123XYZ"
                value={searchCode}
                onChange={(e) => {
                  setSearchCode(e.target.value);
                  setError("");
                }}
                className="w-full px-4 py-3 rounded-lg border-2 border-[#2d2d2d]/12 bg-white text-[#2d2d2d] font-montserrat placeholder:text-[#6a625a]/50 focus:outline-none focus:border-[#c18c72] transition-colors"
              />
              <p className="mt-2 text-sm text-[#6a625a] font-montserrat">
                You&apos;ll find your order code in the confirmation email or on your order details page.
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-4 rounded-lg bg-red-50 border border-red-200">
                <p className="text-red-700 font-montserrat text-sm">{error}</p>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSearching}
              className="w-full px-6 py-3 bg-[#2d2d2d] text-white rounded-lg font-montserrat font-semibold hover:bg-[#1a1a1a] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSearching ? "Searching..." : "Find My Order"}
            </button>
          </form>
        </div>

        {/* Info Cards */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* What is an Order Code */}
          <div className="bg-white/50 backdrop-blur-md rounded-2xl border border-white/20 p-6">
            <div className="flex items-start gap-4">
              <div className="text-2xl">📧</div>
              <div>
                <h3 className="font-playfair text-lg text-[#2d2d2d] mb-2">Order Code Location</h3>
                <p className="text-[#6a625a] font-montserrat text-sm leading-relaxed">
                  Your order code (starting with &quot;GT-&quot;) was sent to your email immediately after purchase. Check your inbox and check spam folder if needed.
                </p>
              </div>
            </div>
          </div>

          {/* How to Use */}
          <div className="bg-white/50 backdrop-blur-md rounded-2xl border border-white/20 p-6">
            <div className="flex items-start gap-4">
              <div className="text-2xl">🔍</div>
              <div>
                <h3 className="font-playfair text-lg text-[#2d2d2d] mb-2">How It Works</h3>
                <p className="text-[#6a625a] font-montserrat text-sm leading-relaxed">
                  Enter your order code above to view delivery status, tracking information, and order details. Updates are available instantly.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* FAQs */}
        <div className="mt-12">
          <h2 className="text-2xl font-playfair text-[#2d2d2d] mb-6 text-center">Frequently Asked Questions</h2>

          <div className="space-y-4">
            <details className="bg-white/50 backdrop-blur-md rounded-2xl border border-white/20 p-6">
              <summary className="cursor-pointer font-montserrat font-semibold text-[#2d2d2d] flex items-center gap-3">
                <span>❓</span>
                <span>How long does delivery take?</span>
              </summary>
              <p className="text-[#6a625a] font-montserrat text-sm mt-4 ml-7">
                Most orders are delivered within 2-5 business days. You&apos;ll see the estimated delivery date in your order details after confirmation.
              </p>
            </details>

            <details className="bg-white/50 backdrop-blur-md rounded-2xl border border-white/20 p-6">
              <summary className="cursor-pointer font-montserrat font-semibold text-[#2d2d2d] flex items-center gap-3">
                <span>❓</span>
                <span>Can I cancel or modify my order?</span>
              </summary>
              <p className="text-[#6a625a] font-montserrat text-sm mt-4 ml-7">
                Orders can be modified within 1 hour of purchase. Please contact support@girlietrends.com immediately if you need to make changes.
              </p>
            </details>

            <details className="bg-white/50 backdrop-blur-md rounded-2xl border border-white/20 p-6">
              <summary className="cursor-pointer font-montserrat font-semibold text-[#2d2d2d] flex items-center gap-3">
                <span>❓</span>
                <span>I didn&apos;t receive a confirmation email</span>
              </summary>
              <p className="text-[#6a625a] font-montserrat text-sm mt-4 ml-7">
                Check your spam or junk folder. If you still can&apos;t find it, please contact us at support@girlietrends.com with your order code.
              </p>
            </details>

            <details className="bg-white/50 backdrop-blur-md rounded-2xl border border-white/20 p-6">
              <summary className="cursor-pointer font-montserrat font-semibold text-[#2d2d2d] flex items-center gap-3">
                <span>❓</span>
                <span>How do I return an item?</span>
              </summary>
              <p className="text-[#6a625a] font-montserrat text-sm mt-4 ml-7">
                We offer 30-day returns on most items. Check the returns policy in your order confirmation email or contact us for details.
              </p>
            </details>
          </div>
        </div>

        {/* Contact Support */}
        <div className="mt-12 text-center">
          <p className="text-[#6a625a] font-montserrat mb-4">
            Still need help? Our customer support team is here for you!
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="mailto:support@girlietrends.com"
              className="px-6 py-3 bg-[#2d2d2d] text-white rounded-lg font-montserrat font-semibold hover:bg-[#1a1a1a] transition-colors"
            >
              Email Support
            </a>
            <a
              href="/contact"
              className="px-6 py-3 border-2 border-[#c18c72] text-[#c18c72] rounded-lg font-montserrat font-semibold hover:bg-[#c18c72]/5 transition-colors"
            >
              Contact Form
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
