#!/bin/sh
# Run from the project folder. Writes a database dump and the uploaded files to ./backups, keeping 14 days.
set -eu
cd "$(dirname "$0")/.."
umask 077
mkdir -p backups
stamp=$(date +%F-%H%M)
dc="docker compose -f docker-compose.prod.yml --env-file .env.production"
$dc exec -T db pg_dump -U wedkhmer -Fc wedkhmer > "backups/db-$stamp.dump"
$dc exec -T backend tar -C /data/media -czf - . > "backups/media-$stamp.tar.gz"
find backups -type f -mtime +14 -delete
echo "Saved backups/db-$stamp.dump and backups/media-$stamp.tar.gz. Copy them to another machine."
