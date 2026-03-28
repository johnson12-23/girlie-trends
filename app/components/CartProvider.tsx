"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type CatalogItem = {
  id: string;
  name: string;
  category: string;
  size: string;
  color: string;
  price: number;
  image: string;
};

export type CartItem = CatalogItem & {
  quantity: number;
};

type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  addItem: (item: CatalogItem) => void;
  removeItem: (id: string) => void;
  setQuantity: (id: string, quantity: number) => void;
  setSize: (id: string, size: string) => void;
  setColor: (id: string, color: string) => void;
  clearCart: () => void;
};

const STORAGE_KEY = "girlie-trends-cart";

const CartContext = createContext<CartContextValue | null>(null);

const isValidCartItem = (value: unknown): value is CartItem => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<CartItem>;

  return (
    typeof candidate.id === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.category === "string" &&
    typeof candidate.size === "string" &&
    typeof candidate.color === "string" &&
    typeof candidate.price === "number" &&
    Number.isFinite(candidate.price) &&
    typeof candidate.image === "string" &&
    typeof candidate.quantity === "number" &&
    Number.isFinite(candidate.quantity)
  );
};

const normalizeCartItems = (value: unknown): CartItem[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter(isValidCartItem)
    .map((item) => ({
      ...item,
      quantity: Math.max(1, Math.floor(item.quantity)),
    }));
};

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        const normalized = normalizeCartItems(parsed);
        setItems(normalized);

        // Keep storage clean when payload shape has drifted.
        if (!Array.isArray(parsed) || normalized.length !== parsed.length) {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
        }
      }
    } catch {
      setItems([]);
      window.localStorage.removeItem(STORAGE_KEY);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore write failures (private mode/quota) and keep in-memory cart usable.
    }
  }, [hydrated, items]);

  const value = useMemo<CartContextValue>(() => {
    const addItem = (item: CatalogItem) => {
      setItems((current) => {
        const existing = current.find((entry) => entry.id === item.id);
        if (existing) {
          return current.map((entry) =>
            entry.id === item.id
              ? {
                  ...entry,
                  quantity: entry.quantity + 1,
                }
              : entry,
          );
        }

        return [...current, { ...item, quantity: 1 }];
      });
    };

    const removeItem = (id: string) => {
      setItems((current) => current.filter((entry) => entry.id !== id));
    };

    const setQuantity = (id: string, quantity: number) => {
      setItems((current) =>
        current
          .map((entry) =>
            entry.id === id
              ? {
                  ...entry,
                  quantity: Math.max(1, quantity),
                }
              : entry,
          )
          .filter((entry) => entry.quantity > 0),
      );
    };

    const clearCart = () => {
      setItems([]);
    };

    const setSize = (id: string, size: string) => {
      setItems((current) =>
        current.map((entry) =>
          entry.id === id
            ? {
                ...entry,
                size,
              }
            : entry,
        ),
      );
    };

    const setColor = (id: string, color: string) => {
      setItems((current) =>
        current.map((entry) =>
          entry.id === id
            ? {
                ...entry,
                color,
              }
            : entry,
        ),
      );
    };

    const itemCount = items.reduce((sum, entry) => sum + entry.quantity, 0);
    const subtotal = items.reduce((sum, entry) => sum + entry.price * entry.quantity, 0);

    return {
      items,
      itemCount,
      subtotal,
      addItem,
      removeItem,
      setQuantity,
      setSize,
      setColor,
      clearCart,
    };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used within CartProvider");
  }

  return context;
}
