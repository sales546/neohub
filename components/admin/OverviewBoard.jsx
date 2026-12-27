"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight, Building2, FileText, Inbox, Sparkles, TrendingUp } from "lucide-react";
import StatusBadge from "@/components/admin/StatusBadge";
import { Avatar, Card, CardTitle, CountUp, StatCard, View } from "@/components/ui/dashboard-blocks";
import { BarsCard, Gauge } from "@/components/ui/dashboard-charts";
import { Button } from "@/components/ui/button";
import { cardV, rowV } from "@/lib/dashboard-motion";

const ICONS = { leads: Inbox, locations: Building2, blogs: FileText, growth: TrendingUp };
const TINTS = ["#e9c4b6", "#b9d3ea", "#cfe3b4", "#d9c8ee", "#f0d9a4", "#b7e0da"];
const PIPELINE = [["Won", "bg-[var(--fy-700)]"], ["In progress", "bg-[var(--fy-strong)]"], ["New", "fy-sw-hatch"]];

/** The master dashboard's overview with NeoHub's numbers. Panels a role may not see arrive as null. */
export default function OverviewBoard({ stats, bars, move, links, seo, recent, pipeline }) {
  // the named places need every panel; with fewer the cards simply follow each other
  const full = stats.length === 4 && bars && move && seo;
  const at = (area) => (full ? area : undefined);
  return (
    <View className={full ? "fy-grid" : "grid gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-4"}>
      {stats.map((stat, i) => (
        <StatCard key={stat.title} {...stat} area={at(`s${i + 1}`)} hero={i === 0} linkAs={Link} />
      ))}

      {bars ? <BarsCard area={at("an")} title="New leads by week" note="Leads received in each of the last seven weeks. The last bar ends today." bars={bars} start={6} /> : null}

      {move ? (
        <Card area={at("re")} className="flex flex-col" label="Today’s move">
          <h2 className="flex items-center gap-2 text-[18px] font-medium tracking-[-0.02em]">
            <Sparkles className="size-4 text-[var(--fy-text)]" aria-hidden="true" /> Today’s move
          </h2>
          <p className="mt-5 text-[21px] leading-[1.15] font-semibold tracking-[-0.025em] text-[var(--fy-text)]">{move.title}</p>
          <p className="mt-2 mb-5 text-[14px] text-muted-foreground">{move.reason}</p>
          <div className="mt-auto grid gap-2">
            {move.actions.map((action, i) => (
              <Button key={action.href} asChild variant={i ? "outline" : "default"} className={i ? "" : "h-12 text-[15px]"}>
                <Link href={action.href}>{action.label}</Link>
              </Button>
            ))}
          </div>
        </Card>
      ) : null}

      <div className={full ? "fy-side" : "contents"}>
        <Card area={at("pr")} className="fy-grow" label="Go to">
          <CardTitle>Go to</CardTitle>
          <ul className="mt-4 grid gap-2">
            {links.map(({ href, icon, title, text }, i) => {
              const Icon = ICONS[icon];
              return (
                <motion.li key={href} custom={i} variants={rowV}>
                  <Link href={href} className="fy-focus group flex items-center gap-3 rounded-[14px] p-1.5 transition-colors hover:bg-muted">
                    <span className="grid size-10 flex-none place-items-center rounded-xl bg-[var(--fy-soft)] text-[var(--fy-text)]">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] leading-[1.3] font-medium">{title}</span>
                      <span className="block text-xs text-[var(--fy-faint)]">{text}</span>
                    </span>
                    <ArrowUpRight className="size-4 flex-none text-muted-foreground transition-transform duration-300 group-hover:rotate-45" aria-hidden="true" />
                  </Link>
                </motion.li>
              );
            })}
          </ul>
        </Card>
        {seo ? (
          <motion.section variants={cardV} style={{ gridArea: at("tr") }} aria-label="SEO health" className="fy-swirl flex min-h-[200px] flex-col rounded-[20px] p-[18px] shadow-[var(--fy-shadow)] sm:p-5">
            <h2 className="text-[18px] font-medium tracking-[-0.02em]">SEO health</h2>
            <p className="mt-auto pt-3 text-center text-[42px] leading-none font-semibold tracking-[-0.02em]">
              <CountUp value={seo.score} />
            </p>
            <p className="mt-3 text-center text-[13px] opacity-80">
              {seo.drafts} drafts waiting · {seo.missingMeta} posts without meta
              <br />
              {seo.last}
            </p>
          </motion.section>
        ) : null}
      </div>

      {recent ? (
        <Card area={at("tm")} label="Recent leads" className={full ? "" : "md:col-span-2"}>
          <div className="flex items-center justify-between gap-3">
            <CardTitle>Recent leads</CardTitle>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/leads">All leads</Link>
            </Button>
          </div>
          <ul className="mt-4 grid gap-1">
            {recent.map((lead, i) => (
              <motion.li key={lead.id} custom={i + 3} variants={rowV}>
                <Link href={`/admin/leads/${lead.id}`} className="fy-focus flex items-center gap-3.5 rounded-[14px] p-1.5 transition-colors hover:bg-muted">
                  <Avatar name={lead.name} tint={TINTS[i % TINTS.length]} size={42} />
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate text-[15px] font-medium">{lead.name}</span>
                    <span className="truncate text-[12.5px] text-[var(--fy-faint)]">
                      {lead.detail} · {lead.when}
                    </span>
                  </span>
                  <StatusBadge status={lead.status}>{lead.stage}</StatusBadge>
                </Link>
              </motion.li>
            ))}
          </ul>
          {recent.length ? null : <p className="py-6 text-center text-sm text-muted-foreground">No leads yet. Tour and contact forms will appear here.</p>}
        </Card>
      ) : null}

      {pipeline ? (
        <Card area={at("pg")} className="flex flex-col" label="Lead pipeline">
          <CardTitle>Lead pipeline</CardTitle>
          <Gauge parts={pipeline} caption="Leads won" />
          <ul className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2 text-[13px] text-muted-foreground">
            {PIPELINE.map(([label, look], i) => (
              <li key={label} className="inline-flex items-center gap-2">
                <span aria-hidden="true" className={`size-4 rounded-full ${look}`} />
                {label} ({pipeline[i]})
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </View>
  );
}
