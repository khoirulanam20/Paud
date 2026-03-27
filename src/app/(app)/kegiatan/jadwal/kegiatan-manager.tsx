"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import type { Kegiatan } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

const MATRIK_NONE = "_none";

const schema = z.object({
  nama: z.string().min(1),
  deskripsi: z.string().optional(),
  tanggal_mulai: z.string().optional(),
  tanggal_selesai: z.string().optional(),
  matrikulasi_id: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function KegiatanManager({
  initialRows,
  sekolahId,
  matrikulasiOptions,
  canMutate,
}: {
  initialRows: Kegiatan[];
  sekolahId: string;
  matrikulasiOptions: { id: string; aspek: string; indikator: string | null }[];
  canMutate: boolean;
}) {
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Kegiatan | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      nama: "",
      deskripsi: "",
      tanggal_mulai: "",
      tanggal_selesai: "",
      matrikulasi_id: "",
    },
  });

  function openCreate() {
    setEditing(null);
    form.reset({
      nama: "",
      deskripsi: "",
      tanggal_mulai: "",
      tanggal_selesai: "",
      matrikulasi_id: "",
    });
    setOpen(true);
  }

  function openEdit(row: Kegiatan) {
    setEditing(row);
    form.reset({
      nama: row.nama,
      deskripsi: row.deskripsi ?? "",
      tanggal_mulai: row.tanggal_mulai ?? "",
      tanggal_selesai: row.tanggal_selesai ?? "",
      matrikulasi_id: row.matrikulasi_id ?? "",
    });
    setOpen(true);
  }

  const matrikulasiField = form.watch("matrikulasi_id");

  async function onSubmit(values: FormValues) {
    if (!canMutate) return;
    const supabase = createClient();
    const matrikulasi_id = values.matrikulasi_id ? values.matrikulasi_id : null;

    if (editing) {
      const { error } = await supabase
        .from("kegiatan")
        .update({
          nama: values.nama,
          deskripsi: values.deskripsi || null,
          tanggal_mulai: values.tanggal_mulai || null,
          tanggal_selesai: values.tanggal_selesai || null,
          matrikulasi_id,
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
                deskripsi: values.deskripsi || null,
                tanggal_mulai: values.tanggal_mulai || null,
                tanggal_selesai: values.tanggal_selesai || null,
                matrikulasi_id,
              }
            : x
        )
      );
    } else {
      const { data, error } = await supabase
        .from("kegiatan")
        .insert({
          sekolah_id: sekolahId,
          nama: values.nama,
          deskripsi: values.deskripsi || null,
          tanggal_mulai: values.tanggal_mulai || null,
          tanggal_selesai: values.tanggal_selesai || null,
          matrikulasi_id,
        })
        .select()
        .single();
      if (error) {
        toast.error(error.message);
        return;
      }
      setRows((r) => [data as Kegiatan, ...r]);
    }
    toast.success("Tersimpan");
    setOpen(false);
    router.refresh();
  }

  async function remove(id: string) {
    if (!canMutate) return;
    if (!confirm("Hapus kegiatan?")) return;
    const supabase = createClient();
    const { error } = await supabase.from("kegiatan").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    setRows((r) => r.filter((x) => x.id !== id));
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {canMutate && (
        <div className="flex justify-end">
          <Button onClick={openCreate}>
            <Plus className="mr-2 size-4" />
            Tambah kegiatan
          </Button>
        </div>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit kegiatan" : "Kegiatan baru"}</DialogTitle>
          </DialogHeader>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="space-y-2">
              <Label>Nama</Label>
              <Input {...form.register("nama")} disabled={!canMutate} />
            </div>
            <div className="space-y-2">
              <Label>Deskripsi</Label>
              <Textarea {...form.register("deskripsi")} disabled={!canMutate} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">
                <Label>Mulai</Label>
                <Input type="date" {...form.register("tanggal_mulai")} disabled={!canMutate} />
              </div>
              <div className="space-y-2">
                <Label>Selesai</Label>
                <Input type="date" {...form.register("tanggal_selesai")} disabled={!canMutate} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Matrikulasi</Label>
              <Select
                value={matrikulasiField ? matrikulasiField : MATRIK_NONE}
                onValueChange={(v) =>
                  form.setValue(
                    "matrikulasi_id",
                    !v || v === MATRIK_NONE ? "" : v,
                    { shouldValidate: true }
                  )
                }
                disabled={!canMutate}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Opsional" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={MATRIK_NONE}>—</SelectItem>
                  {matrikulasiOptions.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.aspek}
                      {m.indikator ? ` · ${m.indikator.slice(0, 40)}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {canMutate && (
              <DialogFooter>
                <Button type="submit">Simpan</Button>
              </DialogFooter>
            )}
          </form>
        </DialogContent>
      </Dialog>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>Periode</TableHead>
              {canMutate && <TableHead className="w-[100px]" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canMutate ? 3 : 2} className="text-center text-muted-foreground">
                  Kosong
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <span className="font-medium">{row.nama}</span>
                    {row.deskripsi && (
                      <p className="text-muted-foreground mt-1 text-xs">{row.deskripsi}</p>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {row.tanggal_mulai ?? "—"} → {row.tanggal_selesai ?? "—"}
                  </TableCell>
                  {canMutate && (
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(row)}>
                        <Pencil className="size-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => remove(row.id)}>
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
