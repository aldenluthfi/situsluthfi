import { RowDataPacket } from "mysql2";
import pool from "../db/mysql";
import { WritingContentObject, WritingObject } from "../lib/types";
import { syncWritingContentToDB, syncWritingsToDB, indexWritingContentToESBySlug } from "../db/seed";

export const getPaginatedWritingsFromDB = async (pageSize: number, page: number, before: Date | null) => {
    const offset = (page - 1) * pageSize;
    const where = before ? "WHERE created_at < ?" : "";
    const params = before ? [before] : [];

    const [rows] = await pool.query(
        `SELECT * FROM writings ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
        [...params, pageSize, offset]
    ) as Array<RowDataPacket[]>;

    const [countRows] = await pool.query(
        `SELECT COUNT(*) as total FROM writings ${where}`,
        params
    );
    const total = Array.isArray(countRows) && countRows.length > 0 ? (countRows[0] as RowDataPacket).total : 0;

    return {
        results: rows.map((row) => ({
            id: row.id,
            title: row.title,
            slug: row.slug,
            tags: row.tags,
            lastUpdated: row.last_updated,
            createdAt: row.created_at,
        })),
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize)
    };
};

export const getWritingContentByIdFromDB = async (slug: string, before: Date | null) => {
    const notionWriting = await pool.query(
        `SELECT
        wc.id, content, tags, title, slug, last_updated, created_at
        FROM writing_content wc
        JOIN writings w ON wc.id = w.id
        WHERE w.slug = ?${before ? " AND w.created_at < ?" : ""}`,
        before ? [slug, before] : [slug]
    ) as Array<RowDataPacket[]>;

    const writing = (notionWriting[0][0] as WritingContentObject | WritingObject | undefined);

    if (!writing) {
        return null;
    }

    return {
        id: writing.id,
        title: (writing as WritingObject).title,
        slug: (writing as WritingObject).slug,
        tags: (writing as WritingObject).tags,
        content: (writing as WritingContentObject).content,
        lastUpdated: (writing as WritingObject).last_updated,
        createdAt: (writing as WritingObject).created_at,
    };
};

export const syncWritingByIdFromAPI = async (slug: string) => {
    await syncWritingContentToDB(slug);
    await indexWritingContentToESBySlug(slug);
};

export const syncWritingsFromAPI = async () => {
    await syncWritingsToDB();
};
