import { ReactElement, useCallback, useSyncExternalStore } from "react";
import { HistoryBreadcrumbsContainerProps } from "../typings/HistoryBreadcrumbsProps";
import { getHistoryStore, TrailSnapshot } from "./core/historyStore";
import "./ui/HistoryBreadcrumbs.css";

export function HistoryBreadcrumbs(props: HistoryBreadcrumbsContainerProps): ReactElement | null {
    const store = getHistoryStore();
    store.resetOnMenuClick = props.resetOnMenuClick;
    store.trimText = (props.titleTrim || "").trim();
    const subscribe = useCallback((onChange: () => void) => store.subscribe(onChange), [store]);
    // Re-render whenever the store changes (version), then read the trail.
    useSyncExternalStore(subscribe, () => store.version);
    const snap: TrailSnapshot = store.snapshot();

    if (props.hideSingle && snap.crumbs.length <= 1) {
        return null;
    }
    const max = Math.max(2, props.maxItems || 6);
    // "Show current page" off (default): the page header already shows the title; list only where you came from.
    const list = props.showCurrent ? snap.crumbs : snap.crumbs.slice(0, -1);
    const crumbs = list.length > max ? [list[0], null, ...list.slice(-(max - 1))] : list;
    const backLabel = props.backLabel?.value || "Back";
    const aria = props.ariaLabel?.value || "Breadcrumb";

    return (
        <nav className={"widget-history-breadcrumbs " + (props.class || "")} style={props.style} aria-label={aria}>
            {props.showBackButton && snap.crumbs.length > 1 ? (
                <button
                    type="button"
                    className={
                        "widget-history-breadcrumbs__back" +
                        (props.backIconOnly ? " widget-history-breadcrumbs__back--icon" : "")
                    }
                    title={backLabel}
                    aria-label={backLabel}
                    onClick={() => store.back()}
                >
                    <span aria-hidden="true">&#8592;</span>
                    {props.backIconOnly ? null : " " + backLabel}
                </button>
            ) : null}
            <ol className="widget-history-breadcrumbs__list">
                {crumbs.map((c, n) =>
                    c === null ? (
                        <li key={"gap" + n} className="widget-history-breadcrumbs__item">
                            &#8230;
                        </li>
                    ) : c.index === snap.current ? (
                        <li key={c.index} className="widget-history-breadcrumbs__item">
                            <span aria-current="page" className="widget-history-breadcrumbs__current">
                                {c.title}
                            </span>
                        </li>
                    ) : (
                        <li key={c.index} className="widget-history-breadcrumbs__item">
                            <a
                                href="#"
                                className="widget-history-breadcrumbs__link"
                                onClick={e => {
                                    e.preventDefault();
                                    store.go(c.index);
                                }}
                            >
                                {c.title}
                            </a>
                        </li>
                    )
                )}
            </ol>
        </nav>
    );
}
