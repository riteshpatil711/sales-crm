"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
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
import { LOSS_REASON_LABELS } from "@/lib/metrics";
import type { LeadRow, LossReason } from "@/lib/types/database";

interface PendingMove {
  leadId: string;
  leadName: string;
  status: "won" | "lost";
}

export function StatusTransitionDialog({
  pending,
  onCancel,
  onConfirm,
}: {
  pending: PendingMove | null;
  onCancel: () => void;
  onConfirm: (extra: Partial<LeadRow>) => void;
}) {
  const [lossReason, setLossReason] = useState<LossReason | "">("");
  const [cashCollected, setCashCollected] = useState("");
  const [datePaidInFull, setDatePaidInFull] = useState("");

  if (!pending) return null;

  const isLost = pending.status === "lost";

  function handleConfirm() {
    if (isLost) {
      if (!lossReason) return;
      onConfirm({ loss_reason: lossReason as LossReason });
    } else {
      onConfirm({
        cash_collected: cashCollected ? Number(cashCollected) : undefined,
        date_paid_in_full: datePaidInFull || undefined,
      });
    }
    setLossReason("");
    setCashCollected("");
    setDatePaidInFull("");
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Move &ldquo;{pending.leadName}&rdquo; to {isLost ? "Lost" : "Won"}
          </DialogTitle>
          <DialogDescription>
            {isLost
              ? "A loss reason is required before this move can be saved."
              : "Confirm what's been collected so far — you can update the rest later from the card."}
          </DialogDescription>
        </DialogHeader>

        {isLost ? (
          <div className="space-y-2">
            <Label>Loss Reason</Label>
            <Select value={lossReason} onValueChange={(v) => setLossReason(v as LossReason)}>
              <SelectTrigger>
                <SelectValue placeholder="Select a reason" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(LOSS_REASON_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="space-y-2">
              <Label>Cash Collected</Label>
              <Input
                type="number"
                value={cashCollected}
                onChange={(e) => setCashCollected(e.target.value)}
                placeholder="0.00"
              />
            </div>
            <div className="space-y-2">
              <Label>Date Paid In Full</Label>
              <Input
                type="date"
                value={datePaidInFull}
                onChange={(e) => setDatePaidInFull(e.target.value)}
              />
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={isLost && !lossReason}>
            Confirm move
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
