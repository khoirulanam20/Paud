"use client";

import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import { uploadPublicFile, STORAGE_BUCKET } from "@/lib/upload";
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
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useState } from "react";

const SELECT_NONE = "_none";

const schema = z.object({
  anak_id: z
    .string()
    .refine((s) => s !== SELECT_NONE, "Pilih anak")
    .pipe(z.uuid()),
  kegiatan_id: z.string().optional(),
  matrikulasi_id: z.string().optional(),
  deskripsi: z.string().min(1),
});

type FormValues = z.infer<typeof schema>;

export function PencapaianForm({
  anakList,
  kegiatanList,
  matrikulasiList,
  pengajarId,
}: {
  anakList: { id: string; nama: string }[];
  kegiatanList: { id: string; nama: string }[];
  matrikulasiList: { id: string; aspek: string; indikator: string | null }[];
  pengajarId: string | null;
  sekolahId: string;
}) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      anak_id: SELECT_NONE,
      kegiatan_id: "",
      matrikulasi_id: "",
      deskripsi: "",
    },
  });

  async function onSubmit(values: FormValues) {
    setLoading(true);
    try {
      const supabase = createClient();
      const kegiatan_id = values.kegiatan_id ? values.kegiatan_id : null;
      const matrikulasi_id = values.matrikulasi_id ? values.matrikulasi_id : null;

      const { data: inserted, error } = await supabase
        .from("pencapaian")
        .insert({
          anak_id: values.anak_id,
          kegiatan_id,
          matrikulasi_id,
          pengajar_id: pengajarId,
          deskripsi: values.deskripsi,
          foto_url: null,
        })
        .select("id")
        .single();

      if (error) {
        toast.error(error.message);
        return;
      }

      let foto_url: string | null = null;
      if (file && inserted?.id) {
        const path = `foto-kegiatan/${inserted.id}/${crypto.randomUUID()}-${file.name}`;
        const { publicUrl, error: upErr } = await uploadPublicFile(supabase, path, file);
        if (upErr) {
          toast.error(upErr.message);
          return;
        }
        foto_url = publicUrl;
        await supabase.from("pencapaian").update({ foto_url }).eq("id", inserted.id);
      }

      toast.success("Pencapaian tersimpan");
      form.reset({
        anak_id: SELECT_NONE,
        kegiatan_id: "",
        matrikulasi_id: "",
        deskripsi: "",
      });
      setFile(null);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  const anakId = form.watch("anak_id");
  const kegiatanId = form.watch("kegiatan_id");
  const matrikulasiId = form.watch("matrikulasi_id");

  return (
    <form className="max-w-lg space-y-4 rounded-lg border p-4" onSubmit={form.handleSubmit(onSubmit)}>
      <div className="space-y-2">
        <Label>Anak</Label>
        <Select
          value={anakId || SELECT_NONE}
          onValueChange={(v) =>
            form.setValue("anak_id", v ?? SELECT_NONE, { shouldValidate: true })
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Pilih anak" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={SELECT_NONE}>Pilih anak</SelectItem>
            {anakList.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.nama}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Kegiatan (opsional)</Label>
        <Select
          value={kegiatanId ? kegiatanId : SELECT_NONE}
          onValueChange={(v) =>
            form.setValue("kegiatan_id", !v || v === SELECT_NONE ? "" : v, {
              shouldValidate: true,
            })
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="—" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={SELECT_NONE}>—</SelectItem>
            {kegiatanList.map((k) => (
              <SelectItem key={k.id} value={k.id}>
                {k.nama}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Indikator / matrikulasi (opsional)</Label>
        <Select
          value={matrikulasiId ? matrikulasiId : SELECT_NONE}
          onValueChange={(v) =>
            form.setValue("matrikulasi_id", !v || v === SELECT_NONE ? "" : v, {
              shouldValidate: true,
            })
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="—" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={SELECT_NONE}>—</SelectItem>
            {matrikulasiList.map((m) => (
              <SelectItem key={m.id} value={m.id}>
                {m.aspek}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Deskripsi capaian</Label>
        <Textarea {...form.register("deskripsi")} rows={4} />
      </div>
      <div className="space-y-2">
        <Label>Foto bukti (opsional)</Label>
        <Input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <p className="text-xs text-muted-foreground">{STORAGE_BUCKET}</p>
      </div>
      <Button type="submit" disabled={loading || anakList.length === 0}>
        {loading ? "Menyimpan…" : "Simpan"}
      </Button>
    </form>
  );
}
