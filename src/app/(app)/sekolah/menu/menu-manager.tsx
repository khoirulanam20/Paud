"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import type { MenuMakanan } from "@/types/database";
import { uploadPublicFile, STORAGE_BUCKET } from "@/lib/upload";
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
  tanggal: z.string().min(1),
  judul: z.string().min(1),
  deskripsi: z.string().optional(),
  gizi_info: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function MenuManager({
  initialRows,
  sekolahId,
}: {
  initialRows: MenuMakanan[];
  sekolahId: string;
}) {
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<MenuMakanan | null>(null);
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { tanggal: "", judul: "", deskripsi: "", gizi_info: "" },
  });

  function openCreate() {
    setEditing(null);
    setFotoFile(null);
    form.reset({ tanggal: "", judul: "", deskripsi: "", gizi_info: "" });
    setOpen(true);
  }

  function openEdit(row: MenuMakanan) {
    setEditing(row);
    setFotoFile(null);
    form.reset({
      tanggal: row.tanggal,
      judul: row.judul,
      deskripsi: row.deskripsi ?? "",
      gizi_info: row.gizi_info ?? "",
    });
    setOpen(true);
  }

  async function onSubmit(values: FormValues) {
    const supabase = createClient();

    if (editing) {
      let foto_url = editing.foto_url;
      if (fotoFile) {
        const path = `foto-menu/${editing.id}/${crypto.randomUUID()}-${fotoFile.name}`;
        const { publicUrl, error } = await uploadPublicFile(supabase, path, fotoFile);
        if (error) {
          toast.error(error.message);
          return;
        }
        foto_url = publicUrl;
      }
      const { error } = await supabase
        .from("menu_makanan")
        .update({
          tanggal: values.tanggal,
          judul: values.judul,
          deskripsi: values.deskripsi || null,
          gizi_info: values.gizi_info || null,
          foto_url,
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
                ...values,
                deskripsi: values.deskripsi || null,
                gizi_info: values.gizi_info || null,
                foto_url,
              }
            : x
        )
      );
    } else {
      const { data, error } = await supabase
        .from("menu_makanan")
        .insert({
          sekolah_id: sekolahId,
          tanggal: values.tanggal,
          judul: values.judul,
          deskripsi: values.deskripsi || null,
          gizi_info: values.gizi_info || null,
          foto_url: null,
        })
        .select()
        .single();
      if (error) {
        toast.error(error.message);
        return;
      }
      let row = data as MenuMakanan;
      if (fotoFile) {
        const path = `foto-menu/${row.id}/${crypto.randomUUID()}-${fotoFile.name}`;
        const { publicUrl, error: upErr } = await uploadPublicFile(supabase, path, fotoFile);
        if (upErr) {
          toast.error(upErr.message);
          return;
        }
        if (publicUrl) {
          await supabase.from("menu_makanan").update({ foto_url: publicUrl }).eq("id", row.id);
          row = { ...row, foto_url: publicUrl };
        }
      }
      setRows((r) => [row, ...r]);
    }
    toast.success("Tersimpan");
    setOpen(false);
    router.refresh();
  }

  async function remove(id: string) {
    if (!confirm("Hapus menu?")) return;
    const supabase = createClient();
    const { error } = await supabase.from("menu_makanan").delete().eq("id", id);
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
          Tambah menu
        </Button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit menu" : "Menu baru"}</DialogTitle>
          </DialogHeader>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="space-y-2">
              <Label>Tanggal</Label>
              <Input type="date" {...form.register("tanggal")} />
            </div>
            <div className="space-y-2">
              <Label>Judul</Label>
              <Input {...form.register("judul")} />
            </div>
            <div className="space-y-2">
              <Label>Deskripsi</Label>
              <Textarea {...form.register("deskripsi")} />
            </div>
            <div className="space-y-2">
              <Label>Info gizi</Label>
              <Textarea {...form.register("gizi_info")} />
            </div>
            <div className="space-y-2">
              <Label>Foto (opsional)</Label>
              <Input type="file" accept="image/*" onChange={(e) => setFotoFile(e.target.files?.[0] ?? null)} />
              <p className="text-xs text-muted-foreground">{STORAGE_BUCKET}</p>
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
              <TableHead>Tanggal</TableHead>
              <TableHead>Judul</TableHead>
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
                  <TableCell>{row.tanggal}</TableCell>
                  <TableCell className="font-medium">{row.judul}</TableCell>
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
