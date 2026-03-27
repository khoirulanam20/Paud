"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import type { Cashflow, CashflowJenis } from "@/types/database";
import { uploadPublicFile, STORAGE_BUCKET } from "@/lib/upload";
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

const schema = z.object({
  jenis: z.enum(["pemasukan", "pengeluaran"]),
  jumlah: z
    .string()
    .min(1, "Wajib")
    .refine((s) => {
      const n = parseFloat(s.replace(",", "."));
      return !Number.isNaN(n) && n > 0;
    }, "Jumlah harus lebih dari 0"),
  keterangan: z.string().optional(),
  tanggal: z.string().min(1),
});

type FormValues = z.infer<typeof schema>;

export function CashflowManager({
  initialRows,
  sekolahId,
}: {
  initialRows: Cashflow[];
  sekolahId: string;
}) {
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Cashflow | null>(null);
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      jenis: "pemasukan",
      jumlah: "",
      keterangan: "",
      tanggal: new Date().toISOString().slice(0, 10),
    },
  });

  function openCreate() {
    setEditing(null);
    setFotoFile(null);
    form.reset({
      jenis: "pemasukan",
      jumlah: "",
      keterangan: "",
      tanggal: new Date().toISOString().slice(0, 10),
    });
    setOpen(true);
  }

  function openEdit(row: Cashflow) {
    setEditing(row);
    setFotoFile(null);
    form.reset({
      jenis: row.jenis,
      jumlah: String(row.jumlah),
      keterangan: row.keterangan ?? "",
      tanggal: row.tanggal,
    });
    setOpen(true);
  }

  async function onSubmit(values: FormValues) {
    const supabase = createClient();
    const jumlahNum = parseFloat(values.jumlah.replace(",", "."));

    if (editing) {
      let bukti_url = editing.bukti_url;
      if (fotoFile) {
        const path = `bukti-cashflow/${editing.id}/${crypto.randomUUID()}-${fotoFile.name}`;
        const { publicUrl, error } = await uploadPublicFile(supabase, path, fotoFile);
        if (error) {
          toast.error(error.message);
          return;
        }
        bukti_url = publicUrl;
      }
      const { error } = await supabase
        .from("cashflow")
        .update({
          jenis: values.jenis as CashflowJenis,
          jumlah: jumlahNum,
          keterangan: values.keterangan || null,
          tanggal: values.tanggal,
          bukti_url,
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
                jenis: values.jenis as CashflowJenis,
                jumlah: jumlahNum,
                keterangan: values.keterangan || null,
                tanggal: values.tanggal,
                bukti_url,
              }
            : x
        )
      );
    } else {
      const { data, error } = await supabase
        .from("cashflow")
        .insert({
          sekolah_id: sekolahId,
          jenis: values.jenis as CashflowJenis,
          jumlah: jumlahNum,
          keterangan: values.keterangan || null,
          tanggal: values.tanggal,
          bukti_url: null,
        })
        .select()
        .single();
      if (error) {
        toast.error(error.message);
        return;
      }
      let row = data as Cashflow;
      if (fotoFile) {
        const path = `bukti-cashflow/${row.id}/${crypto.randomUUID()}-${fotoFile.name}`;
        const { publicUrl, error: upErr } = await uploadPublicFile(supabase, path, fotoFile);
        if (upErr) {
          toast.error(upErr.message);
          return;
        }
        if (publicUrl) {
          await supabase.from("cashflow").update({ bukti_url: publicUrl }).eq("id", row.id);
          row = { ...row, bukti_url: publicUrl };
        }
      }
      setRows((r) => [row, ...r]);
    }
    toast.success("Tersimpan");
    setOpen(false);
    router.refresh();
  }

  async function remove(id: string) {
    if (!confirm("Hapus transaksi?")) return;
    const supabase = createClient();
    const { error } = await supabase.from("cashflow").delete().eq("id", id);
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
          Catat transaksi
        </Button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit transaksi" : "Transaksi baru"}</DialogTitle>
          </DialogHeader>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="space-y-2">
              <Label>Jenis</Label>
              <Select
                value={form.watch("jenis")}
                onValueChange={(v) => form.setValue("jenis", v as CashflowJenis)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pemasukan">Pemasukan</SelectItem>
                  <SelectItem value="pengeluaran">Pengeluaran</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Jumlah (Rp)</Label>
              <Input type="number" step="0.01" {...form.register("jumlah")} />
            </div>
            <div className="space-y-2">
              <Label>Tanggal</Label>
              <Input type="date" {...form.register("tanggal")} />
            </div>
            <div className="space-y-2">
              <Label>Keterangan</Label>
              <Textarea {...form.register("keterangan")} />
            </div>
            <div className="space-y-2">
              <Label>Bukti (opsional)</Label>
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
              <TableHead>Jenis</TableHead>
              <TableHead>Jumlah</TableHead>
              <TableHead className="w-[100px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  Kosong
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>{row.tanggal}</TableCell>
                  <TableCell className="capitalize">{row.jenis}</TableCell>
                  <TableCell>
                    Rp {Number(row.jumlah).toLocaleString("id-ID")}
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
