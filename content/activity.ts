/**
 * Activity section content: social profiles and hand-kept posts.
 *
 * X posts were pulled from @ashjonbradshaw on 18 Dec 2026 with the X API. The
 * text is exactly as posted (t.co links and hashtags included); the tiles show
 * a shortened version with links and trailing hashtags removed. Media is each
 * post's image, or the preview image of its video, saved as WebP with metadata
 * stripped in public/activity. Add, remove or reorder entries by hand.
 * Instagram has no public API, so its posts are only ever added by hand here.
 */

/** Section header copy. The headline is a placeholder for Ashley to change. */
export const activitySection = {
  eyebrow: "ACTIVITY",
  headline: "FROM THE WORKBENCH.",
};

/** One-line bio on the desktop contributions card. Placeholder for Ashley to change. */
export const githubBio = "Senior Product Designer and Design Engineer. Product, design systems and front end.";

export type ActivityPlatform = "x" | "instagram";

export type ActivityPost = {
  platform: ActivityPlatform;
  /** Exact post text. */
  text: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  /** Permalink to the post. */
  url: string;
  /** Optional local WebP image (metadata stripped) shown above the text. */
  image?: {
    src: string;
    alt: string;
    width: number;
    height: number;
    /** Set when the image is a video preview, so the tile shows a play badge. */
    video?: boolean;
  };
};

export const socialProfiles = {
  x: {
    label: "X",
    handle: "@ashjonbradshaw",
    href: "https://x.com/ashjonbradshaw",
  },
  instagram: {
    label: "Instagram",
    handle: "@ashleyjohnbradshaw",
    href: "https://www.instagram.com/ashleyjohnbradshaw/",
  },
  github: {
    label: "GitHub",
    handle: "ashleybradshaw",
    href: "https://github.com/ashleybradshaw",
  },
  linkedin: {
    label: "LinkedIn",
    handle: "ashleyjohnbradshaw",
    href: "https://www.linkedin.com/in/ashleyjohnbradshaw/",
  },
} as const;

export const activityPosts: readonly ActivityPost[] = [
  {
    platform: "x",
    date: "2026-11-09",
    url: "https://x.com/ashjonbradshaw/status/2119609213328502907",
    text: "We've got our app out. Just over 500 users 🎈\n\nRepDaily uses your phone camera to count every clean push-up. Set it down, hit the deck, and it does the rest.\n\nHave a look and tell me what you think.\nhttps://t.co/IjCjsiay2D\n\n#RepDaily #Cursor #Grok https://t.co/l01Gw9tU8F",
    image: {
      src: "/activity/x-repdaily.webp",
      alt: "Laptop screen showing the lime RepDaily website with the headline Push-Ups. Done Daily. and app store badges",
      width: 1200,
      height: 900,
      video: true,
    },
  },
  {
    platform: "x",
    date: "2026-10-23",
    url: "https://x.com/ashjonbradshaw/status/2113761709835886916",
    text: "New project on the way. #ErgTrainer https://t.co/LHjxLr8m4N",
    image: {
      src: "/activity/x-ergtrainer.webp",
      alt: "A rider on a stationary bike against a lime green studio backdrop, with the ErgTrainer logo and the words Legs in. Watts out.",
      width: 1600,
      height: 900,
    },
  },
  {
    platform: "x",
    date: "2026-09-18",
    url: "https://x.com/ashjonbradshaw/status/2100747004380913674",
    text: "Couldn’t pick one colour, so I decided to spray&pray! Except the contrast math actually works.\n\nUpdated my site with a dynamic colour cycle built with Cursor. Auto-calculates luminance so text stays WCAG-winning on every page.\n\nhttps://t.co/8xCNer1PFv\n#DesignEngineering #CursorAI https://t.co/HV4pYvSyhj",
    image: {
      src: "/activity/x-spray.webp",
      alt: "Ashley Bradshaw portfolio hero in cyan on dark purple, with a Spray button in the top right",
      width: 1200,
      height: 647,
      video: true,
    },
  },
];
