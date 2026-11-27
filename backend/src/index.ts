import cors from "cors";
import express from "express";
import { pool } from "./db.js";

const app = express();
app.use(cors());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use(express.json());

app.get("/api/vocabulary", async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, word, translation, created_at FROM vocabulary ORDER BY id DESC",
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Failed to load vocabulary", error);
    res.status(500).json({ error: "Failed to load vocabulary" });
  }
});

app.post("/api/vocabulary", async (req, res) => {
  const { word, translation } = req.body ?? {};
  if (typeof word !== "string" || !word.trim() || typeof translation !== "string" || !translation.trim()) {
    res.status(400).json({ error: "word and translation are required" });
    return;
  }

  try {
    const result = await pool.query(
      "INSERT INTO vocabulary (word, translation) VALUES ($1, $2) RETURNING id, word, translation, created_at",
      [word.trim(), translation.trim()],
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Failed to add vocabulary entry", error);
    res.status(500).json({ error: "Failed to add vocabulary entry" });
  }
});

app.put("/api/vocabulary/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { word, translation } = req.body ?? {};
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "invalid id" });
    return;
  }
  if (typeof word !== "string" || !word.trim() || typeof translation !== "string" || !translation.trim()) {
    res.status(400).json({ error: "word and translation are required" });
    return;
  }

  try {
    const result = await pool.query(
      "UPDATE vocabulary SET word = $1, translation = $2 WHERE id = $3 RETURNING id, word, translation, created_at",
      [word.trim(), translation.trim(), id],
    );
    if (result.rowCount === 0) {
      res.status(404).json({ error: "entry not found" });
      return;
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error("Failed to update vocabulary entry", error);
    res.status(500).json({ error: "Failed to update vocabulary entry" });
  }
});

app.delete("/api/vocabulary/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "invalid id" });
    return;
  }

  try {
    const result = await pool.query("DELETE FROM vocabulary WHERE id = $1", [id]);
    if (result.rowCount === 0) {
      res.status(404).json({ error: "entry not found" });
      return;
    }
    res.status(204).end();
  } catch (error) {
    console.error("Failed to delete vocabulary entry", error);
    res.status(500).json({ error: "Failed to delete vocabulary entry" });
  }
});

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => {
  console.log(`Backend listening on http://localhost:${port}`);
});
