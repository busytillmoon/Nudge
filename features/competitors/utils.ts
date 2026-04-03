import { formatCompactNumber as util_formatCompactNumber } from "@/lib/utils";
import { normalizeXHandle } from "@/lib/x-handle";

export function formatCompactNumber(num: number) {
    if (num < 999) return String(num);
    return util_formatCompactNumber(num, 1);
}

export function normalizeHandle(value?: string | null): string {
    return normalizeXHandle(value).toLowerCase();
}

export function getNonSelfHandles(handles: string[], userHandle?: string | null): string[] {
    const normalizedUser = normalizeHandle(userHandle);
    if (!normalizedUser) {
        return handles;
    }

    return handles.filter((handle) => normalizeHandle(handle) !== normalizedUser);
}
