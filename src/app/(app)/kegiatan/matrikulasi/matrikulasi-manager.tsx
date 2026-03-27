"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import type { Matrikulasi } from "@/types/database";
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
  aspek: z.string().min(1),
  tujuan: z.string().optional(),
  strategi: z.string().optional(),
  indikator: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function MatrikulasiManager({
  initialRows,
  sekolahId,
  canMutate,
}: {
  initialRows: Matrikulasi[];
  sekolahId: string;
  canMutate: boolean;
}) {
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Matrikulasi | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { aspek: "", tujuan: "", strategi: "", indikator: "" },
  });

  function openCreate() {
    setEditing(null);
    form.reset({ aspek: "", tujuan: "", strategi: "", indikator: "" });
    setOpen(true);
  }

  function openEdit(row: Matrikulasi) {
    setEditing(row);
    form.reset({
      aspek: row.aspek,
      tujuan: row.tujuan ?? "",
      strategi: row.strategi ?? "",
      indikator: row.indikator ?? "",
    });
    setOpen(true);
  }

  async function onSubmit(values: FormValues) {
    if (!canMutate) return;
    const supabase = createClient();
    if (editing) {
      const { error } = await supabase
        .from("matrikulasi")
        .update({
          aspek: values.aspek,
          tujuan: values.tujuan || null,
          strategi: values.strategi || null,
          indikator: values.indikator || null,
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
                aspek: values.aspek,
                tujuan: values.tujuan || null,
                strategi: values.strategi || null,
                indikator: values.indikator || null,
              }
            : x
        )
      );
    } else {
      const { data, error } = await supabase
        .from("matrikulasi")
        .insert({
          sekolah_id: sekolahId,
          aspek: values.aspek,
          tujuan: values.tujuan || null,
          strategi: values.strategi || null,
          indikator: values.indikator || null,
        })
        .select()
        .single();
      if (error) {
        toast.error(error.message);
        return;
      }
      setRows((r) => [...r, data as Matrikulasi]);
    }
    toast.success("Tersimpan");
    setOpen(false);
    router.refresh();
  }

  async function remove(id: string) {
    if (!canMutate) return;
    if (!confirm("Hapus?")) return;
    const supabase = createClient();
    const { error } = await supabase.from("matrikulasi").delete().eq("id", id);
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
            Tambah
          </Button>
        </div>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit matrikulasi" : "Baru"}</DialogTitle>
          </DialogHeader>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="space-y-2">
              <Label>Aspek</Label>
              <Input {...form.register("aspek")} disabled={!canMutate} />
            </div>
            <div className="space-y-2">
              <Label>Tujuan</Label>
              <Textarea {...form.register("tujuan")} disabled={!canMutate} />
            </div>
            <div className="space-y-2">
              <Label>Strategi</Label>
              <Textarea {...form.register("strategi")} disabled={!canMutate} />
            </div>
            <div className="space-y-2">
              <Label>Indikator</Label>
              <Textarea {...form.register("indikator")} disabled={!canMutate} />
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
              <TableHead>Aspek</TableHead>
              <TableHead>Indikator</TableHead>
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
                  <TableCell className="font-medium">{row.aspek}</TableCell>
                  <TableCell className="max-w-md text-sm text-muted-foreground">
                    {row.indikator ?? "—"}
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
