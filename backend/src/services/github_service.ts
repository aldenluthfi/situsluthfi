import { fetchUserRepositories, fetchRepositoryByName } from "../repositories/github_repository";
import { syncRepositoriesToDB, indexAllRepositoriesToES } from "../db/seed";
import { fetchContributionCalendar, ContributionCalendar } from "../external/github";

const CONTRIBUTIONS_TTL_MS = 60 * 60 * 1000;
const contributionsCache = new Map<number | null, { data: ContributionCalendar; fetchedAt: number }>();

export const fetchUserRepositoriesService = async (before: Date | null) => {
    return fetchUserRepositories(before);
};

export const fetchRepositoryByNameService = async (name: string) => {
    return fetchRepositoryByName(name);
};

export const syncRepositoriesService = async () => {
    await syncRepositoriesToDB();
    await indexAllRepositoriesToES();
};

export const fetchContributionsService = async (before: Date | null) => {
    // A cutoff still ahead of us changes nothing: GitHub's last year is already inside it.
    const past = before && before.getTime() <= Date.now() ? before : null;
    const key = past?.getTime() ?? null;
    const cached = contributionsCache.get(key);
    if (cached && Date.now() - cached.fetchedAt < CONTRIBUTIONS_TTL_MS) {
        return cached.data;
    }

    const data = await fetchContributionCalendar(past);
    contributionsCache.set(key, { data, fetchedAt: Date.now() });
    return data;
};
