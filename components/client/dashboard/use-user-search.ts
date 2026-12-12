"use client";

import { useCallback, useEffect, useState } from "react";

const normalize = (value: string) => value.trim().toLowerCase();

export function useUserSearch(onResetPage: () => void) {
    const [query, setQuery] = useState("");
    const [search, setSearch] = useState("");
    const normalizedQuery = normalize(query);
    const submit = useCallback((value: string) => {
        const next = normalize(value);
        if (next === search) return;
        setSearch(next);
        onResetPage();
    }, [search, onResetPage]);

    useEffect(() => {
        if (normalizedQuery === search) return;
        // Batch normal typing into one request; Enter and paste bypass the delay.
        const timer = window.setTimeout(() => submit(query), 350);
        return () => window.clearTimeout(timer);
    }, [query, normalizedQuery, search, submit]);

    function changeQuery(value: string) {
        setQuery(value);
        if (!value.trim() || Math.abs(value.length - query.length) > 1) submit(value);
    }

    return { query, search, normalizedQuery, changeQuery, submit: () => submit(query) };
}
