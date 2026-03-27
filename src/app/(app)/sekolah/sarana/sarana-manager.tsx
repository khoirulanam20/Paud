"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import type { Sarana } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  kondisi: z.string().optional(),
  keterangan: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function SaranaManager({
  initialRows,
  sekolahId,
}: {
  initialRows: Sarana[];
  sekolahId: string;
}) {
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Sarana | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { nama: "", kondisi: "", keterangan: "" },
  });

  function openCreate() {
    setEditing(null);
    form.reset({ nama: "", kondisi: "", keterangan: "" });
    setOpen(true);
  }

  function openEdit(row: Sarana) {
    setEditing(row);
    form.reset({
      nama: row.nama,
      kondisi: row.kondisi ?? "",
      keterangan: row.keterangan ?? "",
    });
    setOpen(true);
  }

  async function onSubmit(values: FormValues) {
    const supabase = createClient();
    if (editing) {
      const { error } = await supabase
        .from("sarana")
        .update({
          nama: values.nama,
          kondisi: values.kondisi || null,
          keterangan: values.keterangan || null,
        })
        .eq("id", editing.id);
      if (error) {
        toast.error(error.message);
        return;
      }
      setRows((r) =>
        r.map((x) =>
          x.id === editing.id
            ? {
                ...x,
                nama: values.nama,
                kondisi: values.kondisi || null,
                keterangan: values.keterangan || null,
              }
            : x
        )
      );
    } else {
      const { data, error } = await supabase
        .from("sarana")
        .insert({
          sekolah_id: sekolahId,
          nama: values.nama,
          kondisi: values.kondisi || null,
          keterangan: values.keterangan || null,
        })
        .select()
        .single();
      if (error) {
        toast.error(error.message);
        return;
      }
      setRows((r) => [...r, data as Sarana]);
    }
    toast.success("Tersimpan");
    setOpen(false);
    router.refresh();
  }

  async function remove(id: string) {
    if (!confirm("Hapus?")) return;
    const supabase = createClient();
    const { error } = await supabase.from("sarana").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    setRows((r) => r.filter((x) => x.id !== id));
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={openCreate}>
          <Plus className="mr-2 size-4" />
          Tambah
        </Button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit sarana" : "Sarana baru"}</DialogTitle>
          </DialogHeader>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="space-y-2">
              <Label>Nama</Label>
              <Input {...form.register("nama")} />
            </div>
            <div className="space-y-2">
              <Label>Kondisi</Label>
              <Input {...form.register("kondisi")} />
            </div>
            <div className="space-y-2">
              <Label>Keterangan</Label>
              <Textarea {...form.register("keterangan")} />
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
              <TableHead>Kondisi</TableHead>
              <TableHead className="w-[100px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center text-muted-foreground">
                  Kosong
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium">{row.nama}</TableCell>
                  <TableCell>{row.kondisi ?? "—"}</TableCell>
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
