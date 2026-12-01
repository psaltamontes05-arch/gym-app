-- Ejecuta esto en Supabase SQL Editor
alter table workout_logs add column if not exists duration_seconds integer;
