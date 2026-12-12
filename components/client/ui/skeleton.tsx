"use client";

import "./skeleton.css";

export function Skeleton({ className = "" }: { className?: string }) {
    return <span className={`skeleton ${className}`} aria-hidden="true" />;
}
