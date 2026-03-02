#!/usr/bin/env bash
set -euo pipefail

echo "Installing MemoCulture dependencies..."
npm install

echo "Generating Prisma client..."
npm run prisma:generate

echo "Pushing PostgreSQL schema..."
npm run db:push

echo "Seeding categories and badges..."
npm run db:seed

echo "Done. Start development server with: npm run dev"
