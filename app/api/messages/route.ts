import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

type MessagePayload = {
  name?: string;
  email?: string;
  message?: string;
};

export async function POST(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.json({ message: "Supabase configuration is missing." }, { status: 500 });
  }

  let body: MessagePayload;
  try {
    body = (await request.json()) as MessagePayload;
  } catch {
    return NextResponse.json({ message: "Invalid JSON payload." }, { status: 400 });
  }

  const name = body.name?.trim();
  const email = body.email?.trim().toLowerCase();
  const message = body.message?.trim();

  if (!name || !email || !message) {
    return NextResponse.json({ message: "name, email, and message are required." }, { status: 400 });
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { error } = await supabase.from("messages").insert({
    name,
    email,
    message,
    is_read: false,
  });

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 400 });
  }

  return NextResponse.json({ message: "Message submitted successfully." }, { status: 201 });
}
