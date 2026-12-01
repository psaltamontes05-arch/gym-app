-- Ejecuta esto en Supabase SQL Editor (ya tienes las tablas creadas, esto solo añade una columna)
alter table workout_sets add column if not exists completed boolean not null default false;
