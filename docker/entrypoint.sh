#!/bin/sh
set -eu

echo "Generating Prisma client..."
npx prisma generate

echo "Running Prisma migrations..."
npx prisma migrate deploy

echo "Starting application..."
exec node server.js
