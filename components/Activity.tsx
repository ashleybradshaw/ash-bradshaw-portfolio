import Image from "next/image";
import { ContributionSkyline, type SkylineStats } from "@/components/ContributionSkyline";
import { SectionHeader } from "@/components/SectionHeader";
import { AuthorAvatar } from "@/components/field-notes/AuthorAvatar";
import { focusRingCream } from "@/components/field-notes/FieldNoteShared";
import {
  activitySection,
  activityPosts,
  socialProfiles,
  type ActivityPlatform,
  type ActivityPost,
} from "@/content/activity";
import {
  getGithubContributions,
  type ContributionDay,
} from "@/lib/githubContributions";

type ActivityProps = {
  /** Prefix for ids, so the section can appear on more than one page. */
  idPrefix?: string;
  className?: string;
};

type ActivitySectionProps = {
  titleId: string;
  /** Use the homepage MaskedTitle reveal, as About does. */
  maskedTitle?: boolean;
};

const tileClass =
  "activity-tile flex min-w-0 flex-col rounded-[4px] border border-cream-3 bg-cream-2 text-taupe-ink";

const labelClass =
  "font-sans text-[11px] max-lg:text-[12px] font-bold uppercase leading-4 tracking-[0.06em] text-taupe-ink";

const metaClass =
  "font-sans text-[12px] font-normal leading-4 tracking-[0.02em] text-taupe-ink";

const linkClass =
  "inline-flex min-h-11 w-fit items-center rounded-[4px] font-sans text-[12px] font-bold uppercase leading-4 tracking-[0.04em] text-taupe-ink underline decoration-1 underline-offset-4 transition-colors duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-text-dark " +
  focusRingCream;

const platformName: Record<ActivityPlatform, string> = {
  x: "X",
  instagram: "Instagram",
};

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatDate(iso: string) {
  return dateFormat.format(new Date(iso + "T00:00:00Z"));
}

/**
 * Short display text: drops t.co links, drops a trailing run of hashtags, and
 * joins lines with spaces. Ashley's wording is otherwise unchanged.
 */
export function postExcerpt(text: string) {
  const withoutLinks = text.replace(/https?:\/\/t\.co\/\w+/g, "");
  const lines = withoutLinks
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  while (lines.length > 1 && /^(#\w+\s*)+$/.test(lines[lines.length - 1])) {
    lines.pop();
  }
  return lines.join(" ");
}

/** Small label top left, quiet meta top right: the bento stat card header. */
function TileHeader({ label, meta, dateTime }: { label: string; meta?: string; dateTime?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className={labelClass}>{label}</span>
      {meta ? (
        dateTime ? (
          <time dateTime={dateTime} className={metaClass}>
            {meta}
          </time>
        ) : (
          <span className={metaClass}>{meta}</span>
        )
      ) : null}
    </div>
  );
}

function PlayBadge() {
  return (
    <span
      aria-hidden="true"
      className="absolute bottom-2 left-2 inline-flex h-6 items-center gap-1 rounded-[4px] bg-text-dark/85 px-1.5 font-sans text-[10px] max-lg:text-[12px] font-bold uppercase leading-4 tracking-[0.06em] text-cream-1"
    >
      <svg viewBox="0 0 24 24" width="10" height="10" fill="currentColor" aria-hidden="true">
        <path d="M7 4.5v15l12-7.5z" />
      </svg>
      Video
    </span>
  );
}

function PostTile({ post, className = "" }: { post: ActivityPost; className?: string }) {
  const name = platformName[post.platform];
  return (
    <li className={tileClass + " overflow-hidden " + className} data-activity-tile="post">
      {post.image ? (
        <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-cream-3 bg-cream-3">
          <Image
            src={post.image.src}
            alt={post.image.alt}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 440px"
            className="activity-media object-cover"
          />
          {post.image.video ? <PlayBadge /> : null}
        </div>
      ) : null}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <TileHeader label={"Post on " + name} meta={formatDate(post.date)} dateTime={post.date} />
        <p className="line-clamp-2 break-words font-sans text-md font-normal leading-[1.6] text-text-dark">
          {postExcerpt(post.text)}
        </p>
        <a
          href={post.url}
          target="_blank"
          rel="noopener noreferrer"
          data-ui-sound=""
          className={"mt-auto " + linkClass}
        >
          View on {name}
          <span className="sr-only">
            , post from {formatDate(post.date)} (opens in a new tab)
          </span>
        </a>
      </div>
    </li>
  );
}

function InstagramTile({ className = "" }: { className?: string }) {
  const profile = socialProfiles.instagram;
  return (
    <li className={tileClass + " gap-3 p-4 " + className} data-activity-tile="instagram">
      <TileHeader label={profile.label} />
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-[4px] border border-cream-3 bg-cream-1 text-taupe-ink"
          style={{
            backgroundImage: "radial-gradient(var(--color-cream-3) 1px, transparent 1px)",
            backgroundSize: "8px 8px",
          }}
        >
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
          </svg>
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="font-display text-deck-sm font-bold uppercase leading-7 tracking-[-0.01em] text-text-dark">
            Follow along on Instagram
          </span>
          <span className={metaClass}>{profile.handle}</span>
        </span>
      </div>
      <a
        href={profile.href}
        target="_blank"
        rel="noopener noreferrer"
        data-ui-sound=""
        className={"mt-auto " + linkClass}
      >
        View on Instagram
        <span className="sr-only">
          , {profile.handle} (opens in a new tab)
        </span>
      </a>
    </li>
  );
}

const githubLink = (
  <a
    href={socialProfiles.github.href}
    target="_blank"
    rel="noopener noreferrer"
    data-ui-sound=""
    className={linkClass}
  >
    View GitHub profile
    <span className="sr-only"> (opens in a new tab)</span>
  </a>
);

const chipClass =
  "inline-flex w-fit items-center rounded-[4px] border border-cream-3 bg-cream-2";

const chipLabelClass =
  "font-sans text-[11px] max-lg:text-[12px] font-normal uppercase leading-4 tracking-[0.04em] text-taupe-ink";

function HandleChip() {
  return (
    <span
      className={
        chipClass +
        " px-1.5 py-0.5 font-sans text-[11px] max-lg:text-[12px] font-normal leading-4 tracking-[0.02em] text-taupe-ink"
      }
    >
      @{socialProfiles.github.handle}
    </span>
  );
}

const nameClass =
  "font-sans text-[15px] font-bold leading-5 tracking-[-0.01em] text-text-dark";

/** Desktop identity: avatar, then name with the @handle chip inline. */
function GithubIdentity() {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <AuthorAvatar size={40} />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={nameClass}>Ashley Bradshaw</span>
          <HandleChip />
        </span>
      </span>
    </div>
  );
}

function longestStreak(days: readonly { count: number }[]) {
  let best = 0;
  let run = 0;
  for (const day of days) {
    run = day.count > 0 ? run + 1 : 0;
    if (run > best) best = run;
  }
  return best;
}

function shortDate(iso: string) {
  const d = new Date(iso + "T00:00:00Z");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return d.getUTCDate() + " " + months[d.getUTCMonth()];
}

function currentStreak(days: readonly ContributionDay[]) {
  let i = days.length - 1;
  // Today may not have a contribution yet, so start from yesterday if so.
  if (i >= 0 && days[i].count === 0) i -= 1;
  let run = 0;
  while (i >= 0 && days[i].count > 0) {
    run += 1;
    i -= 1;
  }
  return run;
}

type SkylineData = {
  days: ContributionDay[];
  total: number;
  stats: SkylineStats;
};

/** Rolling last 12 months from the public contributions page, with stats. */
async function getSkylineData(): Promise<SkylineData | null> {
  const data = await getGithubContributions(socialProfiles.github.handle);
  if (!data || data.days.length === 0) {
    return null;
  }
  const days = data.days;
  let busiest: ContributionDay | null = null;
  for (const d of days) {
    if (d.count > 0 && (!busiest || d.count > busiest.count)) busiest = d;
  }
  return {
    days,
    total: data.total,
    stats: {
      longestStreak: longestStreak(days),
      currentStreak: currentStreak(days),
      busiest: busiest ? { count: busiest.count, label: shortDate(busiest.date) } : null,
      activeDays: days.filter((d) => d.count > 0).length,
      totalDays: days.length,
    },
  };
}

function UnavailableNote() {
  return (
    <p className="font-sans text-[13px] font-normal leading-[1.5]">
      Contribution data is unavailable right now.
    </p>
  );
}

function TotalLine({ total, className = "" }: { total: number; className?: string }) {
  return (
    <p className={"flex shrink-0 items-baseline gap-1.5 " + className}>
      <span className="font-display text-[22px] font-bold leading-none tracking-[-0.02em] text-text-dark">
        {total.toLocaleString("en-GB")}
      </span>
      <span className={chipLabelClass}>
        {total === 1 ? "contribution" : "contributions"} in the last 12 months
      </span>
    </p>
  );
}

/** Mobile and tablet: compact skyline card, 2D by default below 768px. */
async function GithubSmallCard({ idPrefix }: { idPrefix: string }) {
  const data = await getSkylineData();
  const tile = tileClass + " gap-3 p-3 sm:col-span-2 sm:p-4 lg:hidden";

  if (!data) {
    return (
      <li className={tile} data-activity-tile="github-small">
        <GithubIdentity />
        <UnavailableNote />
        <div className="-my-1.5 flex justify-end">{githubLink}</div>
      </li>
    );
  }

  return (
    <li className={tile} data-activity-tile="github-small">
      <div className="flex items-center gap-2.5">
        <AuthorAvatar size={40} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className={nameClass}>Ashley Bradshaw</span>
            <HandleChip />
          </span>
          <TotalLine total={data.total} />
        </div>
      </div>

      <ContributionSkyline
        days={data.days}
        total={data.total}
        stats={data.stats}
        variant="compact"
        idPrefix={idPrefix + "-small"}
      />

      <div className="-my-1.5 flex flex-wrap items-center justify-between gap-x-4">
        <Legend />
        <span className="ml-auto">{githubLink}</span>
      </div>
    </li>
  );
}

function Legend() {
  return (
    <div className="flex items-center gap-1.5" aria-hidden="true">
      <span className={metaClass}>Less</span>
      {[0, 1, 2, 3, 4].map((level) => (
        <span
          key={level}
          className="skyline-swatch block size-[11px] rounded-[3px]"
          data-level={level}
        />
      ))}
      <span className={metaClass}>More</span>
    </div>
  );
}

/** Desktop (lg and up): the full skyline card, 3D by default. */
async function GithubLongCard({ idPrefix }: { idPrefix: string }) {
  const data = await getSkylineData();
  const tile = tileClass + " hidden p-4 lg:col-span-4 lg:flex";

  return (
    <li className={tile} data-activity-tile="github-long">
      {data ? (
        <div className="flex w-full min-w-0 flex-col gap-3">
          <div className="flex items-center justify-between gap-4">
            <GithubIdentity />
            <TotalLine total={data.total} />
          </div>
          <ContributionSkyline
            days={data.days}
            total={data.total}
            stats={data.stats}
            variant="desktop"
            idPrefix={idPrefix + "-year"}
          />
          <div className="-my-1.5 flex flex-wrap items-center justify-end gap-4">
            <Legend />
            {githubLink}
          </div>
        </div>
      ) : (
        <div className="flex w-full flex-col gap-3">
          <GithubIdentity />
          <UnavailableNote />
          <div className="-my-1.5 flex justify-end">{githubLink}</div>
        </div>
      )}
    </li>
  );
}

export async function Activity({ idPrefix = "activity", className = "" }: ActivityProps) {
  const xPosts = activityPosts.filter((p) => p.platform === "x");
  const igPosts = activityPosts.filter((p) => p.platform === "instagram");

  return (
    <div data-activity={idPrefix} className={"w-full " + className}>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {xPosts.slice(0, 4).map((post) => (
          <PostTile key={post.url} post={post} />
        ))}
        {igPosts.length > 0
          ? igPosts.slice(0, 1).map((post) => <PostTile key={post.url} post={post} />)
          : <InstagramTile />}
        <GithubSmallCard idPrefix={idPrefix} />
        <GithubLongCard idPrefix={idPrefix} />
      </ul>
    </div>
  );
}

/** Standalone Activity section with the shared section header, used on Home and Field Notes. */
export async function ActivitySection({ titleId, maskedTitle = false }: ActivitySectionProps) {
  return (
    <section
      id="activity"
      aria-labelledby={titleId}
      className="relative z-0 -mt-px bg-cream-1 text-text-dark"
    >
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-[50px]">
        <SectionHeader
          titleId={titleId}
          subtitle={activitySection.eyebrow}
          title={activitySection.headline}
          maskedTitle={maskedTitle}
        />
        <div className="pb-16 lg:pb-24">
          <Activity idPrefix={titleId} />
        </div>
      </div>
    </section>
  );
}
