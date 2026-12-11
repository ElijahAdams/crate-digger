# Crate Digger

> **Work in progress.**

A macOS desktop assistant for DJs. Crate Digger analyzes your local music library and, while you play, suggests the next tracks that mix well with what's on now, each with a short reason. You can steer it in plain language ("keep building, but go darker"). You always choose what plays; the app never touches your decks.

## Running it

Requirements: macOS, Node, Yarn, and ffmpeg (`brew install ffmpeg`).

```bash
yarn install
yarn dev
```

## Working with the database

Tracks are stored in SQLite using Node's built-in `node:sqlite` (no native module to install). In development the file is `./crate.db`; delete it to start fresh, it gets recreated on the next run.

To browse it, use the **SQLite Viewer** VS Code extension (read only) or **DB Browser for SQLite** (`brew install --cask db-browser-for-sqlite`) to edit rows and run SQL. In DB Browser, click **Write Changes** to save edits.

Sample queries:

```sql
SELECT * FROM tracks;
SELECT * FROM tracks WHERE id = 'test-1';
SELECT title, bpm, camelot_key FROM tracks WHERE camelot_key = '8A';
SELECT COUNT(*) FROM tracks;
UPDATE tracks SET bpm = 126, source = 'user' WHERE id = 'test-1';
DELETE FROM tracks WHERE id = 'test-1';
DELETE FROM tracks;
```
