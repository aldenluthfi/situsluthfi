/**
 * `?until=2025` asks for the site as it stood at the end of that year (WIB).
 * Returns the first instant after it, or null when there is no cutoff.
 */
export const parseUntil = (raw: unknown): Date | null =>
    typeof raw === "string" && /^\d{4}$/.test(raw)
        ? new Date(`${Number(raw) + 1}-01-01T00:00:00+07:00`)
        : null;
