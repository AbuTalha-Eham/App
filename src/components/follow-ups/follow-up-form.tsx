"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import type { FollowUp, FollowUpChannel, FollowUpType } from "@/lib/types";
import { FOLLOWUP_LABELS } from "@/lib/follow-ups";
import { uid } from "@/lib/utils";

export function FollowUpForm({
  open,
  onClose,
  followUp,
}: {
  open: boolean;
  onClose: () => void;
  followUp?: FollowUp | null;
}) {
  const { db, upsertFollowUp } = useStore();
  const { toast } = useToast();

  const [type, setType] = useState<FollowUpType>("check_in");
  const [customerId, setCustomerId] = useState("");
  const [channel, setChannel] = useState<FollowUpChannel>("email");
  const [dueDate, setDueDate] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (followUp) {
      setType(followUp.type);
      setCustomerId(followUp.customerId);
      setChannel(followUp.channel);
      setDueDate(followUp.dueDate.slice(0, 10));
      setSubject(followUp.subject);
      setMessage(followUp.message);
    } else {
      setType("check_in");
      setCustomerId(db.customers[0]?.id ?? "");
      setChannel("email");
      setDueDate(new Date().toISOString().slice(0, 10));
      setSubject("");
      setMessage("");
    }
  }, [open, followUp, db.customers]);

  function handleSave() {
    if (!customerId) {
      setError("Select a customer.");
      return;
    }
    if (!subject.trim() || !message.trim()) {
      setError("Add a subject and message.");
      return;
    }
    const next: FollowUp = {
      id: followUp?.id ?? uid("fu"),
      customerId,
      type,
      status: followUp?.status ?? "scheduled",
      channel,
      subject: subject.trim(),
      message: message.trim(),
      dueDate: dueDate ? new Date(dueDate).toISOString() : new Date().toISOString(),
      relatedId: followUp?.relatedId ?? null,
      createdAt: followUp?.createdAt ?? new Date().toISOString(),
      sentAt: followUp?.sentAt ?? null,
    };
    upsertFollowUp(next);
    toast({ title: followUp ? "Follow-up updated" : "Follow-up created", variant: "success" });
    onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={followUp ? "Edit follow-up" : "New follow-up"}
      className="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Type</Label>
            <Select value={type} onChange={(e) => setType(e.target.value as FollowUpType)}>
              {(Object.keys(FOLLOWUP_LABELS) as FollowUpType[]).map((t) => (
                <option key={t} value={t}>
                  {FOLLOWUP_LABELS[t]}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label required>Customer</Label>
            <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              {db.customers.length === 0 ? <option value="">No customers</option> : null}
              {db.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Channel</Label>
            <Select value={channel} onChange={(e) => setChannel(e.target.value as FollowUpChannel)}>
              <option value="email">Email</option>
              <option value="sms">SMS</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Due date</Label>
            <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label required>Subject</Label>
          <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label required>Message</Label>
          <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={5} />
        </div>
        {error ? (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>
        ) : null}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={handleSave}>{followUp ? "Save changes" : "Create follow-up"}</Button>
      </DialogFooter>
    </Dialog>
  );
}
