-- Script de inicialização do banco PostgreSQL
-- Este script é executado automaticamente quando o container é criado

-- Criar extensões úteis
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Configurações de performance
ALTER SYSTEM SET shared_preload_libraries = 'pg_stat_statements';
ALTER SYSTEM SET track_activity_query_size = 2048;
ALTER SYSTEM SET log_min_duration_statement = 1000;

-- Configurações de memória (ajuste conforme seu sistema)
ALTER SYSTEM SET shared_buffers = '256MB';
ALTER SYSTEM SET effective_cache_size = '1GB';
ALTER SYSTEM SET work_mem = '64MB';

-- Aplicar configurações
SELECT pg_reload_conf();

-- Criar usuário para leitura (opcional)
-- CREATE USER lucy_readonly WITH PASSWORD 'readonly123';
-- GRANT CONNECT ON DATABASE lucy_bot TO lucy_readonly;
-- GRANT USAGE ON SCHEMA public TO lucy_readonly;
-- GRANT SELECT ON ALL TABLES IN SCHEMA public TO lucy_readonly;
-- ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO lucy_readonly;