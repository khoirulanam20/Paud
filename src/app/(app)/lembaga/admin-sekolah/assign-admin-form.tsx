"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

/** Placeholder agar Select selalu controlled (bukan undefined). */
const SEKOLAH_NONE = "__none__";

const schema = z.object({
  userId: z.string().uuid("UUID tidak valid"),
  sekolahId: z
    .string()
    .refine((s) => s !== SEKOLAH_NONE, "Pilih sekolah")
    .pipe(z.uuid("Pilih sekolah")),
});

type FormValues = z.infer<typeof schema>;

export function AssignAdminForm({
  lembagaId,
  sekolahList,
}: {
  lembagaId: string;
  sekolahList: { id: string; nama: string }[];
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { userId: "", sekolahId: SEKOLAH_NONE },
  });

  async function onSubmit(values: FormValues) {
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({
          role: "admin_sekolah",
          lembaga_id: lembagaId,
          sekolah_id: values.sekolahId,
        })
        .eq("id", values.userId);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Admin sekolah diperbarui");
      form.reset({ userId: "", sekolahId: SEKOLAH_NONE });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="max-w-md space-y-4 rounded-lg border p-4" onSubmit={form.handleSubmit(onSubmit)}>
      <div className="space-y-2">
        <Label htmlFor="userId">User ID (UUID)</Label>
        <Input id="userId" placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" {...form.register("userId")} />
        {form.formState.errors.userId && (
          <p className="text-sm text-destructive">{form.formState.errors.userId.message}</p>
        )}
      </div>
      <div className="space-y-2">
        <Label>Sekolah</Label>
        <Select
          value={form.watch("sekolahId")}
          onValueChange={(v) =>
            form.setValue("sekolahId", v ?? SEKOLAH_NONE, { shouldValidate: true })
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Pilih unit sekolah">
              {(v) => {
                if (!v || v === SEKOLAH_NONE) return "Pilih unit sekolah";
                return sekolahList.find((s) => s.id === v)?.nama ?? v;
              }}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={SEKOLAH_NONE}>Pilih unit sekolah</SelectItem>
            {sekolahList.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.nama}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {form.formState.errors.sekolahId && (
          <p className="text-sm text-destructive">{form.formState.errors.sekolahId.message}</p>
        )}
      </div>
      <Button type="submit" disabled={loading || sekolahList.length === 0}>
        {loading ? "Menyimpan…" : "Tetapkan admin"}
      </Button>
    </form>
  );
}
