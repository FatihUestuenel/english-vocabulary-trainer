import { Pool } from "pg";

export const pool = new Pool({
  host: process.env.DB_HOST ?? "localhost",
  port: Number(process.env.DB_PORT ?? 5432),
  database: process.env.DB_NAME ?? "okr_app",
  user: process.env.DB_USER ?? "okr_app",
  password: process.env.DB_PASSWORD ?? "okr_app",
});
