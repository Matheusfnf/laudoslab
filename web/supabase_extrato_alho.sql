-- Migração: classe "Extrato de Alho" e produtos de lote fixo
-- Autorizado por Matheus em 2026-12-08.
--
-- ADITIVA: nenhum DROP de tabela, DELETE ou TRUNCATE.
-- O único DROP é o da CHECK constraint de classe, recriada logo em seguida
-- com o valor novo incluído — é a forma de ampliar um CHECK no Postgres.
--
-- CONTEXTO
-- A Alicinia é um produto importado: o rótulo já vem impresso da gráfica com
-- lote, fabricação e validade padronizados. Então ela não entra na numeração
-- automática de lote (sigla + sequencial + mês/ano) nem na validade calculada
-- pelos meses de prateleira. Todo dia sai uma produção, sempre no mesmo lote;
-- o que importa é a quantidade acumulada, não um lote novo por produção.

-- ==========================================================
-- 1. Libera a nova classe na constraint
-- ==========================================================
ALTER TABLE public.catalog_products
DROP CONSTRAINT IF EXISTS catalog_products_category_check;

ALTER TABLE public.catalog_products
ADD CONSTRAINT catalog_products_category_check
CHECK (category IN ('cepa', 'metabolito', 'meio_cultura', 'extrato_alho'));

-- ==========================================================
-- 2. Dados fixos de rótulo, por produto
-- ==========================================================
-- Ficam no catálogo (e não fixos no código) para que, quando a gráfica mudar
-- o lote ou as datas, baste editar o produto na tela do Catálogo.
-- Produto sem esses campos preenchidos continua gerando lote automático,
-- exatamente como hoje.
ALTER TABLE public.catalog_products
ADD COLUMN IF NOT EXISTS fixed_batch_number TEXT,
ADD COLUMN IF NOT EXISTS fixed_manufacture_date DATE,
ADD COLUMN IF NOT EXISTS fixed_expiration_date DATE;

-- ==========================================================
-- 3. Cadastra a Alicinia
-- ==========================================================
-- Guardamos o lote como '002' (sem a palavra "Lote"), porque a etiqueta já
-- imprime o prefixo: ela monta "Lote: {valor}".
-- Validade de 24 meses = 27/11/2026 -> 27/11/2028, coerente com as datas fixas.
-- INSERT idempotente: rodar de novo não duplica.
INSERT INTO public.catalog_products (
    name, acronym, type, category, shelf_life_months,
    fixed_batch_number, fixed_manufacture_date, fixed_expiration_date
)
SELECT 'Alicinia', 'ALC', 'other', 'extrato_alho', 24,
       '002', DATE '2026-11-27', DATE '2028-11-27'
WHERE NOT EXISTS (
    SELECT 1 FROM public.catalog_products WHERE name = 'Alicinia' OR acronym = 'ALC'
);
