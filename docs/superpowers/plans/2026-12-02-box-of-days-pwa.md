# 一盒日子 PWA Implementation Plan

> **For agentic workers:** Use executing-plans to implement task by task.

**Goal:** Convert V5 into an installable app with isolated accounts and persistent, synchronizable data.

**Architecture:** A Node HTTP server owns sessions and a versioned SQLite snapshot per account. The PWA maintains per-account local snapshots, synchronizes via compare-and-swap and merges independent changes while surfacing conflicts.

**Tech Stack:** Node 24, SQLite, vanilla JavaScript, HTML/CSS, service worker and web manifest.

**Spec:** `docs/superpowers/specs/2026-12-02-box-of-days-pwa-design.md`

## Global Constraints

Preserve V5 artwork and interactions; never cache authenticated API responses; preserve unsynchronized data; keep credentials and database out of Git; production requires HTTPS and mail configuration.

## Review Focus

- Two accounts cannot read or overwrite one another.
- A stale device cannot silently replace a newer server revision.
- A network failure or expired session retains unsynchronized edits.
- Calendar behavior follows the local date, including year boundaries.
- An installed app can load its shell offline without caching private API data.

### Task 1: Backend and accounts

**Files:** `prototype/box-of-days-pwa/server/`, `package.json`, `.gitignore`, `tests/`.

- [x] Implement schema, password/session handling, request limits, account isolation, validated snapshots, and conflict responses.
- [x] Implement email verification and recovery when production mail configuration is supplied; local development can create an account without external mail.
- [x] Run backend integration checks for authentication, isolation, stale revisions, and persistence across restart.

### Task 2: App data and calendar

**Files:** `public/app.js`, `public/data.js`, `public/index.html`, `public/styles.css`.

- [x] Replace demo date and fake state with real dates and authenticated per-account data.
- [x] Support multiple expectations, account controls, offline drafts and revision-aware synchronization.
- [x] Check conflict, offline and account-switch handling, without overwriting local drafts.

### Task 3: PWA and delivery

**Files:** `public/manifest.webmanifest`, `public/sw.js`, `public/icons/`, `README.md`.

- [x] Add install metadata and offline shell with a cache that excludes API requests.
- [x] Verify local startup, browser install prerequisites and deployment requirements; prepare the PWA source for the existing GitHub repository.
