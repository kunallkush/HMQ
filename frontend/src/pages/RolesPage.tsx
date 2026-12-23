import React, { useEffect, useState } from "react";
import { CheckSquare, Plus, ShieldCheck } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import {
  CommonCheckbox,
  CommonDataGrid,
  CommonInput,
  ConfirmDialog,
  GridColumn,
  PageHeader,
  RowActionButtons,
  SlideOverDrawer,
} from "@/components/ui";
import { COMMON_UI } from "@/theme/tokens";

export const RolesPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const [roles, setRoles] = useState<any[]>([]);
  const [modules, setModules] = useState<any[]>([]);
  const [permMap, setPermMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [meta, setMeta] = useState({ page: 1, limit: 10, totalRecords: 0, totalPages: 1 });
  const handleSortChange = (key: string) => { if (sortBy === key) setSortOrder((o) => (o === "asc" ? "desc" : "asc")); else { setSortBy(key); setSortOrder("asc"); } setPage(1); };
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<any | null>(null);
  const [roleName, setRoleName] = useState("");
  const [selectedPermIds, setSelectedPermIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [rRes, mRes] = await Promise.all([
        api.get("/roles", { params: { page, limit, search: search || undefined, sortBy, sortOrder } }),
        api.get("/roles/matrix"),
      ]);
      setRoles(rRes.data?.data || []);
      if (rRes.data?.meta) setMeta(rRes.data.meta);
      setModules(mRes.data?.data?.modules || []);
      const map: Record<string, string> = {};
      (mRes.data?.data?.permissions || []).forEach((p: any) => { map[p.name] = p._id; });
      setPermMap(map);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, [page, limit, search, sortBy, sortOrder]);

  const togglePerm = (permId?: string) => {
    if (!permId) return;
    setSelectedPermIds((prev) => (prev.includes(permId) ? prev.filter((id) => id !== permId) : [...prev, permId]));
  };

  const toggleModuleRow = (mod: any) => {
    const rowIds = mod.actions.map((act: string) => permMap[`${mod.key}.${act}`]).filter(Boolean);
    const allChecked = rowIds.every((id: string) => selectedPermIds.includes(id));
    setSelectedPermIds((prev) => (allChecked ? prev.filter((id) => !rowIds.includes(id)) : Array.from(new Set([...prev, ...rowIds]))));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleName.trim()) return toast.error("Role name is required");
    setSaving(true);
    try {
      if (editingRole) await api.put(`/roles/${editingRole._id}`, { name: roleName, permissions: selectedPermIds });
      else await api.post("/roles", { name: roleName, permissions: selectedPermIds });
      toast.success("Role matrix saved");
      setDrawerOpen(false);
      fetchAll();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const ALL_ACTIONS = ["view", "create", "edit", "delete", "submit", "approve", "post", "cancel", "import", "export", "print"];

  const columns: GridColumn[] = [
    { key: "srNo", title: "Sr.", width: 70, pinned: true, locked: true },
    { key: "name", sortable: true, title: "Role Name", width: 220, render: (row) => <div className="flex items-center gap-2 font-bold"><ShieldCheck size={15} className="text-[#2563EB]" /><span>{row.name}</span></div> },
    {
      key: "permissions", title: "Module Permissions Granted", width: 420,
      render: (row) => row.name.toLowerCase() === "admin/owner"
        ? <span className="px-2.5 py-1 rounded-full bg-blue-500/15 text-blue-600 text-xs font-bold">Full Unrestricted Access (*)</span>
        : <span className="text-xs font-semibold text-[var(--text-secondary)]">{(row.permissions || []).length} granular actions active</span>
    },
    ...(hasPermission("roles.edit") || hasPermission("roles.delete")
      ? [{
          key: "actions", title: "Actions", width: 120, align: "right" as const, pinned: "right" as const,
          render: (row: any) => (
            <RowActionButtons
              canEdit={hasPermission("roles.edit")}
              canDelete={hasPermission("roles.delete") && row.name.toLowerCase() !== "admin/owner"}
              onEdit={() => { setEditingRole(row); setRoleName(row.name); setSelectedPermIds((row.permissions || []).map((p: any) => p._id || p)); setDrawerOpen(true); }}
              onDelete={() => setDeleteTarget(row)}
              editTitle="Edit Role"
              deleteTitle="Delete Role"
            />
          ),
        }]
      : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="RBAC & MODULE MATRIX"
        title="Roles & Module Action Matrix"
        description="Configure module-wise View, Create, Edit, Delete, Submit, Approve, Post, Import, and Export permissions per role."
        actions={hasPermission("roles.create") && <button type="button" onClick={() => { setEditingRole(null); setRoleName(""); setSelectedPermIds([]); setDrawerOpen(true); }} className={COMMON_UI.pillBtnPrimary}><Plus size={15} /> Create Role</button>}
      />
      <CommonDataGrid gridId="hmq_roles_matrix" columns={columns} data={roles} loading={loading} searchValue={search} onSearchChange={(val) => { setSearch(val); setPage(1); }} onRefresh={fetchAll} sort={{ sortBy, sortOrder, onSortChange: handleSortChange }} pagination={{ meta, onPageChange: setPage, onLimitChange: (l) => { setLimit(l); setPage(1); }, pageSizeOptions: [10, 20, 50, 100] }} />

      <SlideOverDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editingRole ? `Edit Matrix: ${editingRole.name}` : "Create New Role"} maxWidthClass="max-w-4xl">
        <form onSubmit={handleSave} className="flex flex-col gap-5">
          <CommonInput label="Role Name" required value={roleName} onChange={(e) => setRoleName(e.target.value)} />
          <div className="overflow-x-auto rounded-2xl border border-[var(--border-color)]">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[var(--grid-header)] text-[#1E3A8A] dark:text-[#BFDBFE]">
                <tr>
                  <th className="p-3 font-bold">Module (Click row to toggle all)</th>
                  {ALL_ACTIONS.map((a) => <th key={a} className="p-2.5 text-center font-bold uppercase text-[10px]">{a}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {modules.map((mod: any) => (
                  <tr key={mod.key} className="hover:bg-[var(--bg-subtle)]/50">
                    <td className="p-3 font-bold whitespace-nowrap">
                      <button type="button" onClick={() => toggleModuleRow(mod)} className="inline-flex items-center gap-1.5 hover:text-[#2563EB] cursor-pointer">
                        <CheckSquare size={13} className="text-[#2563EB]" /><span>{mod.label}</span>
                      </button>
                    </td>
                    {ALL_ACTIONS.map((act) => {
                      const supported = mod.actions.includes(act);
                      const permId = permMap[`${mod.key}.${act}`];
                      return (
                        <td key={act} className="p-2.5 text-center">
                          {supported && permId ? (
                            <div className="inline-flex justify-center">
                              <CommonCheckbox checked={selectedPermIds.includes(permId)} onChange={() => togglePerm(permId)} />
                            </div>
                          ) : <span className="opacity-30">—</span>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={() => setDrawerOpen(false)} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" disabled={saving} className={COMMON_UI.pillBtnPrimary}>{saving ? "Saving..." : "Save Role Matrix"}</button>
          </div>
        </form>
      </SlideOverDrawer>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Role" description={`Delete role "${deleteTarget?.name}"?`} onClose={() => setDeleteTarget(null)} onConfirm={async () => { await api.delete(`/roles/${deleteTarget._id}`); toast.success("Deleted"); setDeleteTarget(null); fetchAll(); }} />
    </div>
  );
};
