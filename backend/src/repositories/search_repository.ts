import { RowDataPacket } from "mysql2";
import pool from "../db/mysql";

/** Search documents carry no date, so a cutoff is applied by their IDs. */
export const fetchIdsCreatedBefore = async (before: Date): Promise<string[]> => {
    const [rows] = await pool.query(
        `SELECT id FROM writings WHERE created_at < ?
        UNION ALL
        SELECT CAST(id AS CHAR) FROM repositories WHERE created_at < ?`,
        [before, before]
    ) as Array<RowDataPacket[]>;

    return rows.map((row) => String(row.id));
};
