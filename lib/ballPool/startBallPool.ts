import Matter from "matter-js";

export type BallPoolHandle = {
  /** Drop the balls again from the top. */
  reset: () => void;
  /** Drop a few more balls in. */
  addBalls: (count?: number) => void;
  /** Re-read the live Spray tokens and repaint. */
  recolour: () => void;
  destroy: () => void;
  ballCount: () => number;
};

type Palette = { bg: string; ink: string };

const WALL = 80;
const MAX_BALLS = 90;
const RESIZE_DEBOUNCE_MS = 160;

function readPalette(): Palette {
  const style = window.getComputedStyle(document.documentElement);
  const bg = style.getPropertyValue("--hero-bg").trim() || "#FFF9E6";
  const ink = style.getPropertyValue("--hero-text").trim() || "#171512";
  return { bg, ink };
}

function ballCountFor(width: number) {
  if (width < 640) return 22;
  if (width < 1024) return 34;
  return 48;
}

/** Below md (768px viewport) the pool uses smaller balls sized from the panel width. */
const MOBILE_QUERY = "(max-width: 767px)";
/** Largest mobile ball diameter as a share of the panel width (about 59px at 390). */
const MOBILE_MAX_DIAMETER_RATIO = 0.17;
const MOBILE_MIN_RADIUS_RATIO = 0.5;

function isMobileViewport() {
  return window.matchMedia(MOBILE_QUERY).matches;
}

/** Cap keeps balls modest on wide stacked panels (for example 767px). */
const MOBILE_MAX_DIAMETER_CAP = 68;

function mobileMaxRadius(width: number) {
  return Math.min(width * MOBILE_MAX_DIAMETER_RATIO, MOBILE_MAX_DIAMETER_CAP) / 2;
}

function radiusFor(width: number) {
  if (isMobileViewport()) {
    const max = mobileMaxRadius(width);
    return max * (MOBILE_MIN_RADIUS_RATIO + Math.random() * (1 - MOBILE_MIN_RADIUS_RATIO));
  }
  const base = width < 640 ? 16 : 24;
  return base * (0.65 + Math.random() * 0.8);
}

/** Ball count for a panel: on mobile, enough small balls to fill roughly the bottom half. */
function targetCountFor(width: number, height: number) {
  if (isMobileViewport()) {
    const max = mobileMaxRadius(width);
    const meanRadius = max * ((MOBILE_MIN_RADIUS_RATIO + 1) / 2);
    const meanArea = Math.PI * meanRadius * meanRadius * 1.3;
    return Math.max(12, Math.min(60, Math.round((width * height * 0.42) / meanArea)));
  }
  return ballCountFor(width);
}

/**
 * Matter.js ball pool. Only ever loaded through a dynamic import() after the
 * visitor clicks "Click to play", so matter-js stays out of the initial load.
 */
export function startBallPool(container: HTMLElement): BallPoolHandle {
  const {
    Engine,
    Render,
    Runner,
    Bodies,
    Body,
    Composite,
    Mouse,
    MouseConstraint,
    Events,
  } = Matter;

  let width = Math.max(1, container.clientWidth);
  let height = Math.max(1, container.clientHeight);
  let palette = readPalette();
  let destroyed = false;
  let visible = true;
  let ballTotal = 0;
  let mobileMode = isMobileViewport();

  const engine = Engine.create();
  const render = Render.create({
    element: container,
    engine,
    options: {
      width,
      height,
      wireframes: false,
      background: palette.bg,
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
    },
  });
  render.canvas.setAttribute("aria-hidden", "true");
  render.canvas.style.display = "block";
  render.canvas.style.width = "100%";
  render.canvas.style.height = "100%";
  render.canvas.dataset.ballPoolCanvas = "";

  const runner = Runner.create();

  const paintBall = (body: Matter.Body, index: number) => {
    const outline = index % 3 === 1;
    body.render.fillStyle = outline ? palette.bg : palette.ink;
    body.render.strokeStyle = palette.ink;
    body.render.lineWidth = outline ? 3 : 0;
  };

  const makeBall = (x: number, y: number, index: number) => {
    const ball = Bodies.circle(x, y, radiusFor(width), {
      restitution: 0.55,
      friction: 0.05,
      frictionAir: 0.012,
    });
    ball.label = "ball";
    Body.setAngle(ball, Math.random() * Math.PI);
    paintBall(ball, index);
    return ball;
  };

  // Cached list of ball bodies, kept in step with dropBalls and the respawn paths,
  // so the per-tick bounds check does not filter every body in the world.
  let ballBodies: Matter.Body[] = [];
  const balls = () => ballBodies;

  const dropBalls = (count: number) => {
    const room = Math.max(0, MAX_BALLS - ballTotal);
    const n = Math.min(count, room);
    const created: Matter.Body[] = [];
    for (let i = 0; i < n; i += 1) {
      const x = WALL + Math.random() * Math.max(1, width - WALL * 2);
      const y = -40 - Math.random() * height * 0.8;
      created.push(makeBall(x, y, ballTotal + i));
    }
    ballTotal += n;
    ballBodies.push(...created);
    Composite.add(engine.world, created);
  };

  const clearBalls = () => {
    Composite.remove(engine.world, ballBodies);
    ballBodies = [];
    ballTotal = 0;
  };

  let walls: Matter.Body[] = [];
  const buildWalls = () => {
    Composite.remove(engine.world, walls);
    const options = { isStatic: true, render: { fillStyle: palette.ink } };
    walls = [
      Bodies.rectangle(width / 2, height + WALL / 2, width + WALL * 2, WALL, options),
      Bodies.rectangle(-WALL / 2, height / 2, WALL, height * 4, options),
      Bodies.rectangle(width + WALL / 2, height / 2, WALL, height * 4, options),
    ];
    for (const wall of walls) wall.label = "wall";
    Composite.add(engine.world, walls);
  };

  const paintAll = () => {
    render.options.background = palette.bg;
    balls().forEach((ball, index) => paintBall(ball, index));
    for (const wall of walls) wall.render.fillStyle = palette.ink;
  };

  const recolour = () => {
    palette = readPalette();
    paintAll();
  };

  buildWalls();
  dropBalls(targetCountFor(width, height));

  // Drag with mouse or touch.
  const mouse = Mouse.create(render.canvas);
  const mouseConstraint = MouseConstraint.create(engine, {
    mouse,
    constraint: { stiffness: 0.2, render: { visible: false } },
  });
  Composite.add(engine.world, mouseConstraint);
  render.mouse = mouse;
  // Matter hijacks the wheel; let the page scroll normally over the pool.
  const wheelTarget = mouse as unknown as {
    element: HTMLElement;
    mousewheel: EventListener;
  };
  wheelTarget.element.removeEventListener("wheel", wheelTarget.mousewheel);
  wheelTarget.element.removeEventListener("DOMMouseScroll", wheelTarget.mousewheel);
  // Matter's touch handlers call preventDefault, which blocks scrolling and
  // throws "Unable to preventDefault inside passive event listener" if rebound
  // as passive. Drive Matter from our own listeners instead: empty-space
  // swipes keep pan-y scrolling, and a gesture that starts on a ball (with a
  // slightly enlarged hit radius) owns the drag until touchend or touchcancel.
  const touchTarget = mouse as unknown as {
    element: HTMLElement;
    mousemove: EventListener;
    mousedown: EventListener;
    mouseup: EventListener;
  };
  touchTarget.element.removeEventListener("touchmove", touchTarget.mousemove);
  touchTarget.element.removeEventListener("touchstart", touchTarget.mousedown);
  touchTarget.element.removeEventListener("touchend", touchTarget.mouseup);

  const TOUCH_HIT_PAD = 8;
  let draggingBall = false;

  const canvasPoint = (event: TouchEvent) => {
    const touch = event.changedTouches[0] ?? event.touches[0];
    const canvas = render.canvas;
    if (!touch) {
      return { x: 0, y: 0 };
    }
    const bounds = canvas.getBoundingClientRect();
    const pixelRatio = mouse.pixelRatio || 1;
    const scaleX =
      (canvas.clientWidth / (canvas.width || canvas.clientWidth)) * pixelRatio;
    const scaleY =
      (canvas.clientHeight / (canvas.height || canvas.clientHeight)) * pixelRatio;
    return {
      x: (touch.pageX - bounds.left - window.scrollX) / scaleX,
      y: (touch.pageY - bounds.top - window.scrollY) / scaleY,
    };
  };

  const ballAt = (x: number, y: number, pad: number) => {
    let nearest: Matter.Body | null = null;
    let nearestDist = Infinity;
    for (const ball of balls()) {
      const radius = (ball.circleRadius ?? 0) + pad;
      const dist = Math.hypot(x - ball.position.x, y - ball.position.y);
      if (dist <= radius && dist < nearestDist) {
        nearest = ball;
        nearestDist = dist;
      }
    }
    return nearest;
  };

  const callMatterTouch = (handler: EventListener, event: TouchEvent) => {
    const original = event.preventDefault.bind(event);
    event.preventDefault = () => {};
    try {
      handler(event);
    } finally {
      event.preventDefault = original;
    }
  };

  const onTouchStart = (event: TouchEvent) => {
    if (event.touches.length !== 1) {
      return;
    }
    const point = canvasPoint(event);
    const hit = ballAt(point.x, point.y, TOUCH_HIT_PAD);
    if (!hit) {
      draggingBall = false;
      return;
    }

    draggingBall = true;
    callMatterTouch(touchTarget.mousedown, event);
    const radius = hit.circleRadius ?? 0;
    if (Math.hypot(point.x - hit.position.x, point.y - hit.position.y) > radius) {
      mouse.position.x = hit.position.x;
      mouse.position.y = hit.position.y;
    }
  };

  const onTouchMove = (event: TouchEvent) => {
    if (!draggingBall) {
      return;
    }
    if (event.cancelable) {
      event.preventDefault();
    }
    callMatterTouch(touchTarget.mousemove, event);
  };

  const onTouchEnd = (event: TouchEvent) => {
    if (!draggingBall) {
      return;
    }
    draggingBall = false;
    callMatterTouch(touchTarget.mouseup, event);
  };

  touchTarget.element.addEventListener("touchstart", onTouchStart, {
    passive: true,
  });
  touchTarget.element.addEventListener("touchmove", onTouchMove, {
    passive: false,
  });
  touchTarget.element.addEventListener("touchend", onTouchEnd);
  touchTarget.element.addEventListener("touchcancel", onTouchEnd);
  window.addEventListener("touchend", onTouchEnd);
  window.addEventListener("touchcancel", onTouchEnd);

  // Keep balls inside if the window shrinks mid-play.
  Events.on(engine, "beforeUpdate", () => {
    for (const ball of balls()) {
      if (ball.position.y > height + WALL * 2 || ball.position.x < -WALL * 2 || ball.position.x > width + WALL * 2) {
        Body.setPosition(ball, {
          x: WALL + Math.random() * Math.max(1, width - WALL * 2),
          y: -40,
        });
        Body.setVelocity(ball, { x: 0, y: 0 });
      }
    }
  });

  // Both loops are started once below, so the guard begins as running.
  let running = true;
  const syncRunning = () => {
    if (destroyed) return;
    const shouldRun = visible && !document.hidden;
    if (shouldRun === running) return;
    running = shouldRun;
    if (shouldRun) {
      Runner.run(runner, engine);
      Render.run(render);
    } else {
      Runner.stop(runner);
      Render.stop(render);
    }
  };

  const intersection = new IntersectionObserver(
    (entries) => {
      const entry = entries[entries.length - 1];
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.15;
      syncRunning();
    },
    { threshold: [0, 0.15, 0.5] },
  );
  intersection.observe(container);

  const onVisibility = () => syncRunning();
  document.addEventListener("visibilitychange", onVisibility);

  // Spray writes tokens onto the root style; follow it live.
  const sprayObserver = new MutationObserver(() => recolour());
  sprayObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["style", "class", "data-theme"],
  });

  let resizeTimer = 0;
  const applyResize = () => {
    const nextWidth = Math.max(1, container.clientWidth);
    const nextHeight = Math.max(1, container.clientHeight);
    if (nextWidth === width && nextHeight === height) return;
    width = nextWidth;
    height = nextHeight;
    Render.setSize(render, width, height);
    buildWalls();
    rescaleForBreakpoint();
    fitMobileBalls();
    keepInside();
  };

  /** On mobile, keep ball sizes in proportion when the panel width changes. */
  const fitMobileBalls = () => {
    if (!mobileMode) return;
    const max = mobileMaxRadius(width);
    for (const ball of balls()) {
      const radius = ball.circleRadius ?? 0;
      if (radius > max * 1.02) {
        const factor = max / radius;
        Body.scale(ball, factor, factor);
      }
    }
    // If the balls were capped earlier and the panel grew again, respawn at the right size.
    const largest = Math.max(0, ...balls().map((ball) => ball.circleRadius ?? 0));
    if (largest > 0 && largest < max * MOBILE_MIN_RADIUS_RATIO * 0.98) {
      clearBalls();
      dropBalls(targetCountFor(width, height));
    }
  };

  /** Crossing the md breakpoint swaps between mobile and larger balls: respawn at the right size. */
  const rescaleForBreakpoint = () => {
    const nextMobile = isMobileViewport();
    if (nextMobile === mobileMode) return;
    mobileMode = nextMobile;
    clearBalls();
    dropBalls(targetCountFor(width, height));
  };
  // When the panel changes size, keep every settled ball inside the new bounds.
  const keepInside = () => {
    for (const ball of balls()) {
      const radius = ball.circleRadius ?? 0;
      const x = Math.min(Math.max(ball.position.x, radius), Math.max(radius, width - radius));
      const y = Math.min(ball.position.y, height - radius);
      if (x !== ball.position.x || y !== ball.position.y) {
        Body.setPosition(ball, { x, y });
        Body.setVelocity(ball, { x: 0, y: 0 });
      }
    }
  };

  const resizeObserver = new ResizeObserver(() => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(applyResize, RESIZE_DEBOUNCE_MS);
  });
  resizeObserver.observe(container);

  // A viewport breakpoint change can leave the panel size untouched, so watch it directly.
  const mobileMedia = window.matchMedia(MOBILE_QUERY);
  const onBreakpointChange = () => {
    // Wait for the layout to settle so the new balls are sized from the new panel.
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(applyResize, RESIZE_DEBOUNCE_MS);
  };
  mobileMedia.addEventListener("change", onBreakpointChange);

  Render.run(render);
  Runner.run(runner, engine);
  container.dataset.ballPoolState = "live";

  return {
    reset: () => {
      const existing = balls();
      existing.forEach((ball, index) => {
        Body.setPosition(ball, {
          x: WALL + Math.random() * Math.max(1, width - WALL * 2),
          y: -40 - index * 18 - Math.random() * 60,
        });
        Body.setVelocity(ball, { x: (Math.random() - 0.5) * 4, y: 0 });
        Body.setAngularVelocity(ball, 0);
      });
    },
    addBalls: (count = 6) => dropBalls(count),
    recolour,
    ballCount: () => balls().length,
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      window.clearTimeout(resizeTimer);
      intersection.disconnect();
      sprayObserver.disconnect();
      resizeObserver.disconnect();
      mobileMedia.removeEventListener("change", onBreakpointChange);
      document.removeEventListener("visibilitychange", onVisibility);
      Events.off(engine, "beforeUpdate");
      running = false;
      Runner.stop(runner);
      Render.stop(render);
      touchTarget.element.removeEventListener("touchstart", onTouchStart);
      touchTarget.element.removeEventListener("touchmove", onTouchMove);
      touchTarget.element.removeEventListener("touchend", onTouchEnd);
      touchTarget.element.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      Mouse.clearSourceEvents(mouse);
      Composite.clear(engine.world, false);
      Engine.clear(engine);
      render.canvas.remove();
      render.textures = {};
      delete container.dataset.ballPoolState;
    },
  };
}
