/*
 * History store: one singleton per browser tab (shared by all widget instances, survives page/layout re-renders).
 * The browser history IS the trail:
 *  - history.pushState (Mendix opens a page in the content area)  -> add a crumb
 *  - popstate (browser back/forward, Mendix "close page")          -> move to that position
 *  - document.title (= Mendix page title)                           -> crumb text (ignored while a popup is open)
 *  - click in the navigation menu                                   -> next page starts a new trail
 * State is kept in sessionStorage so F5 restores the trail.
 */
export interface Crumb {
    index: number; // absolute history position
    title: string;
}

export interface TrailSnapshot {
    current: number;
    crumbs: Crumb[]; // from the current root up to and including the current page
}

const STORE_KEY = "historyBreadcrumbs.v1";
const IDX_KEY = "__hbIdx";
const MENU_SELECTOR = ".mx-navigationtree, .mx-menubar, .mx-navbar, .mx-sidebar, .region-sidebar";
const POPUP_SELECTOR = ".modal-dialog, .mx-window.mx-window-active, .mx-dialog";

interface Affix {
    text: string;
    where: "head" | "tail" | "any";
}

interface TrailState {
    idx: number;
    roots: number[];
    items: string[];
    affix?: Affix | null;
}

type Listener = () => void;

class HistoryStore {
    private trail: TrailState;
    private listeners = new Set<Listener>();
    private resetNext = false;
    private resetTimer: number | undefined;
    private titleTimer: number | undefined;
    /** Increases on every change; lets React (useSyncExternalStore) detect updates cheaply. */
    version = 0;
    resetOnMenuClick = true;
    trimText = "";

    constructor() {
        const saved = this.load();
        const cur = this.idxOf(window.history.state);
        if (saved && cur !== null && saved.items.length > cur) {
            this.trail = { ...saved, idx: cur };
        } else {
            this.trail = { idx: 0, roots: [0], items: [this.cleanTitle(document.title)] };
        }
        this.install();
    }

    subscribe(fn: Listener): () => void {
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
    }

    snapshot(): TrailSnapshot {
        this.detectAffix();
        const root = this.trail.roots[this.trail.roots.length - 1] || 0;
        const crumbs: Crumb[] = [];
        for (let i = root; i <= this.trail.idx; i++) {
            const title = this.display(this.trail.items[i]);
            const prev = crumbs.length ? crumbs[crumbs.length - 1] : undefined;
            // The same page twice in a row (a microflow that closes a page and reopens the task inbox,
            // or a "refresh" that reopens the current page) is one crumb; it points at the latest entry.
            if (prev && title !== "…" && prev.title === title) {
                prev.index = i;
            } else {
                crumbs.push({ index: i, title });
            }
        }
        return { current: this.trail.idx, crumbs };
    }

    // The client writes "<app title> - <page title>" (React) or "<page title> - <app title>" into document.title.
    // The app-title part repeats across different titles: detect it (or use the "Remove from title" property) and strip it.
    private detectAffix(): void {
        if (this.trimText) {
            return;
        }
        const heads: Record<string, Set<string>> = {};
        const tails: Record<string, Set<string>> = {};
        const items = this.trail.items.map(x => this.cleanTitle(x)); // also normalises titles from older versions
        for (const t of items) {
            if (!t || t.indexOf(" - ") < 0) {
                continue;
            }
            const head = t.slice(0, t.indexOf(" - "));
            const tail = t.slice(t.lastIndexOf(" - ") + 3);
            (heads[head] = heads[head] || new Set()).add(t);
            (tails[tail] = tails[tail] || new Set()).add(t);
        }
        // Only a part that repeats in (nearly) every title is the app name; a title that IS that part (e.g. the
        // home page) also proves it. A word shared by a few titles ("Bulkimport - Step 1/2") is not stripped.
        const plain = new Set(items.filter(Boolean));
        const total = plain.size;
        const pick = (map: Record<string, Set<string>>): string | undefined =>
            Object.keys(map)
                .filter(h => plain.has(h) || (map[h].size >= 2 && map[h].size >= 0.8 * total))
                .sort((a, b) => map[b].size - map[a].size)[0];
        const head = pick(heads);
        const tail = pick(tails);
        if (head) {
            this.trail.affix = { text: head, where: "head" };
        } else if (tail) {
            this.trail.affix = { text: tail, where: "tail" };
        }
    }

    private display(raw: string | undefined): string {
        const t = this.cleanTitle(raw || "");
        if (!t) {
            return "…";
        }
        const a: Affix | null | undefined = this.trimText
            ? { text: this.cleanTitle(this.trimText), where: "any" }
            : this.trail.affix;
        if (a && a.text) {
            if ((a.where === "head" || a.where === "any") && t.indexOf(a.text + " - ") === 0) {
                return t.slice(a.text.length + 3) || t;
            }
            const suffix = " - " + a.text;
            if ((a.where === "tail" || a.where === "any") && t.length > suffix.length && t.endsWith(suffix)) {
                return t.slice(0, -suffix.length);
            }
        }
        return t;
    }

    go(index: number): void {
        const delta = index - this.trail.idx;
        if (delta < 0) {
            window.history.go(delta);
        }
    }

    back(): void {
        // Go to the previous crumb, skipping repeated entries of the current page (see snapshot).
        const crumbs = this.snapshot().crumbs;
        if (crumbs.length > 1) {
            this.go(crumbs[crumbs.length - 2].index);
        } else {
            window.history.back();
        }
    }

    // ---------------------------------------------------------------- internals
    private emit(): void {
        this.version++;
        this.listeners.forEach(fn => fn());
    }

    private load(): TrailState | null {
        try {
            const raw = window.sessionStorage.getItem(STORE_KEY);
            return raw ? (JSON.parse(raw) as TrailState) : null;
        } catch {
            return null;
        }
    }

    private save(): void {
        try {
            window.sessionStorage.setItem(STORE_KEY, JSON.stringify(this.trail));
        } catch {
            /* storage blocked: keep in memory */
        }
    }

    // normalise: non-breaking/thin spaces -> space, en/em dash or pipe separators -> " - ", collapse whitespace
    private cleanTitle(t: string): string {
        return (t || "")
            .replace(/[\u00a0\u2007\u202f]/g, " ")
            .replace(/\s+[-–—|]\s+/g, " - ")
            .replace(/\s+/g, " ")
            .replace(/ - Mendix$/i, "")
            .trim();
    }

    private isPlainObject(o: unknown): o is Record<string, unknown> {
        return o !== null && typeof o === "object" && Object.getPrototypeOf(o) === Object.prototype;
    }

    // Only plain-object states are tagged; anything else passes through untouched.
    private tag(s: unknown, idx: number): unknown {
        if (!this.isPlainObject(s)) {
            return s;
        }
        return { ...s, [IDX_KEY]: idx };
    }

    private idxOf(s: unknown): number | null {
        return s && typeof s === "object" && typeof (s as any)[IDX_KEY] === "number" ? (s as any)[IDX_KEY] : null;
    }

    private install(): void {
        const h = window.history;
        const origPush = h.pushState;
        const origReplace = h.replaceState;

        h.pushState = (s: unknown, title: string, url?: string | URL | null): void => {
            const idx = this.trail.idx + 1;
            const res = origPush.call(h, this.tag(s, idx), title, url);
            this.trail.idx = idx;
            this.trail.items.length = idx;
            this.trail.items[idx] = "";
            if (this.resetNext && this.resetOnMenuClick) {
                this.trail.roots.push(idx);
            }
            this.resetNext = false;
            this.save();
            this.scheduleTitle();
            this.emit();
            return res;
        };
        h.replaceState = (s: unknown, title: string, url?: string | URL | null): void => {
            const res = origReplace.call(h, this.tag(s, this.trail.idx), title, url);
            this.scheduleTitle();
            return res;
        };
        window.addEventListener("popstate", e => {
            let idx = this.idxOf(e.state);
            if (idx === null) {
                idx = Math.max(0, this.trail.idx - 1); // untagged state: assume one step back
            }
            this.trail.idx = Math.min(idx, this.trail.items.length - 1);
            while (this.trail.roots.length > 1 && this.trail.roots[this.trail.roots.length - 1] > this.trail.idx) {
                this.trail.roots.pop();
            }
            this.save();
            // The entry we moved to already has its title; capturing now could store the previous page's title
            // (the client updates document.title after popstate). The <title> observer picks up real changes.
            if (!this.trail.items[this.trail.idx]) {
                this.scheduleTitle();
            }
            this.emit();
        });
        try {
            origReplace.call(h, this.tag(h.state, this.trail.idx), document.title);
        } catch {
            /* ignore */
        }
        document.addEventListener(
            "click",
            e => {
                const t = e.target as Element | null;
                if (t && t.closest && t.closest(MENU_SELECTOR)) {
                    this.resetNext = true;
                    window.clearTimeout(this.resetTimer);
                    this.resetTimer = window.setTimeout(() => (this.resetNext = false), 4000);
                }
            },
            true
        );
        const titleEl = document.querySelector("title");
        if (titleEl && "MutationObserver" in window) {
            new MutationObserver(() => this.scheduleTitle()).observe(titleEl, {
                childList: true,
                characterData: true,
                subtree: true
            });
        }
        this.save();
    }

    private scheduleTitle(): void {
        window.clearTimeout(this.titleTimer);
        this.titleTimer = window.setTimeout(() => this.captureTitle(), 150);
    }

    private captureTitle(): void {
        if (document.querySelector(POPUP_SELECTOR)) {
            return; // popup titles never enter the trail
        }
        const t = this.cleanTitle(document.title);
        if (t && this.trail.items[this.trail.idx] !== t) {
            this.trail.items[this.trail.idx] = t;
            this.save();
            this.emit();
        }
    }
}

declare global {
    interface Window {
        __historyBreadcrumbsStore?: HistoryStore;
    }
}

export function getHistoryStore(): HistoryStore {
    if (!window.__historyBreadcrumbsStore) {
        window.__historyBreadcrumbsStore = new HistoryStore();
    }
    return window.__historyBreadcrumbsStore;
}
