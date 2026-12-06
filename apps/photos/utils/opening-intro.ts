/** sessionStorage key set once the home page intro has played (or was skipped). */
export const INTRO_SEEN_KEY = "hasSeenOpeningAnimation";

/**
 * Inline script for the home page, placed before the intro. It runs before the
 * intro is parsed, so a visitor who saw it this session never gets a frame of
 * it: `html[data-intro-seen]` hides it in globals.css. Storage that throws
 * counts as seen, because the intro could not remember being played and would
 * repeat on every visit.
 */
export const markIntroSeenScript = `try{if(sessionStorage.getItem(${JSON.stringify(INTRO_SEEN_KEY)})==="true")document.documentElement.setAttribute("data-intro-seen","")}catch(e){document.documentElement.setAttribute("data-intro-seen","")}`;

export function hasSeenIntro(): boolean {
    try {
        return sessionStorage.getItem(INTRO_SEEN_KEY) === "true";
    } catch {
        return true;
    }
}

export function rememberIntroSeen(): void {
    try {
        sessionStorage.setItem(INTRO_SEEN_KEY, "true");
    } catch {
        // Nothing to remember it in; hasSeenIntro() already reports true.
    }
}
