import { getPaginatedWritingsFromDB, getWritingContentByIdFromDB, syncWritingByIdFromAPI, syncWritingsFromAPI } from "../repositories/writings_repository";

export const getPaginatedWritingsService = async (pageSize: number, page: number, before: Date | null) => {
    return getPaginatedWritingsFromDB(pageSize, page, before);
};

export const getWritingByIdService = async (slug: string, before: Date | null) => {
    return getWritingContentByIdFromDB(slug, before);
};

export const syncWritingByIdService = async (slug: string) => {
    await syncWritingByIdFromAPI(slug);
};

export const syncWritingsService = async () => {
    await syncWritingsFromAPI();
};
