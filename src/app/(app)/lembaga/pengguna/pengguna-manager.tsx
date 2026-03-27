"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import type { UserRole } from "@/types/database";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Pencil, Plus, UserMinus } from "lucide-react";

const SEKOLAH_NONE = "__none__";

export type LembagaPenggunaRow = {
  id: string;
  email: string | null;
  full_name: string | null;
  role: UserRole;
  sekolah_id: string | null;
  sekolah_nama: string | null;
};

const ROLE_OPTIONS_EDIT: { value: UserRole; label: string }[] = [
  { value: "lembaga_admin", label: "Admin lembaga" },
  { value: "admin_sekolah", label: "Admin sekolah" },
  { value: "pengajar", label: "Pengajar" },
  { value: "orang_tua", label: "Orang tua" },
];

const ROLE_OPTIONS_CREATE: { value: "admin_sekolah" | "pengajar" | "orang_tua"; label: string }[] = [
  { value: "admin_sekolah", label: "Admin sekolah" },
  { value: "pengajar", label: "Pengajar" },
  { value: "orang_tua", label: "Orang tua" },
];

function roleLabel(role: UserRole): string {
  return ROLE_OPTIONS_EDIT.find((r) => r.value === role)?.label ?? role;
}

function needsSekolah(role: UserRole): boolean {
  return role === "admin_sekolah" || role === "pengajar";
}

const editSchema = z
  .object({
    full_name: z.string(),
    role: z.enum(["lembaga_admin", "admin_sekolah", "pengajar", "orang_tua"]),
    sekolahId: z.string(),
  })
  .superRefine((data, ctx) => {
    if (!needsSekolah(data.role)) return;
    if (data.sekolahId === SEKOLAH_NONE) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pilih sekolah",
        path: ["sekolahId"],
      });
    }
  });

type EditFormValues = z.infer<typeof editSchema>;

const createSchema = z
  .object({
    email: z.string().email("Email tidak valid"),
    password: z.string().min(6, "Minimal 6 karakter"),
    full_name: z.string().optional(),
    role: z.enum(["admin_sekolah", "pengajar", "orang_tua"]),
    sekolahId: z.string(),
  })
  .superRefine((data, ctx) => {
    if (data.role === "orang_tua") return;
    if (data.sekolahId === SEKOLAH_NONE) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pilih sekolah",
        path: ["sekolahId"],
      });
    }
  });

type CreateFormValues = z.infer<typeof createSchema>;

export function PenggunaManager({
  initialRows,
  sekolahList,
  currentUserId,
  hasServiceRole,
}: {
  initialRows: LembagaPenggunaRow[];
  sekolahList: { id: string; nama: string }[];
  currentUserId: string;
  hasServiceRole: boolean;
}) {
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);

  useEffect(() => {
    setRows(initialRows);
  }, [initialRows]);
  const [editOpen, setEditOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<LembagaPenggunaRow | null>(null);

  const editForm = useForm<EditFormValues>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      full_name: "",
      role: "orang_tua",
      sekolahId: SEKOLAH_NONE,
    },
  });

  const createForm = useForm<CreateFormValues>({
    resolver: zodResolver(createSchema),
    defaultValues: {
      email: "",
      password: "",
      full_name: "",
      role: "pengajar",
      sekolahId: SEKOLAH_NONE,
    },
  });

  const editRole = editForm.watch("role");
  const createRole = createForm.watch("role");
  const editingIsSelf = editing?.id === currentUserId;

  function openEdit(row: LembagaPenggunaRow) {
    setEditing(row);
    editForm.reset({
      full_name: row.full_name ?? "",
      role: row.role,
      sekolahId: row.sekolah_id ?? SEKOLAH_NONE,
    });
    setEditOpen(true);
  }

  function openCreate() {
    createForm.reset({
      email: "",
      password: "",
      full_name: "",
      role: "pengajar",
      sekolahId: SEKOLAH_NONE,
    });
    setCreateOpen(true);
  }

  async function onEditSubmit(values: EditFormValues) {
    if (!editing) return;
    if (editingIsSelf && values.role !== "lembaga_admin") {
      toast.error("Anda tidak bisa mengubah peran sendiri dari admin lembaga.");
      return;
    }
    const supabase = createClient();
    const sekolah_id =
      values.role === "orang_tua" || values.role === "lembaga_admin"
        ? null
        : values.sekolahId;
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: values.full_name.trim() || null,
        role: values.role,
        sekolah_id,
      })
      .eq("id", editing.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Pengguna diperbarui");
    const sekolah_nama = sekolah_id ? sekolahList.find((s) => s.id === sekolah_id)?.nama ?? null : null;
    setRows((r) =>
      r.map((x) =>
        x.id === editing.id
          ? {
              ...x,
              full_name: values.full_name.trim() || null,
              role: values.role,
              sekolah_id,
              sekolah_nama,
            }
          : x
      )
    );
    setEditOpen(false);
    router.refresh();
  }

  async function onCreateSubmit(values: CreateFormValues) {
    const sekolah_id = values.role === "orang_tua" ? null : values.sekolahId;
    const res = await fetch("/api/lembaga/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: values.email.trim(),
        password: values.password,
        full_name: values.full_name?.trim() || undefined,
        role: values.role,
        sekolah_id,
      }),
    });
    const data = (await res.json()) as { error?: string | Record<string, string[]>; id?: string };
    if (!res.ok) {
      const msg =
        typeof data.error === "string"
          ? data.error
          : data.error
            ? JSON.stringify(data.error)
            : "Gagal membuat pengguna";
      toast.error(msg);
      return;
    }
    toast.success("Pengguna dibuat");
    setCreateOpen(false);
    router.refresh();
  }

  async function unassign(row: LembagaPenggunaRow) {
    if (row.id === currentUserId) {
      toast.error("Tidak bisa melepaskan diri sendiri.");
      return;
    }
    if (!confirm(`Lepas "${row.full_name || row.email || row.id}" dari lembaga? Akun tetap ada sebagai orang tua (tanpa yayasan).`)) {
      return;
    }
    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({
        role: "orang_tua",
        lembaga_id: null,
        sekolah_id: null,
      })
      .eq("id", row.id);
    if (error) {
      toast.error(
        error.message.includes("policy")
          ? `${error.message} — pastikan migrasi RLS "profiles_lembaga_admin_unassign" sudah dijalankan di Supabase.`
          : error.message
      );
      return;
    }
    toast.success("Pengguna dilepas dari lembaga");
    setRows((r) => r.filter((x) => x.id !== row.id));
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-muted-foreground text-sm">
          {hasServiceRole
            ? "Buat akun baru langsung dari sini, atau sunting pengguna yang sudah ada."
            : "Tambah akun dari sini memerlukan SUPABASE_SERVICE_ROLE_KEY di server (lihat SETUP.md). Pengguna yang sudah terdaftar tetap bisa disunting."}
        </div>
        <Button onClick={openCreate} disabled={!hasServiceRole}>
          <Plus className="mr-2 size-4" />
          Tambah pengguna
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Peran</TableHead>
              <TableHead>Sekolah</TableHead>
              <TableHead className="w-[120px] text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground text-center text-sm">
                  Belum ada pengguna di lembaga ini.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium">{row.full_name || "—"}</TableCell>
                  <TableCell className="text-muted-foreground max-w-[200px] truncate text-sm">
                    {row.email ?? "—"}
                  </TableCell>
                  <TableCell className="text-sm">{roleLabel(row.role)}</TableCell>
                  <TableCell className="text-sm">
                    {row.sekolah_nama ?? (row.sekolah_id ? row.sekolah_id : "—")}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button type="button" variant="ghost" size="icon-sm" onClick={() => openEdit(row)} title="Edit">
                        <Pencil className="size-4" />
                      </Button>
                      {row.id !== currentUserId && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => unassign(row)}
                          title="Lepas dari lembaga"
                        >
                          <UserMinus className="size-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit pengguna</DialogTitle>
          </DialogHeader>
          <form className="space-y-4" onSubmit={editForm.handleSubmit(onEditSubmit)}>
            <div className="space-y-2">
              <Label htmlFor="edit-full_name">Nama</Label>
              <Input id="edit-full_name" {...editForm.register("full_name")} />
            </div>
            <div className="space-y-2">
              <Label>Peran</Label>
              <Select
                value={editForm.watch("role")}
                disabled={editingIsSelf}
                onValueChange={(v) =>
                  editForm.setValue("role", v as UserRole, { shouldValidate: true })
                }
              >
                <SelectTrigger className="w-full" disabled={editingIsSelf}>
                  <SelectValue placeholder="Peran">
                    {(v) => (v ? roleLabel(v as UserRole) : "Peran")}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {ROLE_OPTIONS_EDIT.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {editingIsSelf && (
                <p className="text-muted-foreground text-xs">Peran Anda tidak bisa diubah dari sini.</p>
              )}
            </div>
            {needsSekolah(editRole) && (
              <div className="space-y-2">
                <Label>Sekolah</Label>
                <Select
                  value={editForm.watch("sekolahId")}
                  disabled={editingIsSelf}
                  onValueChange={(v) =>
                    editForm.setValue("sekolahId", v ?? SEKOLAH_NONE, { shouldValidate: true })
                  }
                >
                  <SelectTrigger className="w-full" disabled={editingIsSelf}>
                    <SelectValue placeholder="Pilih sekolah">
                      {(v) => {
                        if (!v || v === SEKOLAH_NONE) return "Pilih sekolah";
                        return sekolahList.find((s) => s.id === v)?.nama ?? v;
                      }}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={SEKOLAH_NONE}>Pilih sekolah</SelectItem>
                    {sekolahList.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {editForm.formState.errors.sekolahId && (
                  <p className="text-sm text-destructive">{editForm.formState.errors.sekolahId.message}</p>
                )}
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                Batal
              </Button>
              <Button type="submit">Simpan</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Pengguna baru</DialogTitle>
          </DialogHeader>
          <form className="space-y-4" onSubmit={createForm.handleSubmit(onCreateSubmit)}>
            <div className="space-y-2">
              <Label htmlFor="create-email">Email</Label>
              <Input id="create-email" type="email" autoComplete="off" {...createForm.register("email")} />
              {createForm.formState.errors.email && (
                <p className="text-sm text-destructive">{createForm.formState.errors.email.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-password">Password</Label>
              <Input id="create-password" type="password" autoComplete="new-password" {...createForm.register("password")} />
              {createForm.formState.errors.password && (
                <p className="text-sm text-destructive">{createForm.formState.errors.password.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-full_name">Nama (opsional)</Label>
              <Input id="create-full_name" {...createForm.register("full_name")} />
            </div>
            <div className="space-y-2">
              <Label>Peran</Label>
              <Select
                value={createForm.watch("role")}
                onValueChange={(v) =>
                  createForm.setValue("role", v as CreateFormValues["role"], { shouldValidate: true })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Peran">
                    {(v) => {
                      if (!v) return "Peran";
                      return ROLE_OPTIONS_CREATE.find((o) => o.value === v)?.label ?? v;
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {ROLE_OPTIONS_CREATE.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {createRole !== "orang_tua" && (
              <div className="space-y-2">
                <Label>Sekolah</Label>
                <Select
                  value={createForm.watch("sekolahId")}
                  onValueChange={(v) =>
                    createForm.setValue("sekolahId", v ?? SEKOLAH_NONE, { shouldValidate: true })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Pilih sekolah">
                      {(v) => {
                        if (!v || v === SEKOLAH_NONE) return "Pilih sekolah";
                        return sekolahList.find((s) => s.id === v)?.nama ?? v;
                      }}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={SEKOLAH_NONE}>Pilih sekolah</SelectItem>
                    {sekolahList.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {createForm.formState.errors.sekolahId && (
                  <p className="text-sm text-destructive">{createForm.formState.errors.sekolahId.message}</p>
                )}
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={sekolahList.length === 0 && createRole !== "orang_tua"}>
                Buat akun
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
