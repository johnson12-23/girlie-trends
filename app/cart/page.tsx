"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCart } from "../components/CartProvider";
import { supabase } from "../../lib/supabase";
import { validatePromoCode } from "../../lib/promo";

const formatCurrency = (amount: number) => `GHS ${amount.toFixed(2)}`;
const PENDING_ORDERS_KEY = "girlie_trends_pending_orders";
const CHECKOUT_DRAFTS_KEY = "girlie_trends_checkout_drafts";
const LAST_PURCHASE_KEY = "girlie_trends_last_purchase";
const VALID_SIZES = ["S", "M", "L", "XL"];
const COLOR_SWATCHES: Array<{ label: string; hex: string }> = [
  { label: "Blush", hex: "#f2b9c8" },
  { label: "Cream", hex: "#f6eddc" },
  { label: "Rose", hex: "#dd8f9f" },
  { label: "Gold", hex: "#d4aa66" },
  { label: "Mocha", hex: "#8f6f62" },
  { label: "Black", hex: "#2d2d2d" },
];

type CheckoutPayload = {
  order_code: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  delivery_address: string;
  items: ReturnType<typeof useCart>["items"];
  subtotal: number;
  delivery: number;
  tax: number;
  total: number;
  currency: string;
  status: string;
};

type CheckoutDraft = {
  reference: string;
  paymentMethod: string;
  payload: CheckoutPayload;
};

type LastPurchase = CheckoutPayload & {
  purchased_at: string;
};

type PaymentMethod = "card" | "mobile_money" | "paystack";

type ValidationErrors = Partial<{
  fullName: string;
  emailAddress: string;
  phoneNumber: string;
  deliveryAddress: string;
  cityRegion: string;
  paymentMethod: string;
  cardNumber: string;
  expiryDate: string;
  cvv: string;
  momoPhone: string;
  network: string;
}>;

type SuccessState = {
  orderId: string;
  items: ReturnType<typeof useCart>["items"];
  totalAmount: number;
  deliveryAddress: string;
  eta: string;
  email: string;
};

const isMissingOrdersTableError = (errorMessage: string) => {
  const normalized = errorMessage.toLowerCase();
  return normalized.includes("could not find the table") && normalized.includes("public.orders");
};

const isMissingCustomerPhoneColumnError = (errorMessage: string) => {
  const normalized = errorMessage.toLowerCase();
  return normalized.includes("customer_phone") && normalized.includes("schema cache");
};

const getCheckoutErrorMessage = (errorMessage: string) => {
  if (isMissingOrdersTableError(errorMessage)) {
    return "Checkout setup incomplete: table public.orders is missing in Supabase. Run supabase/orders.sql and retry.";
  }

  return `Checkout failed: ${errorMessage}`;
};

const getPendingOrders = () => {
  try {
    const raw = window.localStorage.getItem(PENDING_ORDERS_KEY);
    const parsed = raw ? (JSON.parse(raw) as CheckoutPayload[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const savePendingOrder = (payload: CheckoutPayload) => {
  try {
    const existing = getPendingOrders();
    window.localStorage.setItem(
      PENDING_ORDERS_KEY,
      JSON.stringify([
        ...existing,
        {
          ...payload,
          status: "pending_local",
        },
      ]),
    );
    return true;
  } catch {
    return false;
  }
};

const getCheckoutDrafts = (): Record<string, CheckoutDraft> => {
  try {
    const raw = window.localStorage.getItem(CHECKOUT_DRAFTS_KEY);
    if (!raw) {
      return {};
    }

    const parsed = JSON.parse(raw) as Record<string, CheckoutDraft>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

const saveCheckoutDraft = (draft: CheckoutDraft) => {
  const drafts = getCheckoutDrafts();
  drafts[draft.reference] = draft;
  window.localStorage.setItem(CHECKOUT_DRAFTS_KEY, JSON.stringify(drafts));
};

const popCheckoutDraft = (reference: string) => {
  const drafts = getCheckoutDrafts();
  const draft = drafts[reference];
  delete drafts[reference];
  window.localStorage.setItem(CHECKOUT_DRAFTS_KEY, JSON.stringify(drafts));
  return draft;
};

const getLastPurchase = (): LastPurchase | null => {
  try {
    const raw = window.localStorage.getItem(LAST_PURCHASE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as LastPurchase;
    if (!parsed?.order_code || !Array.isArray(parsed.items)) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
};

const TrashIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M3 6h18" />
    <path d="M8 6V4h8v2" />
    <path d="M7 6l1 14h8l1-14" />
    <path d="M10 10v7M14 10v7" />
  </svg>
);

const LockIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <rect x="4" y="11" width="16" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
    <path d="M5 12.5l4.1 4.2L19 7.8" />
  </svg>
);

const Spinner = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4 animate-spin" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <circle cx="12" cy="12" r="9" opacity="0.3" />
    <path d="M21 12a9 9 0 0 0-9-9" />
  </svg>
);

export default function CartPage() {
  const { items, subtotal, setQuantity, setSize, setColor, removeItem, clearCart } = useCart();

  const [isSyncingPending, setIsSyncingPending] = useState(false);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [checkoutMessage, setCheckoutMessage] = useState("");
  const [lastPurchase, setLastPurchase] = useState<LastPurchase | null>(null);

  const [promoCode, setPromoCode] = useState("");
  const [promoMessage, setPromoMessage] = useState("");
  const [promoValidating, setPromoValidating] = useState(false);
  const [discount, setDiscount] = useState(0);

  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRedirectingToOrder, setIsRedirectingToOrder] = useState(false);
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});
  const [paymentErrorModal, setPaymentErrorModal] = useState("");
  const [successState, setSuccessState] = useState<SuccessState | null>(null);

  const [fullName, setFullName] = useState("");
  const [emailAddress, setEmailAddress] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [cityRegion, setCityRegion] = useState("");
  const [notes, setNotes] = useState("");

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  const [cardNumber, setCardNumber] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [cvv, setCvv] = useState("");
  const [momoPhone, setMomoPhone] = useState("");
  const [network, setNetwork] = useState("MTN");

  const processingReference = useRef<string | null>(null);

  const inputClass = (error?: string) =>
    `w-full rounded-xl border bg-white px-3 py-2.5 font-poppins text-xs focus:outline-none ${
      error ? "border-[#c64949] focus:border-[#c64949]" : "border-[#2d2d2d]/12 focus:border-[#c18c72]"
    }`;

  const deliveryFee = items.length ? 35 : 0;
  const taxableBase = Math.max(0, subtotal - discount);
  const tax = items.length ? taxableBase * 0.08 : 0;
  const total = items.length ? taxableBase + deliveryFee + tax : 0;

  const callbackReference = useMemo(() => {
    if (typeof window === "undefined") {
      return null;
    }

    const params = new URLSearchParams(window.location.search);
    return params.get("reference") || params.get("trxref");
  }, []);

  useEffect(() => {
    setPendingOrdersCount(getPendingOrders().length);
    setLastPurchase(getLastPurchase());
  }, []);

  useEffect(() => {
    if (!isCheckoutOpen) {
      return;
    }

    const onEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsCheckoutOpen(false);
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onEsc);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onEsc);
    };
  }, [isCheckoutOpen]);

  useEffect(() => {
    if (!callbackReference || processingReference.current === callbackReference) {
      return;
    }

    processingReference.current = callbackReference;

    const verifyAndFinalize = async () => {
      setCheckoutMessage("Verifying payment...");

      const draft = popCheckoutDraft(callbackReference);
      if (!draft) {
        setCheckoutMessage("Payment verified, but checkout draft was not found. Contact support with your reference.");
        window.history.replaceState({}, "", "/cart");
        return;
      }

      const finalizeResponse = await fetch("/api/paystack/finalize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reference: callbackReference,
          payload: draft.payload,
        }),
      });

      const finalizePayload = (await finalizeResponse.json()) as {
        message?: string;
        orderCode?: string;
      };

      if (!finalizeResponse.ok) {
        if (isMissingOrdersTableError(finalizePayload.message ?? "")) {
          const saved = savePendingOrder({ ...draft.payload, status: "paid_pending_sync" });
          setPendingOrdersCount((value) => value + (saved ? 1 : 0));
          setCheckoutMessage(
            saved
              ? "Payment verified. Order saved locally because Supabase table setup is incomplete."
              : getCheckoutErrorMessage(finalizePayload.message ?? "Unable to finalize order")
          );
        } else {
          setCheckoutMessage(finalizePayload.message ?? "Payment verification failed.");
        }

        window.history.replaceState({}, "", "/cart");
        return;
      }

      clearCart();
      setIsCheckoutOpen(false);
      setIsRedirectingToOrder(true);
      setCheckoutMessage("Payment confirmed. Redirecting to your order page...");
      window.history.replaceState({}, "", "/cart");

      const resolvedOrderCode = (finalizePayload.orderCode ?? draft.payload.order_code)?.trim();
      if (!resolvedOrderCode) {
        setIsRedirectingToOrder(false);
        setCheckoutMessage("Payment confirmed, but order code is missing. Open Track Your Order to find your order.");
        return;
      }

      const paidOrder: LastPurchase = {
        ...draft.payload,
        order_code: resolvedOrderCode,
        status: "paid",
        purchased_at: new Date().toISOString(),
      };

      window.localStorage.setItem(LAST_PURCHASE_KEY, JSON.stringify(paidOrder));
      setLastPurchase(paidOrder);

      // Force a full navigation to avoid any client routing edge case after provider callback.
      window.location.assign(`/orders/${encodeURIComponent(resolvedOrderCode)}`);
    };

    void verifyAndFinalize();
  }, [callbackReference, clearCart]);

  const applyPromoCode = async () => {
    const normalized = promoCode.trim();

    if (!normalized) {
      setPromoMessage("Enter a promo code.");
      return;
    }

    setPromoValidating(true);
    setPromoMessage("");

    try {
      const result = await validatePromoCode(normalized, subtotal);

      if (result.valid) {
        setDiscount(result.discountAmount || 0);
        setPromoMessage(`✓ ${result.description} - Discount: ${formatCurrency(result.discountAmount || 0)}`);
      } else {
        setDiscount(0);
        setPromoMessage(result.message);
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Failed to validate promo code";
      setDiscount(0);
      setPromoMessage(errorMsg);
    } finally {
      setPromoValidating(false);
    }
  };

  const handleSyncPendingOrders = async () => {
    if (isSyncingPending || !pendingOrdersCount) {
      return;
    }

    if (!supabase) {
      setCheckoutMessage("Sync unavailable. Add valid Supabase keys in .env.local.");
      return;
    }

    const pendingOrders = getPendingOrders();
    if (!pendingOrders.length) {
      setPendingOrdersCount(0);
      setCheckoutMessage("No pending local orders found.");
      return;
    }

    setIsSyncingPending(true);
    setCheckoutMessage("");

    const initialSync = await supabase
      .from("orders")
      .upsert(pendingOrders, { onConflict: "order_code", ignoreDuplicates: false });

    let syncError = initialSync.error;

    if (syncError && isMissingCustomerPhoneColumnError(syncError.message)) {
      const pendingOrdersWithoutPhone = pendingOrders.map(({ customer_phone: _customerPhone, ...rest }) => rest);
      const retrySync = await supabase
        .from("orders")
        .upsert(pendingOrdersWithoutPhone, { onConflict: "order_code", ignoreDuplicates: false });
      syncError = retrySync.error;
    }

    if (syncError) {
      setCheckoutMessage(getCheckoutErrorMessage(syncError.message));
      setIsSyncingPending(false);
      return;
    }

    window.localStorage.removeItem(PENDING_ORDERS_KEY);
    setPendingOrdersCount(0);
    setCheckoutMessage(`Successfully synced ${pendingOrders.length} pending order(s) to Supabase.`);
    setIsSyncingPending(false);
  };

  const getPaystackChannels = () => {
    if (paymentMethod === "card") {
      return ["card"];
    }

    if (paymentMethod === "mobile_money") {
      return ["mobile_money"];
    }

    return ["card", "mobile_money"];
  };

  const startPaystackPayment = async () => {
    if (!items.length || isSubmitting) {
      return;
    }

    const nextErrors: ValidationErrors = {};

    if (!fullName.trim()) nextErrors.fullName = "Full name is required.";
    if (!emailAddress.trim()) nextErrors.emailAddress = "Email is required.";
    if (!phoneNumber.trim()) nextErrors.phoneNumber = "Phone number is required.";
    if (!deliveryAddress.trim()) nextErrors.deliveryAddress = "Delivery address is required.";
    if (!cityRegion.trim()) nextErrors.cityRegion = "City/Region is required.";
    if (!paymentMethod) nextErrors.paymentMethod = "Select a payment method.";

    if (paymentMethod === "card") {
      if (!cardNumber.trim()) nextErrors.cardNumber = "Card number is required.";
      if (!expiryDate.trim()) nextErrors.expiryDate = "Expiry date is required.";
      if (!cvv.trim()) nextErrors.cvv = "CVV is required.";
    }

    if (paymentMethod === "mobile_money") {
      if (!momoPhone.trim()) nextErrors.momoPhone = "Mobile money number is required.";
      if (!network.trim()) nextErrors.network = "Network is required.";
    }

    setValidationErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setCheckoutMessage("Please correct the highlighted fields.");
      return;
    }

    setIsSubmitting(true);
    setCheckoutMessage("");
    setPaymentErrorModal("");

    const orderCode = `GT-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`;
    const paymentLabel = paymentMethod === "card" ? "Card" : paymentMethod === "mobile_money" ? `Mobile Money (${network})` : "Paystack";

    const payload: CheckoutPayload = {
      order_code: orderCode,
      customer_name: fullName.trim(),
      customer_email: emailAddress.trim().toLowerCase(),
      customer_phone: phoneNumber.trim(),
      delivery_address: `${deliveryAddress.trim()} | ${cityRegion.trim()}`,
      items,
      subtotal: taxableBase,
      delivery: deliveryFee,
      tax,
      total,
      currency: "GHS",
      status: "pending_payment",
    };

    const initializeResponse = await fetch("/api/paystack/initialize", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: payload.customer_email,
        amount: total,
        callbackUrl: `${window.location.origin}/cart`,
        channels: getPaystackChannels(),
        metadata: {
          orderCode,
          paymentMethod,
          network: paymentMethod === "mobile_money" ? network : undefined,
          customerName: payload.customer_name,
        },
      }),
    });

    const initializePayload = (await initializeResponse.json()) as {
      message?: string;
      authorizationUrl?: string;
      reference?: string;
    };

    if (!initializeResponse.ok || !initializePayload.authorizationUrl || !initializePayload.reference) {
      setPaymentErrorModal(
        initializePayload.message ?? "Payment Failed. Please try again or use a different method."
      );
      setCheckoutMessage(initializePayload.message ?? "Unable to start Paystack payment.");
      setIsSubmitting(false);
      return;
    }

    saveCheckoutDraft({
      reference: initializePayload.reference,
      paymentMethod,
      payload,
    });

    window.location.href = initializePayload.authorizationUrl;
  };

  return (
    <div className="pb-10 md:pb-14 page-reveal">
      <section className="px-6 md:px-10 py-10 md:py-12">
        <div className="max-w-7xl mx-auto glass-card rounded-[1.6rem] p-6 md:p-7">
          <p className="font-poppins uppercase tracking-[0.24em] text-[0.66rem] text-[#c18c72] mb-2">Cart</p>
          <h1 className="font-playfair text-3xl md:text-5xl text-[#2d2d2d]">Your Fashion Edit</h1>
          <p className="font-poppins text-xs md:text-sm text-[#6a625a] mt-3 max-w-2xl leading-relaxed">
            Refine each piece before payment. Size, color, and quantity updates reflect instantly.
          </p>

          {pendingOrdersCount ? (
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <p className="font-poppins text-[0.68rem] uppercase tracking-[0.14em] text-[#6a625a]">
                {pendingOrdersCount} unsynced order(s)
              </p>
              <button
                type="button"
                onClick={handleSyncPendingOrders}
                disabled={isSyncingPending}
                className="border border-[#2d2d2d]/22 text-[#2d2d2d] px-3.5 py-2 rounded-full uppercase tracking-[0.14em] text-[0.64rem] font-poppins hover:border-[#c18c72] hover:text-[#c18c72] transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSyncingPending ? "Syncing..." : "Sync Pending Orders"}
              </button>
            </div>
          ) : null}
        </div>
      </section>

      <section className="px-6 md:px-10">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-[1.45fr_1fr] gap-5 items-start">
          <div className="glass-card rounded-[1.6rem] p-3 md:p-4">
            {lastPurchase ? (
              <div className="mb-4 rounded-2xl border border-[#2f8f5a]/20 bg-[#f3fbf6] p-4 md:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-poppins uppercase tracking-[0.16em] text-[0.62rem] text-[#2f8f5a]">Recent Purchase</p>
                    <h2 className="font-playfair text-2xl text-[#2d2d2d] mt-1">Order {lastPurchase.order_code}</h2>
                    <p className="font-poppins text-[0.72rem] text-[#6a625a] mt-1">
                      Paid on {new Date(lastPurchase.purchased_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
                    </p>
                  </div>
                  <span className="rounded-full border border-[#2f8f5a]/30 bg-white px-3 py-1 font-poppins text-[0.62rem] uppercase tracking-[0.14em] text-[#2f8f5a]">
                    {lastPurchase.status.replace(/_/g, " ")}
                  </span>
                </div>

                <div className="mt-3 space-y-2.5">
                  {lastPurchase.items.map((item) => (
                    <div
                      key={`${lastPurchase.order_code}-${item.id}-${item.size}-${item.color}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#2d2d2d]/10 bg-white px-3 py-2"
                    >
                      <p className="font-poppins text-[0.72rem] text-[#2d2d2d]">
                        {item.name} | Size {item.size} | {item.color} | Qty {item.quantity}
                      </p>
                      <p className="font-poppins text-[0.72rem] text-[#2d2d2d] font-semibold whitespace-nowrap">
                        {formatCurrency(item.price * item.quantity)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-3 grid sm:grid-cols-2 gap-2.5 font-poppins text-[0.72rem] text-[#6a625a]">
                  <p>Total Paid: <span className="text-[#2d2d2d] font-semibold">{formatCurrency(lastPurchase.total)}</span></p>
                  <p>Delivery: <span className="text-[#2d2d2d]">{lastPurchase.delivery_address}</span></p>
                </div>

                <div className="mt-3 flex flex-wrap gap-2.5">
                  <Link
                    href={`/orders/${encodeURIComponent(lastPurchase.order_code)}`}
                    className="inline-flex items-center rounded-full bg-[#2d2d2d] text-[#f9f7f2] px-4 py-2.5 font-poppins text-[0.66rem] uppercase tracking-[0.14em]"
                  >
                    View Full Order Details
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      window.localStorage.removeItem(LAST_PURCHASE_KEY);
                      setLastPurchase(null);
                    }}
                    className="inline-flex items-center rounded-full border border-[#2d2d2d]/20 text-[#2d2d2d] px-4 py-2.5 font-poppins text-[0.66rem] uppercase tracking-[0.14em] hover:border-[#c18c72] hover:text-[#c18c72] transition-colors"
                  >
                    Hide
                  </button>
                </div>
              </div>
            ) : null}

            {items.length ? (
              <>
                <div className="mb-3 flex items-center justify-between">
                  <p className="font-poppins text-[0.66rem] uppercase tracking-[0.14em] text-[#6a625a]">
                    {items.length} unique item(s)
                  </p>
                  <button
                    type="button"
                    onClick={clearCart}
                    className="font-poppins text-[0.66rem] uppercase tracking-[0.14em] text-[#2d2d2d] hover:text-[#c18c72] transition-colors"
                  >
                    Clear Cart
                  </button>
                </div>

                <ul className="space-y-3">
                  {items.map((item) => (
                    <li
                      key={item.id}
                      className="border border-[#2d2d2d]/10 rounded-2xl p-3.5 md:p-4 bg-white/60 transition-all duration-300 hover:shadow-[0_16px_30px_rgba(61,34,22,0.14)]"
                    >
                      <div className="grid sm:grid-cols-[116px_1fr] gap-3 items-center">
                        <div
                          className="h-24 rounded-xl bg-cover bg-center"
                          style={{
                            backgroundImage: `linear-gradient(to bottom, rgba(45,45,45,0.08), rgba(45,45,45,0.28)), url('${item.image}')`,
                          }}
                        />

                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-poppins uppercase tracking-[0.16em] text-[0.65rem] text-[#c18c72] mb-1">{item.category}</p>
                              <h2 className="font-playfair text-2xl text-[#2d2d2d] leading-tight">{item.name}</h2>
                              <p className="font-poppins text-xs text-[#6a625a] mt-1">{formatCurrency(item.price)}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              className="h-8 w-8 rounded-full border border-[#2d2d2d]/15 inline-flex items-center justify-center text-[#6a625a] hover:text-[#c18c72] hover:border-[#c18c72]/50 transition-colors"
                              aria-label={`Remove ${item.name}`}
                            >
                              <TrashIcon />
                            </button>
                          </div>

                          <div className="mt-3 grid sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block font-poppins text-[0.62rem] uppercase tracking-[0.14em] text-[#6a625a] mb-1.5">Size</label>
                              <select
                                value={item.size}
                                onChange={(event) => setSize(item.id, event.target.value)}
                                className="w-full rounded-xl bg-white border border-[#2d2d2d]/12 px-3 py-2 font-poppins text-xs text-[#2d2d2d] focus:outline-none focus:border-[#c18c72]"
                              >
                                {VALID_SIZES.map((size) => (
                                  <option key={size} value={size}>
                                    {size}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block font-poppins text-[0.62rem] uppercase tracking-[0.14em] text-[#6a625a] mb-1.5">Color</label>
                              <div className="flex items-center gap-2 flex-wrap">
                                {COLOR_SWATCHES.map((shade) => (
                                  <button
                                    key={`${item.id}-${shade.label}`}
                                    type="button"
                                    onClick={() => setColor(item.id, shade.label)}
                                    className={`h-6 w-6 rounded-full border-2 transition-transform duration-300 hover:scale-110 ${
                                      item.color === shade.label ? "border-[#2d2d2d]" : "border-transparent"
                                    }`}
                                    style={{ backgroundColor: shade.hex }}
                                    aria-label={`Set color ${shade.label}`}
                                    title={shade.label}
                                  />
                                ))}
                                <span className="font-poppins text-[0.68rem] text-[#6a625a]">{item.color}</span>
                              </div>
                            </div>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-4">
                            <div className="inline-flex items-center border border-[#2d2d2d]/18 rounded-full overflow-hidden">
                              <button
                                type="button"
                                onClick={() => setQuantity(item.id, item.quantity - 1)}
                                className="px-3 py-1.5 text-[#2d2d2d] hover:bg-[#2d2d2d]/5 transition-colors"
                                aria-label={`Decrease quantity of ${item.name}`}
                              >
                                -
                              </button>
                              <span className="px-3 py-1.5 font-poppins text-xs min-w-10 text-center">{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() => setQuantity(item.id, item.quantity + 1)}
                                className="px-3 py-1.5 text-[#2d2d2d] hover:bg-[#2d2d2d]/5 transition-colors"
                                aria-label={`Increase quantity of ${item.name}`}
                              >
                                +
                              </button>
                            </div>

                            <p className="font-poppins text-xs text-[#2d2d2d] font-semibold">
                              Subtotal {formatCurrency(item.price * item.quantity)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="rounded-2xl border border-[#2d2d2d]/12 p-6 md:p-7 bg-white/55 text-center">
                <h2 className="font-playfair text-2xl md:text-3xl text-[#2d2d2d]">Your cart is empty</h2>
                <p className="font-poppins text-xs md:text-sm text-[#6a625a] mt-2.5 max-w-md mx-auto">
                  Add pieces from the shop and they will appear here ready for checkout.
                </p>
                <Link
                  href="/shop"
                  className="mt-5 inline-block bg-[#2d2d2d] text-[#f9f7f2] px-5 py-3 rounded-full uppercase tracking-[0.14em] text-[0.68rem] font-poppins hover:bg-[#3a3632] transition-colors"
                >
                  Browse Shop
                </Link>
              </div>
            )}
          </div>

          <aside className="glass-card rounded-[1.6rem] p-5 md:p-6 h-fit lg:sticky lg:top-28">
            <h3 className="font-playfair text-2xl md:text-3xl text-[#2d2d2d]">Cart Summary</h3>

            <div className="mt-4">
              <label htmlFor="promo-code" className="block font-poppins text-[0.62rem] uppercase tracking-[0.14em] text-[#6a625a] mb-1.5">
                Promo Code
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="promo-code"
                  type="text"
                  value={promoCode}
                  onChange={(event) => setPromoCode(event.target.value)}
                  placeholder="Enter code"
                  className="w-full rounded-xl bg-white border border-[#2d2d2d]/12 px-3 py-2.5 font-poppins text-xs text-[#2d2d2d] placeholder:text-[#6a625a]/70 focus:outline-none focus:border-[#c18c72]"
                />
                <button
                  type="button"
                  onClick={applyPromoCode}
                  disabled={promoValidating}
                  className="px-3.5 py-2.5 rounded-xl border border-[#2d2d2d]/20 font-poppins text-[0.64rem] uppercase tracking-[0.12em] hover:border-[#c18c72] hover:text-[#c18c72] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {promoValidating ? "Checking..." : "Apply"}
                </button>
              </div>
              {promoMessage ? <p className={`mt-2 font-poppins text-[0.7rem] ${promoMessage.includes("✓") ? "text-emerald-600" : "text-[#6a625a]"}`}>{promoMessage}</p> : null}
            </div>

            <div className="mt-4 space-y-2.5 font-poppins text-xs md:text-sm text-[#6a625a]">
              <div className="flex items-center justify-between">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Discount</span>
                <span>- {formatCurrency(discount)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Shipping Fee</span>
                <span>{formatCurrency(deliveryFee)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Tax (8%)</span>
                <span>{formatCurrency(tax)}</span>
              </div>
              <div className="border-t border-[#2d2d2d]/12 pt-3 mt-1 flex items-center justify-between text-[#2d2d2d] font-semibold">
                <span>Total</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsCheckoutOpen(true)}
              disabled={!items.length}
              className="mt-5 w-full bg-[#2d2d2d] text-[#f9f7f2] py-3 rounded-full uppercase tracking-[0.14em] text-[0.68rem] font-poppins hover:bg-[#3a3632] transition-all duration-300 hover:translate-y-[-1px] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              Proceed to Checkout
            </button>

            <Link
              href="/shop"
              className="mt-2.5 inline-block w-full text-center border border-[#2d2d2d]/22 text-[#2d2d2d] py-3 rounded-full uppercase tracking-[0.14em] text-[0.68rem] font-poppins hover:border-[#c18c72] hover:text-[#c18c72] transition-colors"
            >
              Continue Shopping
            </Link>

            {checkoutMessage ? (
              <p className="mt-4 font-poppins text-xs text-[#6a625a]" role="status" aria-live="polite">
                {checkoutMessage}
              </p>
            ) : null}
          </aside>
        </div>
      </section>

      {isCheckoutOpen ? (
        <div className="fixed inset-0 z-50 px-4 py-6 sm:py-10 overflow-y-auto">
          <button
            type="button"
            aria-label="Close checkout"
            className="absolute inset-0 bg-[#1f1510]/45 backdrop-blur-[2px]"
            onClick={() => setIsCheckoutOpen(false)}
          />

          <div className="relative max-w-6xl mx-auto rounded-[1.8rem] border border-[#2d2d2d]/10 bg-[linear-gradient(145deg,rgba(255,255,255,0.94),rgba(249,240,231,0.92))] shadow-[0_28px_70px_rgba(57,29,18,0.3)] p-4 md:p-6 animate-[pageReveal_360ms_cubic-bezier(0.2,0.9,0.3,1)]">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="font-poppins uppercase tracking-[0.2em] text-[0.62rem] text-[#c18c72]">Checkout</p>
                <h2 className="font-playfair text-2xl md:text-3xl text-[#2d2d2d]">Secure Payment</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCheckoutOpen(false)}
                className="h-9 w-9 rounded-full border border-[#2d2d2d]/15 font-poppins text-sm hover:border-[#c18c72] hover:text-[#c18c72] transition-colors"
              >
                X
              </button>
            </div>

            <div className="grid lg:grid-cols-[1.2fr_0.8fr] gap-4">
              {isSubmitting ? (
                <div className="absolute inset-0 rounded-[1.8rem] bg-[#fff8f1]/70 backdrop-blur-[2px] z-10 flex items-center justify-center">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#2d2d2d]/10 bg-white px-4 py-2 font-poppins text-xs text-[#2d2d2d]">
                    <Spinner />
                    Processing Payment...
                  </div>
                </div>
              ) : null}

              <div className="rounded-2xl border border-[#2d2d2d]/10 bg-white/65 p-4 md:p-5">
                <h3 className="font-playfair text-xl md:text-2xl text-[#2d2d2d]">Customer Information</h3>

                <div className="mt-4 grid sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    placeholder="Full Name"
                    className={inputClass(validationErrors.fullName)}
                  />
                  <input
                    type="email"
                    value={emailAddress}
                    onChange={(event) => setEmailAddress(event.target.value)}
                    placeholder="Email Address"
                    className={inputClass(validationErrors.emailAddress)}
                  />
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(event) => setPhoneNumber(event.target.value)}
                    placeholder="Phone Number"
                    className={inputClass(validationErrors.phoneNumber)}
                  />
                  <input
                    type="text"
                    value={cityRegion}
                    onChange={(event) => setCityRegion(event.target.value)}
                    placeholder="City / Region"
                    className={inputClass(validationErrors.cityRegion)}
                  />
                </div>
                {(validationErrors.fullName || validationErrors.emailAddress || validationErrors.phoneNumber || validationErrors.cityRegion) ? (
                  <p className="mt-2 font-poppins text-[0.7rem] text-[#c64949]">
                    {validationErrors.fullName || validationErrors.emailAddress || validationErrors.phoneNumber || validationErrors.cityRegion}
                  </p>
                ) : null}

                <textarea
                  value={deliveryAddress}
                  onChange={(event) => setDeliveryAddress(event.target.value)}
                  rows={3}
                  placeholder="Delivery Address"
                  className={`mt-2.5 ${inputClass(validationErrors.deliveryAddress)}`}
                />
                {validationErrors.deliveryAddress ? (
                  <p className="mt-1.5 font-poppins text-[0.7rem] text-[#c64949]">{validationErrors.deliveryAddress}</p>
                ) : null}

                <textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  rows={2}
                  placeholder="Notes (optional)"
                  className="mt-2.5 w-full rounded-xl border border-[#2d2d2d]/12 bg-white px-3 py-2.5 font-poppins text-xs focus:outline-none focus:border-[#c18c72]"
                />

                <div className="mt-4">
                  <p className="font-poppins text-[0.62rem] uppercase tracking-[0.14em] text-[#6a625a] mb-2">Payment Method</p>
                  <div className="grid sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("card")}
                      className={`rounded-xl border px-3 py-3 text-left transition-all ${
                        paymentMethod === "card" ? "border-[#c18c72] bg-[#fff7f0]" : "border-[#2d2d2d]/12 bg-white"
                      }`}
                    >
                      <p className="font-poppins text-[0.66rem] uppercase tracking-[0.12em] text-[#2d2d2d]">Card</p>
                      <p className="font-poppins text-[0.7rem] text-[#6a625a] mt-1">VISA / Mastercard</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod("mobile_money")}
                      className={`rounded-xl border px-3 py-3 text-left transition-all ${
                        paymentMethod === "mobile_money" ? "border-[#c18c72] bg-[#fff7f0]" : "border-[#2d2d2d]/12 bg-white"
                      }`}
                    >
                      <p className="font-poppins text-[0.66rem] uppercase tracking-[0.12em] text-[#2d2d2d]">Mobile Money</p>
                      <p className="font-poppins text-[0.7rem] text-[#6a625a] mt-1">MTN / Vodafone / AirtelTigo</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod("paystack")}
                      className={`rounded-xl border px-3 py-3 text-left transition-all ${
                        paymentMethod === "paystack" ? "border-[#c18c72] bg-[#fff7f0]" : "border-[#2d2d2d]/12 bg-white"
                      }`}
                    >
                      <p className="font-poppins text-[0.66rem] uppercase tracking-[0.12em] text-[#2d2d2d]">Paystack</p>
                      <p className="font-poppins text-[0.7rem] text-[#6a625a] mt-1">Hosted secure checkout</p>
                    </button>
                  </div>
                  {validationErrors.paymentMethod ? (
                    <p className="mt-1.5 font-poppins text-[0.7rem] text-[#c64949]">{validationErrors.paymentMethod}</p>
                  ) : null}
                </div>

                {paymentMethod === "card" ? (
                  <div className="mt-3 grid sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(event) => setCardNumber(event.target.value)}
                      placeholder="Card Number"
                      className={`sm:col-span-2 ${inputClass(validationErrors.cardNumber)}`}
                    />
                    <input
                      type="text"
                      value={expiryDate}
                      onChange={(event) => setExpiryDate(event.target.value)}
                      placeholder="MM/YY"
                      className={inputClass(validationErrors.expiryDate)}
                    />
                    <input
                      type="password"
                      value={cvv}
                      onChange={(event) => setCvv(event.target.value)}
                      placeholder="CVV"
                      className={inputClass(validationErrors.cvv)}
                    />
                  </div>
                ) : null}
                {paymentMethod === "card" && (validationErrors.cardNumber || validationErrors.expiryDate || validationErrors.cvv) ? (
                  <p className="mt-1.5 font-poppins text-[0.7rem] text-[#c64949]">
                    {validationErrors.cardNumber || validationErrors.expiryDate || validationErrors.cvv}
                  </p>
                ) : null}

                {paymentMethod === "mobile_money" ? (
                  <div className="mt-3 grid sm:grid-cols-2 gap-2">
                    <input
                      type="tel"
                      value={momoPhone}
                      onChange={(event) => setMomoPhone(event.target.value)}
                      placeholder="Mobile Money Number"
                      className={inputClass(validationErrors.momoPhone)}
                    />
                    <select
                      value={network}
                      onChange={(event) => setNetwork(event.target.value)}
                      className={inputClass(validationErrors.network)}
                    >
                      <option value="MTN">MTN</option>
                      <option value="Vodafone">Vodafone</option>
                      <option value="AirtelTigo">AirtelTigo</option>
                    </select>
                  </div>
                ) : null}
                {paymentMethod === "mobile_money" && (validationErrors.momoPhone || validationErrors.network) ? (
                  <p className="mt-1.5 font-poppins text-[0.7rem] text-[#c64949]">
                    {validationErrors.momoPhone || validationErrors.network}
                  </p>
                ) : null}

                <div className="mt-4 rounded-xl border border-[#2d2d2d]/10 bg-white/80 px-3 py-3">
                  <div className="flex items-center gap-2 text-[#2d2d2d]">
                    <LockIcon />
                    <p className="font-poppins text-[0.68rem] uppercase tracking-[0.12em]">Secure Payment</p>
                  </div>
                  <p className="mt-1 font-poppins text-[0.72rem] text-[#6a625a]">
                    Your payment information is encrypted and securely processed.
                  </p>
                  <div className="mt-2 flex items-center gap-1.5 font-poppins text-[0.62rem] text-[#6a625a] uppercase tracking-[0.12em]">
                    <span className="px-2 py-1 rounded-full border border-[#2d2d2d]/14">Visa</span>
                    <span className="px-2 py-1 rounded-full border border-[#2d2d2d]/14">Mastercard</span>
                    <span className="px-2 py-1 rounded-full border border-[#2d2d2d]/14">MoMo</span>
                    <span className="px-2 py-1 rounded-full border border-[#2d2d2d]/14">Paystack</span>
                  </div>
                </div>
              </div>

              <aside className="rounded-2xl border border-[#2d2d2d]/10 bg-white/70 p-4 md:p-5">
                <h3 className="font-playfair text-xl md:text-2xl text-[#2d2d2d]">Order Summary</h3>
                <ul className="mt-3 space-y-2.5 max-h-[260px] overflow-auto pr-1">
                  {items.map((item) => (
                    <li key={`${item.id}-${item.size}-${item.color}`} className="rounded-xl border border-[#2d2d2d]/10 bg-white px-3 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-poppins text-[0.72rem] uppercase tracking-[0.1em] text-[#2d2d2d]">{item.name}</p>
                        <p className="font-poppins text-[0.72rem] text-[#2d2d2d]">{formatCurrency(item.price * item.quantity)}</p>
                      </div>
                      <p className="font-poppins text-[0.68rem] text-[#6a625a] mt-1">
                        Size {item.size} | {item.color} | Qty {item.quantity}
                      </p>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 space-y-2 font-poppins text-xs text-[#6a625a]">
                  <div className="flex items-center justify-between">
                    <span>Subtotal</span>
                    <span>{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Delivery Fee</span>
                    <span>{formatCurrency(deliveryFee)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Final Payable</span>
                    <span className="text-[#2d2d2d] font-semibold">{formatCurrency(total)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={startPaystackPayment}
                  disabled={isSubmitting || !items.length}
                  className="mt-4 w-full bg-[#2d2d2d] text-[#f9f7f2] py-3 rounded-full uppercase tracking-[0.14em] text-[0.68rem] font-poppins hover:bg-[#3a3632] transition-all duration-300 hover:translate-y-[-1px] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span className="inline-flex items-center justify-center gap-2">
                    {isSubmitting ? <Spinner /> : null}
                    {isSubmitting ? "Processing Payment..." : "Complete Payment"}
                  </span>
                </button>
              </aside>
            </div>
          </div>
        </div>
      ) : null}

      {paymentErrorModal ? (
        <div className="fixed inset-0 z-[60] px-4 py-6 flex items-center justify-center">
          <button type="button" aria-label="Close payment error" className="absolute inset-0 bg-[#1f1510]/45" onClick={() => setPaymentErrorModal("")} />
          <div className="relative w-full max-w-md rounded-2xl border border-[#c64949]/30 bg-white p-5 shadow-[0_24px_50px_rgba(53,24,18,0.25)] animate-[pageReveal_280ms_cubic-bezier(0.2,0.9,0.3,1)]">
            <h3 className="font-playfair text-2xl text-[#2d2d2d]">Payment Failed</h3>
            <p className="mt-2 font-poppins text-sm text-[#6a625a]">
              Payment Failed. Please try again or use a different method.
            </p>
            <p className="mt-1 font-poppins text-xs text-[#c64949]">{paymentErrorModal}</p>
            <button
              type="button"
              onClick={() => setPaymentErrorModal("")}
              className="mt-4 w-full rounded-full bg-[#2d2d2d] text-[#f9f7f2] py-2.5 font-poppins text-[0.7rem] uppercase tracking-[0.14em]"
            >
              Try Again
            </button>
          </div>
        </div>
      ) : null}

      {successState ? (
        <div className="fixed inset-0 z-[70] px-4 py-6 overflow-y-auto">
          <div className="absolute inset-0 bg-[#1f1510]/40 backdrop-blur-[2px]" />
          <div className="relative max-w-2xl mx-auto rounded-[1.6rem] border border-[#2d2d2d]/10 bg-[linear-gradient(145deg,rgba(255,255,255,0.96),rgba(248,241,233,0.94))] p-5 md:p-6 shadow-[0_30px_65px_rgba(52,27,19,0.28)] animate-[pageReveal_320ms_cubic-bezier(0.2,0.9,0.3,1)]">
            <div className="mx-auto h-14 w-14 rounded-full bg-[#e8f6ee] text-[#2f8f5a] flex items-center justify-center border border-[#2f8f5a]/25">
              <CheckIcon />
            </div>
            <h3 className="mt-3 text-center font-playfair text-3xl text-[#2d2d2d]">Payment Successful!</h3>
            <p className="mt-1 text-center font-poppins text-sm text-[#6a625a]">Your order has been placed successfully.</p>

            <div className="mt-4 rounded-2xl border border-[#2d2d2d]/10 bg-white/75 p-4">
              <p className="font-poppins text-[0.66rem] uppercase tracking-[0.14em] text-[#6a625a]">Order ID</p>
              <p className="font-poppins text-sm text-[#2d2d2d] mt-1">{successState.orderId}</p>

              <div className="mt-3 space-y-1.5">
                {successState.items.map((item) => (
                  <div key={`${successState.orderId}-${item.id}-${item.size}-${item.color}`} className="flex items-center justify-between gap-2 font-poppins text-xs text-[#6a625a]">
                    <span>{item.name} (Size {item.size}, {item.color}, Qty {item.quantity})</span>
                    <span>{formatCurrency(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>

              <div className="mt-3 border-t border-[#2d2d2d]/10 pt-3 font-poppins text-xs text-[#6a625a] space-y-1.5">
                <div className="flex items-center justify-between"><span>Total Paid</span><span className="text-[#2d2d2d] font-semibold">{formatCurrency(successState.totalAmount)}</span></div>
                <div className="flex items-center justify-between"><span>Estimated Delivery</span><span>{successState.eta}</span></div>
              </div>

              <p className="mt-3 font-poppins text-xs text-[#6a625a]">
                Delivery Address: {successState.deliveryAddress}
              </p>
              <p className="mt-2 font-poppins text-xs text-[#6a625a]">
                A confirmation has been sent to your email ({successState.email}).
              </p>
            </div>

            <div className="mt-4 grid sm:grid-cols-2 gap-2.5">
              <Link
                href="/"
                onClick={() => setSuccessState(null)}
                className="text-center rounded-full bg-[#2d2d2d] text-[#f9f7f2] py-3 font-poppins text-[0.68rem] uppercase tracking-[0.14em]"
              >
                Continue Shopping
              </Link>
              <Link
                href={`/orders/${successState?.orderId || ""}`}
                className="text-center rounded-full border border-[#2d2d2d]/20 text-[#2d2d2d] py-3 font-poppins text-[0.68rem] uppercase tracking-[0.14em] hover:border-[#c18c72] hover:text-[#c18c72] transition-colors"
              >
                View Order
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      {isRedirectingToOrder ? (
        <div className="fixed inset-0 z-[80] px-4 py-6 flex items-center justify-center">
          <div className="absolute inset-0 bg-[#1f1510]/45 backdrop-blur-[2px]" />
          <div className="relative w-full max-w-md rounded-2xl border border-[#2d2d2d]/10 bg-[linear-gradient(145deg,rgba(255,255,255,0.96),rgba(248,241,233,0.94))] p-6 shadow-[0_24px_50px_rgba(53,24,18,0.25)] text-center">
            <div className="mx-auto h-12 w-12 rounded-full bg-[#2d2d2d] text-[#f9f7f2] flex items-center justify-center">
              <Spinner />
            </div>
            <h3 className="mt-4 font-playfair text-2xl text-[#2d2d2d]">Payment Confirmed</h3>
            <p className="mt-2 font-poppins text-sm text-[#6a625a]">Preparing your order page...</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
