"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence } from "motion/react";
import FormDialog from "@/components/ui/form-dialog";
import KanbanBoard from "@/components/ui/kanban-board";
import { toast } from "@/components/ui/stacked-pulse-toasts";
import { moveLead } from "./actions";

export default function LeadsBoard({ columns, leads, canMove }) {
  const [state, setState] = useState({ leads, items: leads });
  if (state.leads !== leads) setState({ leads, items: leads });
  const setItems = (next) => setState((s) => ({ ...s, items: typeof next === "function" ? next(s.items) : next }));
  const [celebrate, setCelebrate] = useState(null);
  const [losing, setLosing] = useState(null);

  const putBack = (id, from) => setItems((items) => items.map((l) => (l.id === id ? { ...l, status: from } : l)));

  async function save(id, to, from, reason) {
    const label = columns.find((c) => c.id === to)?.label;
    const error = await moveLead(id, to, reason).catch(() => "Could not save. Check your connection and try again.");
    if (error) {
      putBack(id, from);
      toast.error(error);
      return;
    }
    toast.success(`Moved to ${label}`);
    if (to === "won") {
      setCelebrate(id);
      setTimeout(() => setCelebrate(null), 900);
    }
  }

  return (
    <>
      <KanbanBoard
        columns={columns}
        items={state.items}
        setItems={setItems}
        canMove={canMove}
        celebrate={celebrate}
        nameOf={(l) => l.name}
        // a lost lead needs its reason first; everything else is saved at once
        onMoved={(id, to, from) => (to === "lost" ? setLosing({ id, from }) : save(id, to, from))}
        renderCard={(l, menu) => (
          <>
            <div className="flex items-start gap-2">
              <Link href={`/admin/leads/${l.id}`} draggable={false} className="fy-focus min-w-0 rounded-sm text-[15px] leading-[1.3] font-medium hover:text-primary">
                {l.name}
              </Link>
              {menu}
            </div>
            <p className="mt-1 truncate text-xs text-muted-foreground">{l.detail}</p>
            {l.tour ? <p className="mt-2 text-xs text-[var(--fy-text)]">Tour {l.tour}</p> : null}
          </>
        )}
      />
      <AnimatePresence>
        {losing ? (
          <FormDialog
            title="Why was this lead lost?"
            submit="Mark as lost"
            fields={[{ name: "reason", label: "Reason", type: "text", value: "" }]}
            onClose={() => {
              putBack(losing.id, losing.from);
              setLosing(null);
            }}
            onSubmit={({ reason }) => {
              save(losing.id, "lost", losing.from, reason);
              setLosing(null);
            }}
          />
        ) : null}
      </AnimatePresence>
    </>
  );
}
