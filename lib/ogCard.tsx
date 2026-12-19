import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const CREAM = "#FFF9E6";
const INK = "#0A0127";
const TAUPE_INK = "#6E6855";
const ACCENT = "#FF0E00";
const ACCENT_INK = "#13014C";
const RULE = "#E1DBC8";

const FONT_DIR = path.join(process.cwd(), "assets", "og");

let ogFontsPromise: ReturnType<typeof readOgFonts> | null = null;

/** Reads the OG fonts once per server process and reuses them for every image route. */
export function loadOgFonts() {
  ogFontsPromise ??= readOgFonts().catch((error: unknown) => {
    ogFontsPromise = null;
    throw error;
  });
  return ogFontsPromise;
}

async function readOgFonts() {
  const [display, sans, sansBold] = await Promise.all([
    readFile(path.join(FONT_DIR, "PalanquinDark-Bold.ttf")),
    readFile(path.join(FONT_DIR, "PlusJakartaSans-Regular.ttf")),
    readFile(path.join(FONT_DIR, "PlusJakartaSans-Bold.ttf")),
  ]);
  return [
    { name: "Palanquin Dark", data: display, weight: 700 as const, style: "normal" as const },
    { name: "Plus Jakarta Sans", data: sans, weight: 400 as const, style: "normal" as const },
    { name: "Plus Jakarta Sans", data: sansBold, weight: 700 as const, style: "normal" as const },
  ];
}

/** Read a public WebP cover and return a PNG data URL that satori can draw. */
export async function coverDataUrl(coverImage: string) {
  const file = path.join(process.cwd(), "public", coverImage);
  const png = await sharp(file)
    .resize(OG_SIZE.width, OG_SIZE.height, { fit: "cover", position: "centre" })
    .png()
    .toBuffer();
  return `data:image/png;base64,${png.toString("base64")}`;
}

/** Split "Project: Hook" at the first ": " to match the article H1. */
export function splitTitle(title: string) {
  const index = title.indexOf(": ");
  if (index === -1) return { main: title, hook: "" };
  return { main: title.slice(0, index + 1), hook: title.slice(index + 2) };
}

function Mark({ color }: { color: string }) {
  return (
    <div
      style={{
        display: "flex",
        fontFamily: "Plus Jakarta Sans",
        fontWeight: 700,
        fontSize: 22,
        letterSpacing: 0.2,
        color,
      }}
    >
      ashleybradshaw.co.uk
    </div>
  );
}

function Eyebrow({ label, color, dot }: { label: string; color: string; dot: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <div style={{ display: "flex", width: 14, height: 14, borderRadius: 4, backgroundColor: dot }} />
      <div
        style={{
          display: "flex",
          fontFamily: "Plus Jakarta Sans",
          fontWeight: 700,
          fontSize: 22,
          letterSpacing: 3,
          textTransform: "uppercase",
          color,
        }}
      >
        {label}
      </div>
    </div>
  );
}

function titleSize(main: string, hook: string) {
  const longest = Math.max(main.length, hook.length);
  if (longest > 44) return { main: 60, hook: 46 };
  if (longest > 30) return { main: 70, hook: 52 };
  return { main: 84, hook: 60 };
}

/** Per-article card: cover image behind a legibility gradient, or a typographic plate. */
export function ArticleOgCard({
  title,
  category,
  cover,
  eyebrow,
}: {
  title: string;
  category: string;
  cover: string | null;
  /** Eyebrow text. Defaults to "Field Notes / {category}". */
  eyebrow?: string;
}) {
  const { main, hook } = splitTitle(title);
  const size = titleSize(main, hook);
  const onPhoto = Boolean(cover);
  const text = onPhoto ? CREAM : INK;
  const soft = onPhoto ? "rgba(255,249,230,0.82)" : TAUPE_INK;

  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        width: "100%",
        height: "100%",
        backgroundColor: onPhoto ? INK : CREAM,
        overflow: "hidden",
      }}
    >
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cover}
          alt=""
          width={OG_SIZE.width}
          height={OG_SIZE.height}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : (
        <div
          style={{
            position: "absolute",
            right: -150,
            top: -190,
            width: 520,
            height: 520,
            borderRadius: 9999,
            border: `28px solid ${ACCENT}`,
            display: "flex",
          }}
        />
      )}
      {cover ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            backgroundImage:
              "linear-gradient(180deg, rgba(10,1,39,0.35) 0%, rgba(10,1,39,0.05) 30%, rgba(10,1,39,0.72) 68%, rgba(10,1,39,0.94) 100%)",
          }}
        />
      ) : null}

      <div
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: "56px 64px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Eyebrow label={eyebrow ?? `Field Notes / ${category}`} color={text} dot={ACCENT} />
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontFamily: "Palanquin Dark",
              fontWeight: 700,
              fontSize: size.main,
              lineHeight: 1.02,
              letterSpacing: -1,
              textTransform: "uppercase",
              color: text,
              maxWidth: 1040,
            }}
          >
            {main}
          </div>
          {hook ? (
            <div
              style={{
                display: "flex",
                marginTop: 10,
                fontFamily: "Palanquin Dark",
                fontWeight: 700,
                fontSize: size.hook,
                lineHeight: 1.06,
                letterSpacing: -0.5,
                textTransform: "uppercase",
                color: onPhoto ? CREAM : ACCENT_INK,
                maxWidth: 1040,
              }}
            >
              {hook}
            </div>
          ) : null}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: 36,
              paddingTop: 24,
              borderTop: `2px solid ${onPhoto ? "rgba(255,249,230,0.28)" : RULE}`,
            }}
          >
            <div
              style={{
                display: "flex",
                fontFamily: "Plus Jakarta Sans",
                fontWeight: 400,
                fontSize: 22,
                color: soft,
              }}
            >
              Ashley Bradshaw
            </div>
            <Mark color={soft} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Default site card for every page that is not a Field Note. */
export function SiteOgCard() {
  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        width: "100%",
        height: "100%",
        backgroundColor: CREAM,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          right: -170,
          top: -210,
          width: 560,
          height: 560,
          borderRadius: 9999,
          border: `30px solid ${ACCENT}`,
          display: "flex",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: 150,
          bottom: 150,
          width: 22,
          height: 22,
          borderRadius: 9999,
          backgroundColor: ACCENT,
          display: "flex",
        }}
      />
      <div
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: "60px 72px",
        }}
      >
        <Mark color={INK} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontFamily: "Palanquin Dark",
              fontWeight: 700,
              fontSize: 104,
              lineHeight: 1,
              letterSpacing: -2,
              textTransform: "uppercase",
              color: INK,
            }}
          >
            Ashley Bradshaw
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 22,
              fontFamily: "Plus Jakarta Sans",
              fontWeight: 400,
              fontSize: 34,
              color: ACCENT_INK,
            }}
          >
            Senior Product Designer and Design Engineer
          </div>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingTop: 24,
            borderTop: `2px solid ${RULE}`,
          }}
        >
          <div style={{ display: "flex", fontFamily: "Plus Jakarta Sans", fontSize: 22, color: TAUPE_INK }}>
            Manchester, UK
          </div>
          <Mark color={TAUPE_INK} />
        </div>
      </div>
    </div>
  );
}
