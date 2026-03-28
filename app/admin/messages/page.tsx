"use client";

import { useCallback, useEffect, useState } from "react";
import { useAdminAuth } from "../components/admin-auth";
import { adminRequest } from "../components/admin-api";

type Message = {
  id: string;
  name: string;
  email: string;
  message: string;
  is_read: boolean;
  created_at: string;
};

export default function AdminMessagesPage() {
  const { adminKey } = useAdminAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  const loadMessages = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const payload = await adminRequest<{ messages: Message[] }>("/api/admin/messages", adminKey);
      setMessages(payload.messages);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load messages");
    } finally {
      setLoading(false);
    }
  }, [adminKey]);

  useEffect(() => {
    if (!adminKey) return;
    void loadMessages();
  }, [adminKey, loadMessages]);

  useEffect(() => {
    if (!adminKey) {
      return;
    }

    const interval = window.setInterval(() => {
      void loadMessages();
    }, 15000);

    return () => window.clearInterval(interval);
  }, [adminKey, loadMessages]);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timeout = window.setTimeout(() => setToast(""), 2400);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const toggleRead = async (message: Message) => {
    try {
      await adminRequest<{ message: string }>(`/api/admin/messages/${message.id}`, adminKey, {
        method: "PATCH",
        body: JSON.stringify({ isRead: !message.is_read }),
      });
      setMessages((current) => current.map((item) => (item.id === message.id ? { ...item, is_read: !item.is_read } : item)));
      setToast(`Message marked as ${message.is_read ? "unread" : "read"}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update message");
    }
  };

  return (
    <div>
      <p className="font-poppins text-[0.64rem] uppercase tracking-[0.18em] text-[#c18c72]">Inbox</p>
      <h1 className="mt-1 font-playfair text-3xl text-[#2d2d2d]">Messages</h1>

      {toast ? <p className="mt-3 font-poppins text-xs text-[#2f8f5a]">{toast}</p> : null}

      {loading ? <p className="mt-4 font-poppins text-sm text-[#6a625a]">Loading messages...</p> : null}
      {error ? <p className="mt-4 font-poppins text-sm text-[#b03a3a]">{error}</p> : null}

      {!loading && !error ? (
        <div className="mt-4 rounded-2xl border border-[#2d2d2d]/10 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-[#f8f5f0] text-[#6a625a] font-poppins text-[0.64rem] uppercase tracking-[0.12em]">
              <tr>
                <th className="px-3 py-2 text-left">Name</th>
                <th className="px-3 py-2 text-left">Email</th>
                <th className="px-3 py-2 text-left">Message</th>
                <th className="px-3 py-2 text-left">Date</th>
                <th className="px-3 py-2 text-left">Action</th>
              </tr>
            </thead>
            <tbody>
              {messages.map((message) => (
                <tr key={message.id} className="border-t border-[#2d2d2d]/10 font-poppins text-xs text-[#2d2d2d] align-top">
                  <td className="px-3 py-2 whitespace-nowrap">{message.name}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{message.email}</td>
                  <td className="px-3 py-2 min-w-[260px]">{message.message}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{new Date(message.created_at).toLocaleDateString()}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => void toggleRead(message)}
                      className="rounded-lg border border-[#2d2d2d]/15 px-2.5 py-1 text-[0.62rem] uppercase tracking-[0.12em] hover:border-[#c18c72] hover:text-[#c18c72]"
                    >
                      Mark as {message.is_read ? "Unread" : "Read"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
