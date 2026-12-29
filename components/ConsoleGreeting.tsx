"use client";

import { useEffect } from "react";
import { CONTACT_URL } from "@/lib/site";

const LINE_ONE = "Inspecting my work? That's the best kind of interview.";
const LINE_TWO = "Designed in Figma, built in code, argued with in Safari.";
const LINE_THREE =
  "Open to contract roles from January 2027. The contact page is one click away. " +
  CONTACT_URL;
const LINE_FOUR =
  "/* No !important was harmed in the making of this site. Well. One. */";

const LINE_ONE_STYLE = [
  "font-family: 'Palanquin Dark', sans-serif",
  "font-weight: 700",
  "color: #FF0E00",
].join("; ");

const LINE_REST_STYLE = "color: #13014C";

let greeted = false;

function palanquinFamily() {
  const loaded = getComputedStyle(document.documentElement)
    .getPropertyValue("--font-palanquin-dark")
    .trim();
  return loaded ? `${loaded}, 'Palanquin Dark', sans-serif` : "'Palanquin Dark', sans-serif";
}

/** Once per full load. Module state survives Strict Mode remounts and client navigations. */
export function ConsoleGreeting() {
  useEffect(() => {
    if (greeted) {
      return;
    }
    greeted = true;

    const headingStyle = LINE_ONE_STYLE.replace(
      "'Palanquin Dark', sans-serif",
      palanquinFamily(),
    );

    console.log("%c" + LINE_ONE, headingStyle);
    console.log("%c" + LINE_TWO, LINE_REST_STYLE);
    console.log("%c" + LINE_THREE, LINE_REST_STYLE);
    console.log("%c" + LINE_FOUR, LINE_REST_STYLE);
  }, []);

  return null;
}
