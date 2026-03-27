"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import type { Anak } from "@/types/database";
import { uploadPublicFile, STORAGE_BUCKET } from "@/lib/upload";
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
import { Plus, Pencil, Trash2, Link2 } from "lucide-react";

const schema = z.object({
  nama: z.string().min(1),
  tanggal_lahir: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function AnakManager({ initialRows, sekolahId }: { initialRows: Anak[]; sekolahId: string }) {
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);
  const [open, setOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [editing, setEditing] = useState<Anak | null>(null);
  const [linkAnakId, setLinkAnakId] = useState<string | null>(null);
  const [parentUserId, setParentUserId] = useState("");
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { nama: "", tanggal_lahir: "" },
  });

  function openCreate() {
    setEditing(null);
    setFotoFile(null);
    form.reset({ nama: "", tanggal_lahir: "" });
    setOpen(true);
  }

  function openEdit(row: Anak) {
    setEditing(row);
    setFotoFile(null);
    form.reset({
      nama: row.nama,
      tanggal_lahir: row.tanggal_lahir ?? "",
    });
    setOpen(true);
  }

  async function onSubmit(values: FormValues) {
    const supabase = createClient();

    if (editing) {
      let foto_url: string | null = editing.foto_url;
      if (fotoFile) {
        const path = `foto-anak/${editing.id}/${crypto.randomUUID()}-${fotoFile.name}`;
        const { publicUrl, error } = await uploadPublicFile(supabase, path, fotoFile);
        if (error) {
          toast.error(error.message);
          return;
        }
        foto_url = publicUrl;
      }
      const { error } = await supabase
        .from("anak")
        .update({
          nama: values.nama,
          tanggal_lahir: values.tanggal_lahir || null,
          foto_url,
        })
        .eq("id", editing.id);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Data anak diperbarui");
      setRows((r) =>
        r.map((x) =>
          x.id === editing.id
            ? { ...x, ...values, tanggal_lahir: values.tanggal_lahir || null, foto_url }
            : x
        )
      );
    } else {
      const { data, error } = await supabase
        .from("anak")
        .insert({
          sekolah_id: sekolahId,
          nama: values.nama,
          tanggal_lahir: values.tanggal_lahir || null,
          foto_url: null,
        })
        .select()
        .single();
      if (error) {
        toast.error(error.message);
        return;
      }
      let row = data as Anak;
      if (fotoFile) {
        const path = `foto-anak/${row.id}/${crypto.randomUUID()}-${fotoFile.name}`;
        const { publicUrl, error: upErr } = await uploadPublicFile(supabase, path, fotoFile);
        if (upErr) {
          toast.error(upErr.message);
          return;
        }
        if (publicUrl) {
          await supabase.from("anak").update({ foto_url: publicUrl }).eq("id", row.id);
          row = { ...row, foto_url: publicUrl };
        }
      }
      toast.success("Anak ditambahkan");
      setRows((r) => [...r, row]);
    }
    setOpen(false);
    router.refresh();
  }

  async function remove(id: string) {
    if (!confirm("Hapus data anak?")) return;
    const supabase = createClient();
    const { error } = await supabase.from("anak").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Terhapus");
    setRows((r) => r.filter((x) => x.id !== id));
    router.refresh();
  }

  async function linkParent() {
    if (!linkAnakId || !parentUserId) return;
    const supabase = createClient();
    const { error } = await supabase.from("anak_orang_tua").insert({
      anak_id: linkAnakId,
      user_id: parentUserId,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Orang tua terhubung");
    setLinkOpen(false);
    setParentUserId("");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={openCreate}>
          <Plus className="mr-2 size-4" />
          Tambah anak
        </Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit anak" : "Anak baru"}</DialogTitle>
          </DialogHeader>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="space-y-2">
              <Label>Nama</Label>
              <Input {...form.register("nama")} />
            </div>
            <div className="space-y-2">
              <Label>Tanggal lahir</Label>
              <Input type="date" {...form.register("tanggal_lahir")} />
            </div>
            <div className="space-y-2">
              <Label>Foto (opsional)</Label>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => setFotoFile(e.target.files?.[0] ?? null)}
              />
              <p className="text-xs text-muted-foreground">Bucket: {STORAGE_BUCKET}</p>
            </div>
            <DialogFooter>
              <Button type="submit">Simpan</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={linkOpen} onOpenChange={setLinkOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hubungkan orang tua</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>User ID orang tua (UUID)</Label>
            <Input value={parentUserId} onChange={(e) => setParentUserId(e.target.value)} />
          </div>
          <DialogFooter>
            <Button onClick={linkParent}>Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>Lahir</TableHead>
              <TableHead className="w-[140px]" />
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
                  <TableCell>{row.tanggal_lahir ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Hubungkan ortu"
                      onClick={() => {
                        setLinkAnakId(row.id);
                        setLinkOpen(true);
                      }}
                    >
                      <Link2 className="size-4" />
                    </Button>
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
