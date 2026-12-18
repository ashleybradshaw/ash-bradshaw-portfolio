/** Descriptive hero alt text per project, written from the hero image itself. */
export const heroAltBySlug: Record<string, string> = {
  credability:
    "Five phones showing CredAbility app screens, including a credit score of 409 marked Needs attention, on a purple background with colourful 3D shapes",
  "emma-finance":
    "Emma Acorns concept artwork: a blue squirrel mascot beside the Emma Acorns logo on a pink, blue and purple gradient",
  "gamer-wager":
    "Gamer Wager logo, a gold game controller wearing a crown, on a dark purple background with orange arcs",
  readygo:
    "A cyclist adjusting his bike shoe and a runner tying her laces in black kit, getting ready in a bright studio",
  "reebok-zoku-runner":
    "Reebok Classic and ZOKU Runner branding over a framed image of a dark Reebok trainer on pink marble",
  repdaily:
    "A phone showing the RepDaily dashboard with a Reptier Progression card and weekly stats, resting on a black dumbbell against a lime background",
};

/** Card alt text: the hero description, falling back to the project name. */
export function projectHeroAlt(slug: string, title: string) {
  return heroAltBySlug[slug] ?? `${title} project image`;
}
