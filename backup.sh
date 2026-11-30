#!/bin/bash
TIMESTAMP=$(date +"%Y%m%d-%H%M%S")
BACKUP_DIR="/var/backups/mongodb"

# Create backup directory if it doesn't exist
mkdir -p $BACKUP_DIR

# Load environment variables
source /var/www/rohamaa/.env

# Run mongodump using MongoDB Atlas connection string
docker run --rm -v $BACKUP_DIR:/backup mongo:latest \
  mongodump --uri="$MONGO_URI" --out=/backup/rohamaa-$TIMESTAMP

# Keep only the 5 most recent backups
ls -td $BACKUP_DIR/rohamaa-* | tail -n +6 | xargs rm -rf

echo "Backup completed at $(date): rohamaa-$TIMESTAMP"