import React, { useEffect, useState } from "react";
import { KeyRound, Plus, Shield } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import {
  CodePill,
  CommonCheckbox,
  CommonDataGrid,
  CommonInput,
  CommonSelect,
  ConfirmDialog,
  GridColumn,
  PageHeader,
  RowActionButtons,
  SlideOverDrawer,
} from "@/components/ui";
import { COMMON_UI } from "@/theme/tokens";

export const UsersPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [modules, setModules] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [shiftFilter, setShiftFilter] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [meta, setMeta] = useState({ page: 1, limit: 10, totalRecords: 0, totalPages: 1 });
  const handleSortChange = (key: string) => { if (sortBy === key) setSortOrder((o) => (o === "asc" ? "desc" : "asc")); else { setSortBy(key); setSortOrder("asc"); } setPage(1); };
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [form, setForm] = useState({
    employeeCode: "", fullName: "", email: "", phoneNumber: "", department: "Production",
    shift: "Day", role: "", password: "", isActive: true, grantedPermissions: [] as string[], revokedPermissions: [] as string[],
  });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [uRes, rRes, mRes] = await Promise.all([
        api.get("/users", { params: { page, limit, search: search || undefined, role: roleFilter || undefined, department: deptFilter || undefined, shift: shiftFilter || undefined, sortBy, sortOrder } }),
        api.get("/roles", { params: { limit: 100 } }),
        api.get("/roles/matrix"),
      ]);
      setUsers(uRes.data?.data || []);
      if (uRes.data?.meta) setMeta(uRes.data.meta);
      setRoles(rRes.data?.data || []);
      setModules(mRes.data?.data?.modules || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [page, limit, search, roleFilter, deptFilter, shiftFilter, sortBy, sortOrder]);

  const selectedRoleObj = roles.find((r) => r._id === form.role);
  const roleInheritedPerms = new Set((selectedRoleObj?.permissions || []).map((p: any) => (typeof p === "object" ? p.name : p)));
  const isOwnerRole = selectedRoleObj?.name?.toLowerCase() === "admin/owner";

  const isEffectiveChecked = (permName: string) => {
    if (isOwnerRole) return true;
    if (form.revokedPermissions.includes(permName)) return false;
    if (form.grantedPermissions.includes(permName)) return true;
    return roleInheritedPerms.has(permName);
  };

  const toggleUserAction = (permName: string) => {
    if (isOwnerRole) return;
    const inherited = roleInheritedPerms.has(permName);
    const active = isEffectiveChecked(permName);
    if (active) {
      if (inherited) setForm((p) => ({ ...p, revokedPermissions: Array.from(new Set([...p.revokedPermissions, permName])), grantedPermissions: p.grantedPermissions.filter((x) => x !== permName) }));
      else setForm((p) => ({ ...p, grantedPermissions: p.grantedPermissions.filter((x) => x !== permName) }));
    } else {
      if (inherited) setForm((p) => ({ ...p, revokedPermissions: p.revokedPermissions.filter((x) => x !== permName) }));
      else setForm((p) => ({ ...p, grantedPermissions: Array.from(new Set([...p.grantedPermissions, permName])), revokedPermissions: p.revokedPermissions.filter((x) => x !== permName) }));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingUser) await api.put(`/users/${editingUser._id}`, form);
      else await api.post("/users", form);
      toast.success("Employee & user-wise permissions saved");
      setDrawerOpen(false);
      loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const ALL_ACTIONS = ["view", "create", "edit", "delete", "submit", "approve", "post", "cancel", "import", "export", "print"];

  const columns: GridColumn[] = [
    { key: "employeeCode", sortable: true, title: "Emp ID", width: 120, pinned: true, locked: true, render: (r) => <CodePill code={r.employeeCode} /> },
    { key: "fullName", sortable: true, title: "Employee", width: 220, render: (r) => <div><div className="font-bold">{r.fullName}</div><div className="text-[11px] text-[var(--text-muted)]">{r.email}</div></div> },
    { key: "role", title: "Assigned Role", width: 170, render: (r) => <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#2563EB]/12 text-[#1D4ED8] dark:text-[#60A5FA] text-xs font-bold"><Shield size={12} /> {r.role?.name}</span> },
    { key: "department", sortable: true, title: "Dept / Shift", width: 160, render: (r) => `${r.department} (${r.shift})` },
    {
      key: "overrides", title: "User-Wise Overrides", width: 210,
      render: (r) => {
        const g = (r.grantedPermissions || []).length;
        const rev = (r.revokedPermissions || []).length;
        if (!g && !rev) return <span className="text-xs text-[var(--text-muted)]">Inherited from Role</span>;
        return (
          <div className="flex items-center gap-1.5 text-[11px] font-bold">
            {g > 0 && <span className="px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-600">+{g} Extra</span>}
            {rev > 0 && <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600">-{rev} Restricted</span>}
          </div>
        );
      },
    },
    ...(hasPermission("users.edit") || hasPermission("users.delete")
      ? [{
        key: "actions", title: "Actions", width: 110, align: "right" as const, pinned: "right" as const,
        render: (r: any) => (
          <RowActionButtons
            canEdit={hasPermission("users.edit")}
            canDelete={hasPermission("users.delete")}
            onEdit={() => { setEditingUser(r); setForm({ employeeCode: r.employeeCode, fullName: r.fullName, email: r.email, phoneNumber: r.phoneNumber || "", department: r.department || "Production", shift: r.shift || "Day", role: r.role?._id || "", password: "", isActive: r.isActive !== false, grantedPermissions: r.grantedPermissions || [], revokedPermissions: r.revokedPermissions || [] }); setDrawerOpen(true); }}
            onDelete={() => setDeleteTarget(r)}
            editTitle="Edit Employee"
            deleteTitle="Delete Employee"
          />
        ),
      }]
      : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="USER-WISE ACCESS CONTROL"
        title="Employees & User-Wise Permissions"
        description="Assign primary factory roles and customize individual user permissions (grant extra actions or restrict specific module actions)."
        actions={hasPermission("users.create") && <button type="button" onClick={() => { setEditingUser(null); setForm({ employeeCode: "", fullName: "", email: "", phoneNumber: "", department: "Production", shift: "Day", role: roles[0]?._id || "", password: "", isActive: true, grantedPermissions: [], revokedPermissions: [] }); setDrawerOpen(true); }} className={COMMON_UI.pillBtnPrimary}><Plus size={15} /> Add Employee</button>}
      />
      <CommonDataGrid gridId="hmq_users_list" columns={columns} data={users} loading={loading} searchValue={search} onSearchChange={(val) => { setSearch(val); setPage(1); }}
        onRefresh={loadData}
        toolbarExtras={
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-40">
              <CommonSelect
                size="sm"
                variant="pill"
                placeholder="All Roles"
                options={roles.map((r) => ({ label: r.name, value: r._id }))}
                value={roleFilter}
                onChange={(val) => { setRoleFilter(val || ""); setPage(1); }}
              />
            </div>
            <div className="w-44">
              <CommonSelect
                size="sm"
                variant="pill"
                placeholder="All Departments"
                options={["Production", "Store & Purchase", "Packing & Dispatch", "Accounts", "Management"].map((d) => ({ label: d, value: d }))}
                value={deptFilter}
                onChange={(val) => { setDeptFilter(val || ""); setPage(1); }}
              />
            </div>
            <div className="w-36">
              <CommonSelect
                size="sm"
                variant="pill"
                placeholder="All Shifts"
                options={["Day", "Night", "General"].map((s) => ({ label: s, value: s }))}
                value={shiftFilter}
                onChange={(val) => { setShiftFilter(val || ""); setPage(1); }}
              />
            </div>
          </div>
        }
        sort={{ sortBy, sortOrder, onSortChange: handleSortChange }} pagination={{ meta, onPageChange: setPage, onLimitChange: (l) => { setLimit(l); setPage(1); }, pageSizeOptions: [10, 20, 50, 100] }}
      />

      <SlideOverDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editingUser ? `Edit Employee: ${editingUser.fullName}` : "Register Factory Employee"} maxWidthClass="max-w-4xl">
        <form onSubmit={handleSave} className="flex flex-col gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CommonInput label="Employee ID" required disabled={Boolean(editingUser)} value={form.employeeCode} onChange={(e) => setForm({ ...form, employeeCode: e.target.value })} placeholder="HMQ-102" />
            <CommonInput label="Full Name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            <CommonInput label="Email" type="email" required disabled={Boolean(editingUser)} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <CommonInput label="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={editingUser ? "Leave blank to keep" : "Default: Hmq@12345"} />
            <CommonSelect
              label="Primary Role"
              required
              clearable={false}
              options={roles.map((r) => ({ label: r.name, value: r._id }))}
              value={form.role}
              onChange={(val) => setForm({ ...form, role: val, grantedPermissions: [], revokedPermissions: [] })}
            />
            <div className="grid grid-cols-2 gap-2">
              <CommonSelect
                label="Department"
                clearable={false}
                options={["Production", "Store & Purchase", "Packing & Dispatch", "Accounts", "Management"].map((d) => ({ label: d, value: d }))}
                value={form.department}
                onChange={(val) => setForm({ ...form, department: val })}
              />
              <CommonSelect
                label="Shift"
                clearable={false}
                options={["Day", "Night", "General"].map((s) => ({ label: s, value: s }))}
                value={form.shift}
                onChange={(val) => setForm({ ...form, shift: val })}
              />
            </div>
          </div>

          <div className="border-t border-[var(--border-color)] pt-4">
            <div className="text-xs font-extrabold flex items-center gap-1.5 mb-2">
              <KeyRound size={14} className="text-[#2563EB]" />
              <span>User-Wise Module Permission Overrides</span>
            </div>
            <div className="overflow-auto rounded-2xl border border-[var(--border-color)] max-h-80 bg-[var(--bg-card)]">
              <table className="w-full text-left border-separate border-spacing-0 text-xs">
                <thead className="sticky top-0 z-20 bg-[#EBF1FA] dark:bg-[#162033] text-[#1E3A8A] dark:text-[#BFDBFE] shadow-[0_1px_0_var(--border-color)]">
                  <tr>
                    <th className="sticky left-0 z-30 p-2.5 font-bold bg-[#EBF1FA] dark:bg-[#162033] border-b border-[var(--border-color)] whitespace-nowrap">
                      Module
                    </th>
                    {ALL_ACTIONS.map((a) => (
                      <th
                        key={a}
                        className="p-2 text-center font-bold uppercase text-[10px] bg-[#EBF1FA] dark:bg-[#162033] border-b border-[var(--border-color)] whitespace-nowrap"
                      >
                        {a}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {modules.map((mod: any) => (
                    <tr key={mod.key} className="group bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)]/50">
                      <td className="sticky left-0 z-10 p-2.5 font-semibold whitespace-nowrap bg-[var(--bg-card)] group-hover:bg-[var(--bg-subtle)]/50 border-b border-[var(--border-color)]">
                        {mod.label}
                      </td>
                      {ALL_ACTIONS.map((act) => {
                        const supported = mod.actions.includes(act);
                        const permName = `${mod.key}.${act}`;
                        const checked = supported ? isEffectiveChecked(permName) : false;
                        const isOverridden =
                          form.grantedPermissions.includes(permName) ||
                          form.revokedPermissions.includes(permName);
                        return (
                          <td
                            key={act}
                            className={`p-2 text-center border-b border-[var(--border-color)] ${isOverridden ? "bg-amber-500/10" : ""
                              }`}
                          >
                            {supported ? (
                              <div className="inline-flex justify-center">
                                <CommonCheckbox
                                  checked={checked}
                                  disabled={isOwnerRole}
                                  onChange={() => toggleUserAction(permName)}
                                />
                              </div>
                            ) : (
                              <span className="opacity-30">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={() => setDrawerOpen(false)} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" disabled={saving} className={COMMON_UI.pillBtnPrimary}>{saving ? "Saving..." : "Save Employee Access"}</button>
          </div>
        </form>
      </SlideOverDrawer>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Remove Employee" description={`Deactivate ${deleteTarget?.fullName}?`} onClose={() => setDeleteTarget(null)} onConfirm={async () => { await api.delete(`/users/${deleteTarget._id}`); toast.success("Removed"); setDeleteTarget(null); loadData(); }} />
    </div>
  );
};
