import type { SyntheticEvent } from "react";
import { initials } from "@/lib/format";

export function UserAvatar({ name, photoURL, className = "", onPhotoError }: {
    name: string; photoURL?: string | null; className?: string;
    onPhotoError?: (event: SyntheticEvent<HTMLImageElement>) => void;
}) {
    return <span className={`avatar ${className}`} aria-hidden="true">
        {initials(name)}
        {photoURL && <img key={photoURL} src={photoURL} alt="" className="avatar-photo"
            width={72} height={72} decoding="async" referrerPolicy="no-referrer" onError={onPhotoError} />}
    </span>;
}
