/** Session flag: the homepage first-load reveal runs once per tab session. */
export const HOME_INTRO_SESSION_KEY = "ab-home-intro";

/** Timestamp written when the intro starts, so a quick remount does not skip it. */
export const HOME_INTRO_STARTED_KEY = "ab-home-intro-at";

/** Present on `<html>` only while the first-load reveal is allowed to hide start states. */
export const HOME_INTRO_CLASS = "js-home-intro";

/** Added after the intro window so later client visits to home stay instant. */
export const HOME_INTRO_DONE_CLASS = "js-home-intro-done";

/** Marks scroll-reveal targets as ready to hide until they enter the viewport. */
export const HOME_REVEAL_READY_ATTR = "data-home-reveal-ready";

/**
 * Inline head script. Runs before first paint on a full load of home.
 * Sets the intro class only when motion is allowed and this session has not
 * already played the reveal. If anything throws, the class is never added and
 * the page stays fully visible.
 */
export const HOME_INTRO_SCRIPT = `(function(){try{var d=document.documentElement;if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;if(sessionStorage.getItem("${HOME_INTRO_SESSION_KEY}")==="1")return;var p=location.pathname;if(p!=="/"&&p!=="")return;d.classList.add("${HOME_INTRO_CLASS}");sessionStorage.setItem("${HOME_INTRO_SESSION_KEY}","1");sessionStorage.setItem("${HOME_INTRO_STARTED_KEY}",String(Date.now()));}catch(e){}})();`;
