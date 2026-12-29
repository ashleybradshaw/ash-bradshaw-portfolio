/**
 * The nav tone: one piece of colour that builds the desktop nav on the first
 * homepage load, then stays on as its hover and focus indicator.
 *
 * It has two edges, and each edge is its own spring. The leading edge is
 * quicker than the trailing one, so the tone stretches as it sets off and
 * gathers itself as it arrives. The intro is the same move as a hover, sent
 * through every item in turn without stopping.
 *
 * There is no animation loop. Each move is simulated once, up front, and handed
 * to the browser as plain transform keyframes, so it stays smooth while React
 * hydrates. The keyframes double as memory: interrupt a move and the next one
 * starts from the exact position and speed of that moment.
 *
 * The root layout inlines this function with toString(), so it must stay self
 * contained: no imports, nothing from module scope. Values live in globals.css.
 */
export function navTone() {
  type Frame = { x: number[]; v: number[]; width: number };

  const nav = document.querySelector<HTMLElement>(".site-nav > nav");
  const tone = nav?.querySelector<HTMLElement>(".nav-tone");
  if (!nav || !tone || !tone.animate) return;

  const STEP = 1000 / 120;
  const stops = [...nav.querySelectorAll<HTMLElement>("[data-nav-stop]")];
  const covers = [...nav.querySelectorAll<HTMLElement>(".nav-cover")];
  const spray = stops[stops.length - 1];
  const styles = getComputedStyle(document.documentElement);

  let frames: Frame[] = [];
  let begin = 0;
  let landed = 0;
  let at: HTMLElement | null = null;
  let aim = "";
  let lift: Animation | undefined;

  const now = () => Number(document.timeline.currentTime);

  // The CSS build may rewrite 500ms as .5s, so read either unit.
  const token = (name: string) => {
    const value = styles.getPropertyValue(name);
    return parseFloat(value) * (/\ds\s*$/.test(value) ? 1000 : 1);
  };

  // Left, right and height inside the nav. Offsets ignore transforms, so an item
  // that is still settling measures as if it were at rest.
  const box = (element: HTMLElement) => {
    let left = 0;
    let node: HTMLElement | null = element;
    while (node && node !== nav) {
      left += node.offsetLeft;
      node = node.offsetParent as HTMLElement | null;
    }
    return [left, left + element.offsetWidth, element.offsetHeight];
  };

  const still = (x: number[]): Frame => ({ x, v: [0, 0, 0], width: x[1] - x[0] });

  const play = (
    element: Element,
    keyframes: Keyframe[],
    duration: number,
    start: number,
    fill: FillMode = "both",
  ) => {
    const animation = element.animate(keyframes, { duration, fill });
    animation.startTime = start;
    return animation;
  };

  // Spring through each leg. Speed is never reset, so it carries between legs.
  const travel = (from: Frame, legs: { to: number[]; hold: number }[]) => {
    const lead = token("--nav-tone-lead");
    const trail = token("--nav-tone-trail");
    const damping = token("--nav-tone-damping");
    const dt = STEP / 1000;
    const path = [from];
    let { x, v } = from;
    for (const { to, hold } of legs) {
      for (let time = 0; time < hold; time += STEP) {
        const front = to[0] + to[1] >= x[0] + x[1] ? 1 : 0;
        v = v.map((speed, i) => {
          const pull = i === front ? lead : trail;
          return speed + (pull * pull * (to[i] - x[i]) - 2 * damping * pull * speed) * dt;
        });
        x = x.map((position, i) => position + v[i] * dt);
        path.push({ x, v, width: to[1] - to[0] });
      }
    }
    path.push(still(legs[legs.length - 1].to));
    return path;
  };

  // Two end caps and a stretching middle, so the corners keep their radius.
  const draw = (path: Frame[], start: number) => {
    const thinnest = token("--nav-tone-thinnest");
    const [left, middle, right] = [...tone.children] as HTMLElement[];
    const cap = left.offsetWidth;
    const shapes: Keyframe[][] = [[], [], []];
    for (const { x, width } of path) {
      const length = Math.max(cap, x[1] - x[0]);
      const height =
        (x[2] / tone.offsetHeight) *
        Math.max(thinnest, Math.min(1, Math.sqrt(width / length)));
      [
        `translateX(${x[0]}px)`,
        `translateX(${x[0] + cap / 2}px) scaleX(${(length - cap) / middle.offsetWidth})`,
        `translateX(${x[0] + length - cap}px)`,
      ].forEach((move, i) => shapes[i].push({ transform: `${move} scaleY(${height})` }));
    }
    frames = path;
    begin = start;
    [left, middle, right].forEach((part, i) =>
      play(part, shapes[i], (path.length - 1) * STEP, start),
    );
  };

  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  const fade = (to: number, duration: number) =>
    play(
      tone,
      [{ opacity: getComputedStyle(tone).opacity }, { opacity: to }],
      calm() ? 0 : duration,
      now(),
    );

  const go = (stop: HTMLElement) => {
    const to = box(stop);
    if (stop === at && aim === String(to)) return;
    at = stop;
    // Mid intro: remember the request, the landing picks it up.
    if (now() < landed) return;
    aim = String(to);
    lift?.cancel();
    const from = frames.length
      ? frames[Math.min(frames.length - 1, Math.max(0, Math.round((now() - begin) / STEP)))]
      : still(box(spray));
    draw(
      calm() ? [still(to), still(to)] : travel(from, [{ to, hold: token("--nav-tone-settle") }]),
      now(),
    );
    // The tone lives in the Spray button, so going there means drying out.
    fade(stop === spray ? 0 : 1, token("--nav-tone-fade"));
  };

  const rest = () => {
    if (at && now() >= landed) fade(0, token("--nav-tone-fade"));
    at = null;
  };

  const uncover = (duration: number) => {
    landed = 0;
    covers.forEach((cover) =>
      play(
        cover,
        [{ opacity: 1, visibility: "visible" }, { opacity: 0, visibility: "hidden" }],
        duration,
        now(),
      ),
    );
  };

  // An item takes a share of the passing tone's speed, gives a little, returns.
  const push = (element: HTMLElement, speed: number, start: number) => {
    const share = token("--home-intro-nav-push");
    const give = token("--home-intro-nav-give");
    const keyframes = Array.from({ length: 16 }, (_, i) => {
      const time = i / 50;
      return { transform: `translateX(${speed * share * time * Math.exp(-give * time)}px)` };
    });
    play(element, keyframes, 300, start, "none");
  };

  const intro = (clock: Animation) => {
    if (landed !== Infinity) return;
    const elapsed = Number(clock.currentTime);
    if (elapsed > token("--home-intro-nav-latest")) {
      uncover(token("--home-intro-nav-compact-duration"));
      return;
    }

    const boxes = stops.map(box);
    const home = boxes[boxes.length - 1];
    // Time per leg follows the square root of its distance, as it would under a
    // steady push. Wide words and the long bar earn more, with no stagger table.
    const weights = boxes.map(([left, right], i) =>
      i === boxes.length - 1 ? 0 : Math.sqrt(i ? right - boxes[i - 1][1] : (right - left) * 4),
    );
    const total = weights.reduce((sum, weight) => sum + weight);
    const legs = boxes.map((to, i) => ({
      to,
      hold: weights[i]
        ? (token("--home-intro-nav-travel") * weights[i]) / total
        : token("--nav-tone-settle"),
    }));

    const [left, , height] = boxes[0];
    const path = travel(still([left, left, height]), legs);
    // Share the hero's clock, so strips, cards and tone are one sequence.
    const start =
      Number(clock.startTime) + Math.max(elapsed, token("--home-intro-nav-launch"));
    const land = path.findIndex(({ x }) => x[0] > home[0] - 2);
    const dry = token("--home-intro-nav-dry");
    const length = land * STEP + dry;

    draw(path, start);
    landed = start + land * STEP;
    lift = play(tone, [{ zIndex: 30 }, { zIndex: 30 }], length, start, "none");
    play(
      tone,
      [
        { opacity: 0 },
        { opacity: 1, offset: 60 / length },
        { opacity: 1, offset: (land * STEP) / length, easing: "ease-in-out" },
        { opacity: 0 },
      ],
      length,
      start,
    );

    // Each cover's edge is the tone's trailing edge, so words appear in its wake.
    covers.forEach((cover) => {
      const [from, to] = box(cover);
      play(
        cover.firstElementChild as HTMLElement,
        path.map(({ x }, i) => ({
          transform: `translateX(${i < land ? `${Math.max(0, Math.min(to, x[0]) - from)}px` : "100%"})`,
        })),
        (path.length - 1) * STEP,
        start,
      );
    });

    stops.forEach((stop, i) => {
      if (stop === spray) return;
      const middle = (boxes[i][0] + boxes[i][1]) / 2;
      const passed = path.findIndex(({ x }) => x[0] > middle);
      push(stop, path[passed].v[0], start + passed * STEP);
    });
    const impact = path.findIndex(({ x }) => x[1] > home[0]);
    [spray, tone].forEach((element) => push(element, path[impact].v[1], landed));

    setTimeout(() => {
      // Cleared by hand: a timer can fire before the timeline's next frame.
      landed = 0;
      const wanted = at;
      at = null;
      if (wanted) go(wanted);
    }, landed - now());
  };

  const stopFor = (target: EventTarget | null) => {
    const stop = (target as Element).closest<HTMLElement>("[data-nav-stop]");
    return stop === stops[0] ? null : stop;
  };

  // Captured on window: until the nav hydrates, React stops these events at the
  // document, so a listener on the nav itself would miss them.
  const within = <T extends "pointerover" | "focusin" | "focusout">(
    type: T,
    handle: (event: WindowEventMap[T]) => void,
  ) =>
    window.addEventListener(
      type,
      (event) => {
        if (nav.contains(event.target as Node)) handle(event);
      },
      true,
    );

  within("pointerover", (event) => {
    const stop = stopFor(event.target);
    if (stop) go(stop);
  });
  within("focusin", (event) => {
    // Never leave keyboard focus on something the intro has yet to show.
    if (now() < landed) uncover(0);
    const stop = stopFor(event.target);
    if (stop) go(stop);
    else rest();
  });
  within("focusout", (event) => {
    if (!nav.contains(event.relatedTarget as Node | null) && !nav.matches(":hover")) rest();
  });
  nav.addEventListener("pointerleave", () => {
    const focused = nav.querySelector("li a:focus-visible");
    const stop = focused && stopFor(focused);
    if (stop) go(stop);
    else rest();
  });

  const resize = new ResizeObserver(() => {
    if (at) go(at);
  });
  [nav, ...stops].forEach((element) => resize.observe(element));

  // The covers only have a CSS animation while the first-load gate is open on
  // desktop, so its presence is the cue. It is also the clock the hero runs on.
  const clock = covers[0]?.getAnimations()[0];
  if (clock) {
    landed = Infinity;
    // Measure with the real fonts, but wait no longer than the launch: Safari can
    // hold fonts.ready back until well after the fonts are usable.
    const fonts = () =>
      document.fonts.status === "loaded" ||
      Promise.race([
        document.fonts.ready,
        new Promise((resolve) =>
          setTimeout(resolve, token("--home-intro-nav-launch") - Number(clock.currentTime)),
        ),
      ]);
    clock.ready
      .then(fonts)
      .then(() => intro(clock))
      .catch(() => uncover(0));
  }
}

export const NAV_TONE_SCRIPT = `(${navTone.toString()})()`;
