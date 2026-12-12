# Stubady

<p align="center">
  <img src="./.github/assets/feature graphic.png" alt="Stubady feature graphic"/>
</p>

Stubady is an AI study companion that turns your own materials into an interactive learning experience. Upload PDFs, paste notes, or add web links and chat with an assistant that answers only from what you've provided. It is built to make revision faster, more focused, and actually personal to your content.

## Screenshots

<p align="center">
  <img src="./.github/assets/Home.png" width="32.8%" alt="Home Screen" />
  <img src="./.github/assets/source.png" width="32.8%" alt="Add Source Screen" />
  <img src="./.github/assets/study_set.png" width="32.8%" alt="StudySet Screen" />
</p>

## Features

- **Study Sets** — Group sources, chats, and study outputs into one organized workspace per subject or exam.
- **Multi-source Ingestion** — Add PDFs, typed notes, and web pages; content is extracted, chunked, and made searchable automatically.
- **Chat with Your Materials** — Ask questions and get grounded answers with cited sources from your study set, plus streaming replies.
- **Auto Summaries** — Generate clean, readable Markdown summaries of any study set on demand.
- **Smart Flashcards** — Create revision decks from your sources with AI-generated question-and-answer cards.
- **Conversation History** — Keep every chat thread with paginated history and quick access to past sources.

## Interface styles

The Expo app defines its shared theme in [mobile/src/theme.ts](mobile/src/theme.ts). The marketing site keeps its global styles in [web/src/index.css](web/src/index.css).

## Tech Stack

**Server**
- Bun
- Express 5
- Prisma 7
- PostgreSQL + pgvector
- Redis + BullMQ
- Pino
- Better Auth
- LangChain + LangGraph + OpenAI
- Firecrawl
- Cloudflare R2

**Mobile**
- Expo 55
- React Native
- Expo Router
- Better Auth (+ native Google Sign-In)
- TanStack Query
- Zustand
- Zod
- React Hook Form

**Web**
- Vite + React + Tailwind CSS
- React 19
- oxlint

**Tooling**
- TypeScript
- ESLint + Prettier (per package: `server/`, `mobile/`; `web/` uses oxlint, no prettier)
- EAS Build + EAS Update
- Docker Compose


## Architecture

<p align="center">
  <img src="./.github/assets/architecture.png" alt="Stubady architecture"/>
</p>
