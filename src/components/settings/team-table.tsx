"use client";

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AddTeamMemberDialog } from "@/components/settings/add-team-member-dialog";
import { updateTeamMemberAction } from "@/lib/actions/team";
import type { RepType, UserRole, UserRow } from "@/lib/types/database";

export function TeamTable({ roster }: { roster: UserRow[] }) {
  const [users, setUsers] = useState(roster);

  async function handleRoleChange(id: string, role: UserRole) {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, role } : u)));
    await updateTeamMemberAction(id, { role, rep_type: role === "admin" ? null : "setter" });
  }

  async function handleRepTypeChange(id: string, rep_type: RepType) {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, rep_type } : u)));
    await updateTeamMemberAction(id, { rep_type });
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <AddTeamMemberDialog />
      </div>

      <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Rep Type</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-8 text-center text-sm text-neutral-400">
                  No team members yet.
                </TableCell>
              </TableRow>
            )}
            {users.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="font-medium text-neutral-900">{u.name}</TableCell>
                <TableCell className="text-sm text-neutral-600">{u.email}</TableCell>
                <TableCell>
                  <Select value={u.role} onValueChange={(v) => v && handleRoleChange(u.id, v as UserRole)}>
                    <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="rep">Rep</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  {u.role === "rep" ? (
                    <Select
                      value={u.rep_type ?? "setter"}
                      onValueChange={(v) => v && handleRepTypeChange(u.id, v as RepType)}
                    >
                      <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="setter">Setter</SelectItem>
                        <SelectItem value="closer">Closer</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <span className="text-sm text-neutral-400">—</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
