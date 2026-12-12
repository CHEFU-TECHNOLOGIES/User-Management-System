import { ShieldCheck, ShieldAlert } from "lucide-react";
import type { RefObject } from "react";
import { ActionLoadingSkeleton } from "./action-loading-skeleton";

export type ConfirmationDialogProps = {
    title: string; description: string; busy: boolean; danger?: boolean; note?: string;
    onConfirm: () => void | Promise<void>; onCancel: () => void;
};

export function ConfirmationDialogView({ title, description, busy, danger, note = "This action is recorded in management history.", onConfirm, onCancel,
    dialogRef, titleId, descriptionId }: ConfirmationDialogProps & {
        dialogRef: RefObject<HTMLDialogElement | null>; titleId: string; descriptionId: string;
    }) {
    const Icon = danger ? ShieldAlert : ShieldCheck;
    return <dialog ref={dialogRef} className="confirmation-dialog" aria-labelledby={titleId}
        aria-describedby={descriptionId} aria-busy={busy}
        onCancel={(event) => { event.preventDefault(); if (!busy) onCancel(); }}>
        <span className={`dialog-icon ${danger ? "dialog-icon-danger" : ""}`}><Icon size={22} aria-hidden="true" /></span>
        <h2 id={titleId}>{title}</h2>
        <p id={descriptionId}>{description}</p>
        {note && <p>{note}</p>}
        <div className="dialog-actions">
            <button autoFocus className="button button-secondary" disabled={busy} onClick={onCancel}>Cancel</button>
            <button className={`button ${danger ? "button-danger" : "button-primary"}`} disabled={busy} onClick={() => void onConfirm()}>
                {busy ? <ActionLoadingSkeleton label="Applying account change" /> : "Confirm change"}
            </button>
        </div>
    </dialog>;
}
