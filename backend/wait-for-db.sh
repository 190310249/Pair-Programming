#!/bin/sh
set -e
host="db"
port=5432
max_retries=60
retry=0
until nc -z "$host" "$port"; do
  retry=$((retry+1))
  if [ "$retry" -ge "$max_retries" ]; then
    echo "Timed out waiting for $host:$port"
    exit 1
  fi
  echo "Waiting for $host:$port... ($retry/$max_retries)"
  sleep 1
done
echo "$host:$port is available — starting command"
exec "$@"
