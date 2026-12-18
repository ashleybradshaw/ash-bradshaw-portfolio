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
  const bg = style.getPropertyValue("--hero-bg").trim() || "#FF0E00";
  const ink = style.getPropertyValue("--hero-text").trim() || "#13014C";
  return { bg, ink };
}

function ballCountFor(width: number) {
  if (width < 640) return 22;
  if (width < 1024) return 34;
  return 48;
}

function radiusFor(width: number) {
  const base = width < 640 ? 16 : 24;
  return base * (0.65 + Math.random() * 0.8);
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

  const balls = () =>
    Composite.allBodies(engine.world).filter((body) => body.label === "ball");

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
    Composite.add(engine.world, created);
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
  dropBalls(ballCountFor(width));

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

  const syncRunning = () => {
    if (destroyed) return;
    if (visible && !document.hidden) {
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
  };
  const resizeObserver = new ResizeObserver(() => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(applyResize, RESIZE_DEBOUNCE_MS);
  });
  resizeObserver.observe(container);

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
      document.removeEventListener("visibilitychange", onVisibility);
      Events.off(engine, "beforeUpdate");
      Runner.stop(runner);
      Render.stop(render);
      Mouse.clearSourceEvents(mouse);
      Composite.clear(engine.world, false);
      Engine.clear(engine);
      render.canvas.remove();
      render.textures = {};
      delete container.dataset.ballPoolState;
    },
  };
}
