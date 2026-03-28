import { NextResponse } from "next/server";
import { getAdminSupabaseClient } from "../../_lib";

type Params = {
  params: {
    id: string;
  };
};

type UpdateMessageBody = {
  isRead?: boolean;
};

export async function PATCH(request: Request, { params }: Params) {
  const context = getAdminSupabaseClient(request);
  if (context.errorResponse) {
    return context.errorResponse;
  }

  const { supabase } = context;
  const messageId = params.id?.trim();

  if (!messageId) {
    return NextResponse.json({ message: "message id is required." }, { status: 400 });
  }

  let body: UpdateMessageBody;
  try {
    body = (await request.json()) as UpdateMessageBody;
  } catch {
    return NextResponse.json({ message: "Invalid JSON payload." }, { status: 400 });
  }

  if (typeof body.isRead !== "boolean") {
    return NextResponse.json({ message: "isRead must be boolean." }, { status: 400 });
  }

  const { error } = await supabase.from("messages").update({ is_read: body.isRead }).eq("id", messageId);

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 400 });
  }

  return NextResponse.json({ message: "Message updated successfully." });
}
