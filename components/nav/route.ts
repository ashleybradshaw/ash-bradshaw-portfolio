import type { NavLink } from "@/lib/content/types";

export function resolveHref(item: NavLink) {
  return item.href.startsWith("#") ? `/${item.href}` : item.href;
}

/** Marks the nav link for the current route. Home section links are never current. */
export function isCurrentRoute(item: NavLink, pathname: string) {
  if (item.external) {
    return false;
  }

  const href = resolveHref(item);
  const within = (route: string) =>
    pathname === route || pathname.startsWith(`${route}/`);

  if (href.includes("#")) {
    const section = href.slice(href.indexOf("#"));
    if (section === "#about") {
      return within("/about");
    }
    if (section === "#works") {
      return within("/works");
    }
    return false;
  }

  return within(href);
}
