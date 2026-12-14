#!/bin/sh
set -e

# Wait for MySQL to be ready if DB_HOST is set
if [ -n "$DB_HOST" ]; then
    echo "Waiting for database connection at $DB_HOST:${DB_PORT:-3306}..."
    until nc -z -v -w30 "$DB_HOST" "${DB_PORT:-3306}" 2>/dev/null; do
        echo "Waiting for database ($DB_HOST)..."
        sleep 2
    done
    echo "Database is ready!"
fi

# Ensure storage & cache directories exist
mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache

# Discover packages (required for Sanctum because composer ran with --no-scripts)
php artisan package:discover --ansi || true

# Run production optimizations & migrations
php artisan config:cache || true
php artisan route:cache || true
php artisan view:cache || true
php artisan migrate --force || true

# Optional first-time seed when RUN_SEED=true
if [ "$RUN_SEED" = "true" ]; then
    php artisan db:seed --force || true
fi

# Fix permissions AFTER artisan commands so PHP-FPM (www-data) can write logs & cache
chown -R www-data:www-data storage bootstrap/cache
chmod -R 775 storage bootstrap/cache

exec "$@"
