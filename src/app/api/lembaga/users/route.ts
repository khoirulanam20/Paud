import { createClient as createAdminClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

const bodySchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(6, "Password minimal 6 karakter"),
    full_name: z.string().optional(),
    role: z.enum(["admin_sekolah", "pengajar", "orang_tua"]),
    sekolah_id: z.string().uuid().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role !== "orang_tua" && !data.sekolah_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pilih sekolah untuk peran ini",
        path: ["sekolah_id"],
      });
    }
  });

export async function POST(request: Request) {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) {
    return NextResponse.json(
      {
        error:
          "SUPABASE_SERVICE_ROLE_KEY belum diatur di server. Gunakan pendaftaran manual lalu tetapkan peran di halaman Pengguna / Admin sekolah.",
      },
      { status: 501 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: me, error: meErr } = await supabase
    .from("profiles")
    .select("role, lembaga_id")
    .eq("id", user.id)
    .single();

  if (meErr || !me || me.role !== "lembaga_admin" || !me.lembaga_id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Body tidak valid" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { email, password, full_name, role, sekolah_id } = parsed.data;

  if (sekolah_id) {
    const { data: sk, error: skErr } = await supabase
      .from("sekolah")
      .select("id")
      .eq("id", sekolah_id)
      .eq("lembaga_id", me.lembaga_id)
      .maybeSingle();
    if (skErr || !sk) {
      return NextResponse.json({ error: "Sekolah tidak valid" }, { status: 400 });
    }
  }

  const { url } = getSupabasePublicEnv();
  const admin = createAdminClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: full_name ?? "" },
  });

  if (createErr || !created.user) {
    return NextResponse.json(
      { error: createErr?.message ?? "Gagal membuat pengguna" },
      { status: 400 }
    );
  }

  const { error: upErr } = await admin.from("profiles").update({
    email,
    full_name: full_name ?? "",
    role,
    lembaga_id: me.lembaga_id,
    sekolah_id: role === "orang_tua" ? null : sekolah_id ?? null,
  }).eq("id", created.user.id);

  if (upErr) {
    return NextResponse.json({ error: upErr.message }, { status: 400 });
  }

  return NextResponse.json({ id: created.user.id, email: created.user.email });
}
