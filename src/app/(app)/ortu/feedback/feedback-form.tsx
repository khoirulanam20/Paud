"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";

/** Agar Select selalu controlled (bukan undefined). */
const SEKOLAH_NONE = "__none__";

function resolveDefaultSekolahId(
  defaultSekolahId: string,
  schoolList: { id: string }[]
): string {
  if (defaultSekolahId && schoolList.some((s) => s.id === defaultSekolahId)) {
    return defaultSekolahId;
  }
  return SEKOLAH_NONE;
}

const schema = z.object({
  isi: z.string().min(3, "Tulis pesan Anda"),
  sekolah_id: z.string(),
  kirimKeLembaga: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

export function FeedbackForm({
  schools,
  defaultSekolahId,
  lembagaId,
}: {
  schools: { id: string; nama: string; lembaga_id: string }[];
  defaultSekolahId: string;
  lembagaId: string | null;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const initialSekolah = resolveDefaultSekolahId(defaultSekolahId, schools);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      isi: "",
      sekolah_id: initialSekolah,
      kirimKeLembaga: false,
    },
  });

  async function onSubmit(values: FormValues) {
    setLoading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Sesi habis");
        return;
      }
      const schoolPick =
        values.sekolah_id !== SEKOLAH_NONE ? values.sekolah_id : null;
      const sekolah_id =
        values.kirimKeLembaga || !schoolPick ? null : schoolPick;
      const lembaga_id = values.kirimKeLembaga && lembagaId ? lembagaId : null;
      if (!sekolah_id && !lembaga_id) {
        toast.error("Pilih sekolah atau centang kirim ke lembaga");
        return;
      }
      const { error } = await supabase.from("kritik_saran").insert({
        user_id: user.id,
        isi: values.isi,
        sekolah_id,
        lembaga_id,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Terima kasih, masukan Anda terkirim");
      form.reset({
        isi: "",
        sekolah_id: resolveDefaultSekolahId(defaultSekolahId, schools),
        kirimKeLembaga: false,
      });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  if (schools.length === 0 && !lembagaId) {
    return (
      <p className="text-sm text-muted-foreground">
        Hubungkan anak ke akun Anda terlebih dahulu untuk mengirim masukan.
      </p>
    );
  }

  return (
    <form className="max-w-lg space-y-4 rounded-lg border p-4" onSubmit={form.handleSubmit(onSubmit)}>
      <div className="space-y-2">
        <Label>Pesan</Label>
        <Textarea rows={4} {...form.register("isi")} />
      </div>
      {schools.length > 0 && (
        <div className="space-y-2">
          <Label>Sekolah (jika ke cabang)</Label>
          <Select
            value={form.watch("sekolah_id")}
            onValueChange={(v) => form.setValue("sekolah_id", v ?? SEKOLAH_NONE)}
            disabled={form.watch("kirimKeLembaga")}
          >
            <SelectTrigger>
              <SelectValue placeholder="Pilih sekolah" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SEKOLAH_NONE}>Pilih sekolah</SelectItem>
              {schools.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.nama}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      {lembagaId && (
        <div className="flex items-center gap-2">
          <Checkbox
            id="lembaga"
            checked={form.watch("kirimKeLembaga")}
            onCheckedChange={(c) => form.setValue("kirimKeLembaga", c === true)}
          />
          <Label htmlFor="lembaga" className="font-normal">
            Kirim ke lembaga (yayasan)
          </Label>
        </div>
      )}
      <Button type="submit" disabled={loading}>
        {loading ? "Mengirim…" : "Kirim"}
      </Button>
    </form>
  );
}
