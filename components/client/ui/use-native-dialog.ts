import { useEffect, useId, useRef } from "react";

export function useNativeDialog() {
    const ref = useRef<HTMLDialogElement>(null);
    const id = useId();
    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        const opener = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        dialog.showModal();
        return () => {
            if (dialog.open) dialog.close();
            document.body.style.overflow = previousOverflow;
            requestAnimationFrame(() => {
                if (!opener?.isConnected) return;
                if (opener.matches(":disabled")) opener.closest<HTMLElement>("[tabindex='-1']")?.focus();
                else opener.focus();
            });
        };
    }, []);
    return { ref, titleId: `${id}-title`, descriptionId: `${id}-description` };
}
