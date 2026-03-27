"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import type { Pengajar } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Pencil, Trash2 } from "lucide-react";

const schema = z.object({
  nama: z.string().min(1),
  nik: z.string().optional(),
  jabatan: z.string().optional(),
  user_id: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function PengajarManager({
  initialRows,
  sekolahId,
}: {
  initialRows: Pengajar[];
  sekolahId: string;
}) {
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Pengajar | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { nama: "", nik: "", jabatan: "", user_id: "" },
  });

  function openCreate() {
    setEditing(null);
    form.reset({ nama: "", nik: "", jabatan: "", user_id: "" });
    setOpen(true);
  }

  function openEdit(row: Pengajar) {
    setEditing(row);
    form.reset({
      nama: row.nama,
      nik: row.nik ?? "",
      jabatan: row.jabatan ?? "",
      user_id: row.user_id ?? "",
    });
    setOpen(true);
  }

  async function onSubmit(values: FormValues) {
    const supabase = createClient();
    const user_id =
      values.user_id && values.user_id.length > 0 ? values.user_id : null;
    if (editing) {
      const { error } = await supabase
        .from("pengajar")
        .update({
          nama: values.nama,
          nik: values.nik || null,
          jabatan: values.jabatan || null,
          user_id,
        })
        .eq("id", editing.id);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Pengajar diperbarui");
      setRows((r) =>
        r.map((x) =>
          x.id === editing.id
            ? {
                ...x,
                nama: values.nama,
                nik: values.nik || null,
                jabatan: values.jabatan || null,
                user_id,
              }
            : x
        )
      );
    } else {
      const { data, error } = await supabase
        .from("pengajar")
        .insert({
          sekolah_id: sekolahId,
          nama: values.nama,
          nik: values.nik || null,
          jabatan: values.jabatan || null,
          user_id,
        })
        .select()
        .single();
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Pengajar ditambahkan");
      setRows((r) => [...r, data as Pengajar]);
    }
    if (user_id) {
      const { error: pe } = await supabase
        .from("profiles")
        .update({ role: "pengajar", sekolah_id: sekolahId })
        .eq("id", user_id);
      if (pe) toast.message("Catatan: peran profil tidak diperbarui otomatis", { description: pe.message });
    }
    setOpen(false);
    router.refresh();
  }

  async function remove(id: string) {
    if (!confirm("Hapus pengajar?")) return;
    const supabase = createClient();
    const { error } = await supabase.from("pengajar").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Terhapus");
    setRows((r) => r.filter((x) => x.id !== id));
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={openCreate}>
          <Plus className="mr-2 size-4" />
          Tambah pengajar
        </Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit pengajar" : "Pengajar baru"}</DialogTitle>
          </DialogHeader>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="space-y-2">
              <Label>Nama</Label>
              <Input {...form.register("nama")} />
            </div>
            <div className="space-y-2">
              <Label>NIK</Label>
              <Input {...form.register("nik")} />
            </div>
            <div className="space-y-2">
              <Label>Jabatan</Label>
              <Input {...form.register("jabatan")} />
            </div>
            <div className="space-y-2">
              <Label>User ID (UUID akun guru, opsional)</Label>
              <Input placeholder="kosongkan jika belum ada akun" {...form.register("user_id")} />
            </div>
            <DialogFooter>
              <Button type="submit">Simpan</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>Jabatan</TableHead>
              <TableHead>User ID</TableHead>
              <TableHead className="w-[100px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  Belum ada data
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium">{row.nama}</TableCell>
                  <TableCell>{row.jabatan ?? "—"}</TableCell>
                  <TableCell className="max-w-[120px] truncate font-mono text-xs">
                    {row.user_id ?? "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(row)}>
                      <Pencil className="size-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => remove(row.id)}>
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
