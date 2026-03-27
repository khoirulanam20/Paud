"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import type { Sekolah } from "@/types/database";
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
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";

const schema = z.object({
  nama: z.string().min(1, "Wajib"),
  alamat: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function SekolahTable({
  initialRows,
  lembagaId,
}: {
  initialRows: Sekolah[];
  lembagaId: string;
}) {
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Sekolah | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { nama: "", alamat: "" },
  });

  function openCreate() {
    setEditing(null);
    form.reset({ nama: "", alamat: "" });
    setOpen(true);
  }

  function openEdit(row: Sekolah) {
    setEditing(row);
    form.reset({ nama: row.nama, alamat: row.alamat ?? "" });
    setOpen(true);
  }

  async function onSubmit(values: FormValues) {
    const supabase = createClient();
    if (editing) {
      const { error } = await supabase
        .from("sekolah")
        .update({ nama: values.nama, alamat: values.alamat || null })
        .eq("id", editing.id);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Sekolah diperbarui");
      setRows((r) => r.map((x) => (x.id === editing.id ? { ...x, ...values, alamat: values.alamat || null } : x)));
    } else {
      const { data, error } = await supabase
        .from("sekolah")
        .insert({ lembaga_id: lembagaId, nama: values.nama, alamat: values.alamat || null })
        .select()
        .single();
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Sekolah ditambahkan");
      setRows((r) => [...r, data as Sekolah]);
    }
    setOpen(false);
    router.refresh();
  }

  async function remove(id: string) {
    if (!confirm("Hapus sekolah ini?")) return;
    const supabase = createClient();
    const { error } = await supabase.from("sekolah").delete().eq("id", id);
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
          Tambah sekolah
        </Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? "Edit sekolah" : "Sekolah baru"}</DialogTitle>
            </DialogHeader>
            <form
              className="space-y-4"
              onSubmit={form.handleSubmit(onSubmit)}
            >
              <div className="space-y-2">
                <Label>Nama</Label>
                <Input {...form.register("nama")} />
                {form.formState.errors.nama && (
                  <p className="text-sm text-destructive">{form.formState.errors.nama.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Alamat</Label>
                <Input {...form.register("alamat")} />
              </div>
              <DialogFooter>
                <Button type="submit">Simpan</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>Alamat</TableHead>
              <TableHead className="w-[100px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center text-muted-foreground">
                  Belum ada data
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium">{row.nama}</TableCell>
                  <TableCell>{row.alamat ?? "—"}</TableCell>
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
