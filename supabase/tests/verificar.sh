#!/usr/bin/env bash
# Aplica el esquema completo sobre una base limpia y corre las pruebas.
# No necesita Supabase local: `_entorno_supabase.sql` replica lo imprescindible.
#
#   ./verificar.sh "postgresql://postgres@localhost:5432"
set -euo pipefail
BASE="${1:?Falta la URL de conexión}"
AQUI="$(cd "$(dirname "$0")" && pwd)"

psql "$BASE/postgres" -q -v ON_ERROR_STOP=1 \
  -c 'drop database if exists odyssai_test;' -c 'create database odyssai_test;'
DB="$BASE/odyssai_test"

psql "$DB" -q -v ON_ERROR_STOP=1 -c 'create extension if not exists pgcrypto with schema extensions;'
psql "$DB" -q -v ON_ERROR_STOP=1 -f "$AQUI/_entorno_supabase.sql"

for f in "$AQUI"/../migrations/*.sql; do
  printf '  %-45s' "$(basename "$f")"
  psql "$DB" -q -v ON_ERROR_STOP=1 -f "$f" && echo "ok"
done

echo
psql "$DB" -f "$AQUI/esquema.test.sql" > /tmp/odyssai_pruebas.txt 2>&1
PASA=$(grep -c ' PASA' /tmp/odyssai_pruebas.txt || true)
FALLA=$(grep -c 'FALLA' /tmp/odyssai_pruebas.txt || true)
echo "Aserciones correctas: $PASA   ·   fallidas: $FALLA"
if [ "$FALLA" -ne 0 ]; then
  echo; grep -B6 'FALLA' /tmp/odyssai_pruebas.txt; exit 1
fi
echo "Todo en verde. Detalle completo en /tmp/odyssai_pruebas.txt"
