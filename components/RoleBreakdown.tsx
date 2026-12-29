"use client";

import { Fragment, useState } from "react";
import { TextSeparator } from "@/components/TextSeparator";
import type { EarlyCareer, ExperienceRole, RoleBadge } from "@/lib/content/types";
import {
  typeBody,
  typeBodyFlush,
  typeFact,
  typeLabel,
  typeSmallCompact,
  typeWordmark,
} from "@/lib/typography";

function Badge({ type }: { type: RoleBadge }) {
  if (type === "current") {
    return (
      <span className={`inline-flex shrink-0 items-center justify-center rounded-[4px] bg-badge-current px-[10px] ${typeFact} text-badge-current-ink`}>
        Current
      </span>
    );
  }

  return (
    <span className={`inline-flex w-fit shrink-0 items-center rounded-[4px] border border-cream-3 bg-cream-2 px-2.5 py-1 ${typeLabel} font-normal text-taupe-ink`}>
      Contract
    </span>
  );
}

function ToggleIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-[22px] w-[22px] shrink-0 md:h-[21px] md:w-[21px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 5H3" />
      <path d="M11 12H3" />
      <path d="M16 19H3" />
      <g
        className={`transition-transform duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          open ? "rotate-45" : "rotate-0"
        }`}
        style={{ transformBox: "view-box", transformOrigin: "18px 12px" }}
      >
        <path d="M18 9v6" />
        <path d="M21 12h-6" />
      </g>
    </svg>
  );
}

function RoleItem({
  role,
  open,
  onToggle,
}: {
  role: ExperienceRole;
  open: boolean;
  onToggle: () => void;
}) {
  const panelId = `role-panel-${role.id}`;
  const buttonId = `role-trigger-${role.id}`;

  return (
    <article className="flex w-full flex-col">
      <button
        id={buttonId}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        data-ui-sound="toggle"
        onClick={onToggle}
        className={`flex w-full flex-col text-left text-taupe-ink transition-[gap] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-on-cream)] focus-visible:ring-offset-2 focus-visible:ring-offset-cream-1 ${
          open ? "gap-[30px]" : "gap-2.5"
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <span className={typeWordmark}>
              {role.title}
            </span>
            {role.badges.map((badge) => (
              <Fragment key={badge}>
                <TextSeparator />
                <Badge type={badge} />
              </Fragment>
            ))}
          </div>
          <p className={`type-numeric w-[72px] shrink-0 text-right ${typeBodyFlush}`}>
            {role.dates}
          </p>
        </div>

        <div className="flex items-center justify-between gap-4">
          <p className={typeBodyFlush}>
            {role.company}
          </p>
          <span className="flex w-[72px] shrink-0 justify-end">
            <ToggleIcon open={open} />
          </span>
        </div>
      </button>

      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        aria-hidden={!open}
        inert={!open}
        className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <ul className={`w-full max-w-[var(--measure)] space-y-5 pt-[30px] ${typeBody} text-taupe-ink`}>
            {role.bulletPoints.map((item) => (
              <li key={item} className="grid grid-cols-[1.25em_minmax(0,1fr)]">
                <span className="shrink-0" aria-hidden="true">
                  •
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div aria-hidden="true" className="py-5">
        <div className="h-px w-full border-t border-dotted border-taupe" />
      </div>
    </article>
  );
}

function EarlyCareerRow({ earlyCareer }: { earlyCareer: EarlyCareer }) {
  return (
    <div className="flex w-full flex-col gap-2 text-taupe-ink">
      <div className="flex items-start justify-between gap-4">
        <span className={typeFact}>
          {earlyCareer.label}
        </span>
        <p className={`type-numeric shrink-0 whitespace-nowrap text-right ${typeSmallCompact} font-bold`}>
          {earlyCareer.dates}
        </p>
      </div>
      <p className={typeSmallCompact}>
        {earlyCareer.copy}
      </p>
    </div>
  );
}

export function RoleBreakdown({
  roles,
  earlyCareer,
}: {
  roles: readonly ExperienceRole[];
  earlyCareer?: EarlyCareer;
}) {
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(
    () => new Set(roles[0] ? [roles[0].id] : []),
  );

  const toggle = (id: string) => {
    setOpenIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <div className="flex w-full max-w-[620px] flex-col">
      {roles.map((role) => (
        <RoleItem
          key={role.id}
          role={role}
          open={openIds.has(role.id)}
          onToggle={() => toggle(role.id)}
        />
      ))}
      {earlyCareer ? <EarlyCareerRow earlyCareer={earlyCareer} /> : null}
    </div>
  );
}
