"use client";

/** A board: drag a card to another column, or move it from its menu (keyboard and touch). What a card shows is up to you. */
import { useEffect, useRef, useState, type CSSProperties, type Dispatch, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type SetStateAction } from "react";
import { AnimatePresence, animate, motion, useAnimate, useMotionValue, useReducedMotion } from "motion/react";
import { Ellipsis } from "lucide-react";
import { E_INOUT, E_OUT, cardV, viewV } from "@/lib/dashboard-motion";
import { place } from "@/lib/place";

export interface KanbanColumn {
  id: string;
  label: string;
  /** Colour of the dot. */
  dot: string;
}

export interface KanbanItem {
  id: string;
  /** Id of the column the card is in. */
  status: string;
}

export interface KanbanBoardProps<T extends KanbanItem> {
  columns: KanbanColumn[];
  /** The cards to show, in order. */
  items: T[];
  /** Setter of the full list; cards move while they are dragged. */
  setItems: Dispatch<SetStateAction<T[]>>;
  /** Called once, when a card has landed in another column. Save it here. */
  onMoved?: (id: string, to: string, from: string) => void;
  renderCard: (item: T, menu: ReactNode) => ReactNode;
  nameOf: (item: T) => string;
  /** One more line in the card's menu, such as "Delete task". */
  menuExtra?: { label: string; onSelect: (item: T) => void };
  /** False makes the board read-only. */
  canMove?: boolean;
  /** Ids of cards that were just added: they drop in. */
  fresh?: Set<string>;
  /** Id of a card to give a small bounce. */
  celebrate?: string | null;
  empty?: string;
}

interface DragState {
  id: string;
  pointerId: number;
  sx: number;
  sy: number;
  offX: number;
  offY: number;
  w: number;
  active: boolean;
  from: string;
  to: string;
  key: string;
}

function KanbanCard<T extends KanbanItem>({
  t,
  name,
  columns,
  body,
  placeholder,
  fresh,
  celebrate,
  menuOpen,
  menuExtra,
  onMenu,
  onMove,
  onPointerDown,
}: {
  t: T;
  name: string;
  columns: KanbanColumn[];
  body: KanbanBoardProps<T>["renderCard"];
  placeholder: boolean;
  fresh: boolean;
  celebrate: boolean;
  menuOpen: boolean;
  menuExtra?: KanbanBoardProps<T>["menuExtra"];
  onMenu: (open: boolean) => void;
  onMove?: (s: string) => void;
  onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
}) {
  const [scope, run] = useAnimate<HTMLDivElement>();
  const reduce = useReducedMotion();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (celebrate && !reduce && scope.current) run(scope.current, { scale: [1, 1.025, 1] }, { duration: 0.5, ease: E_INOUT });
  }, [celebrate, reduce, run, scope]);

  useEffect(() => {
    if (!menuOpen) return;
    menuRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const away = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node) && !btnRef.current?.contains(e.target as Node)) onMenu(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onMenu(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [menuOpen, onMenu]);

  const menuKey = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...(menuRef.current?.querySelectorAll<HTMLButtonElement>("[role=menuitem]") ?? [])];
    const at = items.indexOf(e.currentTarget);
    items[(at + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
  };

  const menu = onMove ? (
    <button
      ref={btnRef}
      type="button"
      aria-label={`Move “${name}”`}
      aria-haspopup="menu"
      aria-expanded={menuOpen}
      onClick={() => onMenu(!menuOpen)}
      className="fy-focus ml-auto grid h-[30px] w-[30px] place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <Ellipsis className="h-[18px] w-[18px]" />
    </button>
  ) : null;

  return (
    <motion.article
      layout
      data-fy-task={t.id}
      initial={fresh ? { opacity: 0, y: -16, scale: 0.95 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ layout: { type: "spring", bounce: 0, duration: 0.45 }, default: { type: "spring", bounce: 0, duration: 0.45 } }}
      onPointerDown={onPointerDown}
      className={`relative select-none rounded-2xl ${menuOpen ? "z-20" : "z-0"} ${
        placeholder ? "bg-transparent shadow-[inset_0_0_0_1.5px_var(--fy-400)]" : `bg-card shadow-[var(--fy-shadow)] ${onMove ? "cursor-grab active:cursor-grabbing" : ""}`
      }`}
    >
      {placeholder ? <div aria-hidden="true" className="absolute inset-0 rounded-2xl bg-[var(--fy-soft)] opacity-60" /> : null}
      <div ref={scope} className={`px-3.5 pb-3 pt-3.5 ${placeholder ? "invisible" : ""}`}>
        {body(t, menu)}
      </div>
      <AnimatePresence>
        {menuOpen && onMove ? (
          <motion.div
            ref={menuRef}
            role="menu"
            aria-label="Move to"
            initial={{ opacity: 0, scale: 0.92, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
            transition={{ type: "spring", bounce: 0, duration: 0.45 }}
            className="absolute right-2 top-11 z-30 min-w-[190px] origin-top-right rounded-[14px] bg-card p-1.5 shadow-[var(--fy-pop)]"
          >
            <p className="px-2.5 pb-1 pt-2 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">Move to</p>
            {columns.map((s, i) => {
              const here = s.id === t.status;
              return (
                <motion.button
                  key={s.id}
                  type="button"
                  role="menuitem"
                  aria-disabled={here}
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03, duration: 0.25 }}
                  onClick={() => {
                    if (here) return;
                    onMove(s.id);
                    onMenu(false);
                  }}
                  onKeyDown={menuKey}
                  className={`flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-left text-sm outline-none ${here ? "cursor-default text-[var(--fy-faint)]" : "hover:bg-[var(--fy-soft)] focus-visible:bg-[var(--fy-soft)]"}`}
                >
                  <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: s.dot }} />
                  {s.label}
                  {here ? <span className="ml-auto text-xs">Current</span> : null}
                </motion.button>
              );
            })}
            {menuExtra ? (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onMenu(false);
                  btnRef.current?.focus();
                  menuExtra.onSelect(t);
                }}
                onKeyDown={menuKey}
                className="mt-1 w-full rounded-[9px] px-2.5 py-2 text-left text-sm text-[var(--fy-rose)] outline-none hover:bg-[var(--fy-rose-bg)] focus-visible:bg-[var(--fy-rose-bg)]"
              >
                {menuExtra.label}
              </button>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.article>
  );
}

export default function KanbanBoard<T extends KanbanItem>({ columns, items, setItems, onMoved, renderCard, nameOf, menuExtra, canMove = true, fresh, celebrate, empty = "Drop a card here" }: KanbanBoardProps<T>) {
  const reduce = useReducedMotion();
  const [menu, setMenu] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; w: number; dropping: boolean } | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [live, setLive] = useState("");
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const gx = useMotionValue(0);
  const gy = useMotionValue(0);
  const moved = (id: string, to: string, from: string) => {
    const t = items.find((x) => x.id === id);
    if (t) setLive(`Moved ${nameOf(t)} to ${columns.find((c) => c.id === to)?.label ?? to}`);
    onMoved?.(id, to, from);
  };
  // the listeners below are bound once, so they read the latest handler from here
  const movedRef = useRef(moved);
  useEffect(() => {
    movedRef.current = moved;
  });

  const moveByMenu = (t: T, to: string) => {
    setItems((ts) => place(ts, t.id, to, null));
    moved(t.id, to, t.status);
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      const wrap = wrapRef.current;
      if (!d || !wrap || e.pointerId !== d.pointerId) return;
      if (!d.active) {
        if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return;
        d.active = true;
        setMenu(null);
        setDrag({ id: d.id, w: d.w, dropping: false });
      }
      const wr = wrap.getBoundingClientRect();
      gx.set(e.clientX - wr.left - d.offX);
      gy.set(e.clientY - wr.top - d.offY);
      const under = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      const col = under?.closest<HTMLElement>("[data-fy-col]");
      if (!col) {
        setOver(null);
        return;
      }
      const status = col.dataset.fyCol as string;
      setOver(status);
      let before: string | null = null;
      for (const c of col.querySelectorAll<HTMLElement>("[data-fy-task]")) {
        if (c.dataset.fyTask === d.id) continue;
        const r = c.getBoundingClientRect();
        if (e.clientY < r.top + r.height / 2) {
          before = c.dataset.fyTask ?? null;
          break;
        }
      }
      const key = `${status}|${before ?? ""}`;
      if (key !== d.key) {
        d.key = key;
        d.to = status;
        setItems((ts) => place(ts, d.id, status, before));
      }
    };
    const onUp = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.pointerId) return;
      dragRef.current = null;
      if (!d.active) return;
      setOver(null);
      const wrap = wrapRef.current;
      const ph = wrap?.querySelector<HTMLElement>(`[data-fy-task="${CSS.escape(d.id)}"]`);
      const done = () => {
        setDrag(null);
        if (d.to !== d.from) movedRef.current?.(d.id, d.to, d.from);
      };
      if (!wrap || !ph || reduce || e.type === "pointercancel") {
        done();
        return;
      }
      setDrag((s) => (s ? { ...s, dropping: true } : s));
      const wr = wrap.getBoundingClientRect();
      const r = ph.getBoundingClientRect();
      Promise.all([animate(gx, r.left - wr.left, { duration: 0.35, ease: E_OUT }), animate(gy, r.top - wr.top, { duration: 0.35, ease: E_OUT })]).then(done);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [gx, gy, reduce, setItems]);

  const startDrag = (e: ReactPointerEvent<HTMLElement>, t: T) => {
    if (!canMove || e.pointerType === "touch" || e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button,[role=menu]")) return;
    const wrap = wrapRef.current;
    if (!wrap) return;
    const r = e.currentTarget.getBoundingClientRect();
    const wr = wrap.getBoundingClientRect();
    gx.set(r.left - wr.left);
    gy.set(r.top - wr.top);
    dragRef.current = {
      id: t.id,
      pointerId: e.pointerId,
      sx: e.clientX,
      sy: e.clientY,
      offX: e.clientX - r.left,
      offY: e.clientY - r.top,
      w: r.width,
      active: false,
      from: t.status,
      to: t.status,
      key: "",
    };
  };

  const ghost = drag ? items.find((t) => t.id === drag.id) : undefined;

  return (
    <>
      <div ref={wrapRef} className="relative">
        <motion.div layoutScroll variants={viewV} initial="hidden" animate="show" className="fy-kanban fy-scroll" style={{ "--fy-cols": columns.length } as CSSProperties}>
          {columns.map((s) => {
            const list = items.filter((t) => t.status === s.id);
            const isOver = over === s.id;
            return (
              <motion.section
                key={s.id}
                variants={cardV}
                data-fy-col={s.id}
                aria-label={`${s.label}, ${list.length} cards`}
                className={`flex min-h-[420px] min-w-0 flex-col rounded-[20px] p-3.5 transition-[background-color,box-shadow] duration-200 ${
                  isOver ? "bg-[var(--fy-soft)] shadow-[inset_0_0_0_2px_var(--fy-400)]" : "bg-[color-mix(in_srgb,var(--card)_55%,transparent)] shadow-[inset_0_0_0_1px_var(--border)]"
                }`}
              >
                <div className="flex items-center gap-2.5 px-1 pb-3 pt-1">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.dot }} />
                  <h2 className="text-[15px] font-semibold">{s.label}</h2>
                  <span className="ml-auto min-w-7 rounded-full bg-card px-2 py-0.5 text-center text-[12.5px] font-semibold shadow-[inset_0_0_0_1px_var(--border)]">{list.length}</span>
                </div>
                <div className="grid min-h-[60px] min-w-0 flex-1 grid-cols-[minmax(0,1fr)] content-start gap-3">
                  {list.map((t) => (
                    <KanbanCard
                      key={t.id}
                      t={t}
                      name={nameOf(t)}
                      columns={columns}
                      body={renderCard}
                      placeholder={drag?.id === t.id}
                      fresh={fresh?.has(t.id) ?? false}
                      celebrate={celebrate === t.id}
                      menuOpen={menu === t.id}
                      menuExtra={menuExtra}
                      onMenu={(o) => setMenu(o ? t.id : null)}
                      onMove={canMove ? (to) => moveByMenu(t, to) : undefined}
                      onPointerDown={(e) => startDrag(e, t)}
                    />
                  ))}
                  {list.length === 0 ? <p className="rounded-[14px] px-2.5 py-5 text-center text-[13px] text-[var(--fy-faint)] shadow-[inset_0_0_0_1.5px_var(--border)]">{empty}</p> : null}
                </div>
              </motion.section>
            );
          })}
        </motion.div>
        {drag && ghost ? (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 z-40 cursor-grabbing rounded-2xl bg-card px-3.5 pb-3 pt-3.5 shadow-[0_24px_50px_-16px_rgb(19_26_21/0.4)]"
            style={{ x: gx, y: gy, width: drag.w }}
            initial={{ scale: 1 }}
            animate={{ scale: drag.dropping ? 1 : 1.03 }}
            transition={{ duration: 0.25, ease: E_OUT }}
          >
            {renderCard(ghost, <span className="ml-auto h-[30px] w-[30px]" />)}
          </motion.div>
        ) : null}
      </div>
      <p className="sr-only" aria-live="polite">
        {live}
      </p>
    </>
  );
}
