"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus } from "lucide-react";
import { createTeamMemberAction } from "@/lib/actions/team";
import type { RepType, UserRole } from "@/lib/types/database";

function generatePassword() {
  return Math.random().toString(36).slice(-10) + "A1!";
}

export function AddTeamMemberDialog() {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdPassword, setCreatedPassword] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("rep");
  const [repType, setRepType] = useState<RepType>("setter");

  async function handleSubmit() {
    if (!name.trim() || !email.trim()) return;
    setPending(true);
    setError(null);
    const password = generatePassword();
    try {
      await createTeamMemberAction({
        email: email.trim(),
        name: name.trim(),
        temporaryPassword: password,
        role,
        rep_type: role === "admin" ? null : repType,
      });
      setCreatedPassword(password);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setPending(false);
    }
  }

  function handleClose(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) {
      setName("");
      setEmail("");
      setRole("rep");
      setRepType("setter");
      setCreatedPassword(null);
      setError(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogTrigger
        render={
          <Button size="sm">
            <Plus className="h-4 w-4" />
            Add team member
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add team member</DialogTitle>
          {!createdPassword && (
            <DialogDescription>
              Creates a login for them. You&apos;ll get a one-time temporary password to share
              with them directly — there&apos;s no email step.
            </DialogDescription>
          )}
        </DialogHeader>

        {createdPassword ? (
          <div className="space-y-3">
            <p className="text-sm text-neutral-700">
              Account created for <strong>{email}</strong>. Share this temporary password with
              them &mdash; it won&apos;t be shown again:
            </p>
            <p className="rounded-md bg-neutral-100 px-3 py-2 font-mono text-sm">{createdPassword}</p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Role</Label>
                <Select value={role} onValueChange={(v) => setRole((v as UserRole) ?? "rep")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="rep">Rep</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {role === "rep" && (
                <div className="space-y-1">
                  <Label>Rep Type</Label>
                  <Select value={repType} onValueChange={(v) => setRepType((v as RepType) ?? "setter")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="setter">Setter</SelectItem>
                      <SelectItem value="closer">Closer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>
        )}

        <DialogFooter>
          {createdPassword ? (
            <Button onClick={() => handleClose(false)}>Done</Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => handleClose(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} disabled={pending || !name.trim() || !email.trim()}>
                {pending ? "Creating…" : "Create account"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
