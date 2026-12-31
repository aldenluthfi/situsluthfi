// cv.md holds every entry ever; each site version shows it as it stood at the
// end of its year. The year on an entry's own date line is what marks it.

/** The year the current site covers: nothing from later reaches it. */
export const EDITION = 2026

/**
 * Drops entries that start after `year`, and reads an end date past `year` as
 * "Current". An organisation left with no roles goes too.
 */
export function cvAsOf(source: string, year: number) {
  const out: string[] = []
  let org: { at: number; roles: number; dropped: number } | null = null
  let skip = 0 // heading level of the entry being dropped

  const closeOrg = () => {
    if (org && org.roles === 0 && org.dropped > 0) out.splice(org.at)
    org = null
  }

  for (const line of source.split(/\r?\n/)) {
    const level = /^(#+) /.exec(line)?.[1].length ?? 0
    if (skip && (!level || level > skip)) continue
    skip = 0
    if (level && level <= 4) closeOrg()
    if (level === 4) org = { at: out.length, roles: 0, dropped: 0 }

    // Only headings carry dates: `**Title** Jan 2025 - Jan 2026 [tags]`.
    const date = level >= 4 ? /^(.*\*\*\s+)([^[_]*?\d{4}[^[_]*?|[^[_]*?Current)(\s*\[.*)?$/.exec(line) : null
    const years = date?.[2].match(/\d{4}/g)?.map(Number) ?? []

    if (years.length > 0 && years[0] > year) {
      skip = level
      if (level === 5 && org) org.dropped++
      else org = null
      continue
    }

    if (level === 5 && org) org.roles++
    const [start, end] = date?.[2].split(" - ") ?? []
    out.push(date && end && years.at(-1)! > year ? `${date[1]}${start} - Current${date[3] ?? ""}` : line)
  }

  closeOrg()
  return out.join("\n")
}
