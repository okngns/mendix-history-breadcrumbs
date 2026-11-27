/**
 * This file was generated from HistoryBreadcrumbs.xml
 * WARNING: All changes made to this file will be overwritten
 * @author Mendix Widgets Framework Team
 */
import { DynamicValue } from "mendix";
import { CSSProperties } from "react";

export interface HistoryBreadcrumbsContainerProps {
    name: string;
    class: string;
    style?: CSSProperties;
    tabIndex?: number;
    showBackButton: boolean;
    backIconOnly: boolean;
    backLabel?: DynamicValue<string>;
    resetOnMenuClick: boolean;
    showCurrent: boolean;
    hideSingle: boolean;
    titleTrim: string;
    maxItems: number;
    ariaLabel?: DynamicValue<string>;
}

export interface HistoryBreadcrumbsPreviewProps {
    /**
     * @deprecated Deprecated since version 9.18.0. Please use class property instead.
     */
    className: string;
    class: string;
    style: string;
    styleObject?: CSSProperties;
    readOnly: boolean;
    renderMode: "design" | "xray" | "structure";
    translate: (text: string) => string;
    showBackButton: boolean;
    backIconOnly: boolean;
    backLabel: string;
    resetOnMenuClick: boolean;
    showCurrent: boolean;
    hideSingle: boolean;
    titleTrim: string;
    maxItems: number | null;
    ariaLabel: string;
}
