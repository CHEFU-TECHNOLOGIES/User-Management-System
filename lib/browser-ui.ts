import type { SyntheticEvent } from "react";

export function hideFailedImage(event: SyntheticEvent<HTMLImageElement>) {
    event.currentTarget.hidden = true;
}
