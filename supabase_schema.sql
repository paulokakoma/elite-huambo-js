-- ----------------------------------------------------------------
-- ELITE HUAMBO - SCRIPT DE INICIALIZAÇÃO DA BASE DE DADOS
-- ----------------------------------------------------------------
-- Este script cria a estrutura de tabelas, relações e
-- popula com dados de exemplo para o projeto.
-- ----------------------------------------------------------------

-- 1. LIMPEZA (Opcional, cuidado em produção!)
-- Remove as tabelas existentes para uma instalação limpa.
DROP TABLE IF EXISTS property_amenities CASCADE;
DROP TABLE IF EXISTS property_images CASCADE;
DROP TABLE IF EXISTS properties CASCADE;
DROP TABLE IF EXISTS advertisers CASCADE;
DROP TABLE IF EXISTS locations CASCADE;
DROP TABLE IF EXISTS amenities CASCADE;

-- ----------------------------------------------------------------
-- 2. CRIAÇÃO DAS TABELAS
-- ----------------------------------------------------------------

-- Tabela para Anunciantes (Imobiliárias ou Proprietários)
CREATE TABLE public.advertisers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  avatar_url TEXT,
  status TEXT NOT NULL DEFAULT 'ativo', -- 'ativo', 'inativo'
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.advertisers IS 'Armazena informações sobre os anunciantes (agências ou indivíduos).';

-- Tabela para Localizações (Bairros, Cidades)
CREATE TABLE public.locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL, -- Nome do bairro
  city TEXT NOT NULL, -- Nome da cidade
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.locations IS 'Armazena bairros e cidades para organizar os imóveis.';

-- Tabela para Comodidades (Piscina, Garagem, etc.)
CREATE TABLE public.amenities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  icon TEXT, -- Opcional: para ícones (ex: 'fas fa-swimmer')
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.amenities IS 'Lista de comodidades que um imóvel pode ter.';

-- Tabela Principal de Imóveis
CREATE TABLE public.properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  advertiser_id UUID REFERENCES public.advertisers(id) ON DELETE SET NULL,
  location_id UUID REFERENCES public.locations(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL, -- 'Apartamento', 'Vivenda', 'Terreno'
  transaction_type TEXT NOT NULL, -- 'Venda', 'Arrendamento'
  price NUMERIC(15, 2) NOT NULL,
  bedrooms INT DEFAULT 0,
  bathrooms INT DEFAULT 0,
  area INT, -- em m²
  address TEXT,
  status TEXT NOT NULL DEFAULT 'pendente', -- 'pendente', 'ativo', 'vendido', 'rejeitado'
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.properties IS 'Tabela central com todos os imóveis anunciados.';

-- Tabela para Imagens dos Imóveis (Relação 1-para-N)
CREATE TABLE public.property_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  is_primary BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.property_images IS 'Armazena múltiplas imagens para cada imóvel.';

-- Tabela de Junção para Imóveis e Comodidades (Relação N-para-N)
CREATE TABLE public.property_amenities (
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  amenity_id UUID NOT NULL REFERENCES public.amenities(id) ON DELETE CASCADE,
  PRIMARY KEY (property_id, amenity_id)
);
COMMENT ON TABLE public.property_amenities IS 'Conecta imóveis às suas comodidades.';

-- ----------------------------------------------------------------
-- 3. SEGURANÇA (ROW LEVEL SECURITY)
-- ----------------------------------------------------------------

ALTER TABLE public.advertisers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.amenities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_amenities ENABLE ROW LEVEL SECURITY;

-- Políticas de Leitura Pública (qualquer pessoa pode ver)
CREATE POLICY "Public read access for advertisers" ON public.advertisers FOR SELECT USING (true);
CREATE POLICY "Public read access for locations" ON public.locations FOR SELECT USING (true);
CREATE POLICY "Public read access for amenities" ON public.amenities FOR SELECT USING (true);
CREATE POLICY "Public read access for properties" ON public.properties FOR SELECT USING (true);
CREATE POLICY "Public read access for property_images" ON public.property_images FOR SELECT USING (true);
CREATE POLICY "Public read access for property_amenities" ON public.property_amenities FOR SELECT USING (true);

-- Políticas de Escrita (Temporariamente públicas para desenvolvimento)
-- NOTA: Em produção, estas políticas devem ser restritas a utilizadores autenticados (ex: `auth.role() = 'admin'`).
CREATE POLICY "Allow public insert for advertisers" ON public.advertisers FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update for advertisers" ON public.advertisers FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "Allow public delete for advertisers" ON public.advertisers FOR DELETE USING (true);

CREATE POLICY "Allow public update for properties" ON public.properties FOR UPDATE USING (true) WITH CHECK (true);

-- Adicione políticas para outras tabelas conforme necessário
-- CREATE POLICY "Allow public insert for locations" ON public.locations FOR INSERT WITH CHECK (true);
-- CREATE POLICY "Allow public insert for amenities" ON public.amenities FOR INSERT WITH CHECK (true);
-- CREATE POLICY "Allow public insert for properties" ON public.properties FOR INSERT WITH CHECK (true);
-- CREATE POLICY "Allow public delete for properties" ON public.properties FOR DELETE USING (true);

-- ----------------------------------------------------------------
-- 4. POPULAR TABELAS COM DADOS DE EXEMPLO
-- ----------------------------------------------------------------

-- Inserir Localizações
INSERT INTO public.locations (name, city) VALUES
('Cidade Alta', 'Huambo'),
('São João', 'Huambo'),
('Académico', 'Huambo'),
('Benfica', 'Luanda'),
('Talatona', 'Luanda');

-- Inserir Comodidades
INSERT INTO public.amenities (name, icon) VALUES
('Piscina', 'fas fa-swimmer'),
('Garagem', 'fas fa-car'),
('Ar Condicionado', 'fas fa-fan'),
('Jardim', 'fas fa-tree'),
('Segurança 24h', 'fas fa-shield-alt');

-- Inserir Anunciantes
INSERT INTO public.advertisers (name, email, phone, avatar_url) VALUES
('Imobiliária Confiança', 'geral@confianca.co.ao', '923111222', 'https://images.unsplash.com/photo-1583195722455-c1622b48535b?w=100&q=80'),
('Huambo Prime Properties', 'vendas@huamboprime.co.ao', '934555666', 'https://images.unsplash.com/photo-1592595896551-12b371d546d5?w=100&q=80'),
('Ana Costa (Proprietária)', 'ana.costa@email.com', '912777888', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80');

-- Inserir Imóveis e suas imagens
DO $$
DECLARE
    -- IDs para facilitar as relações
    adv_confianca_id UUID;
    adv_prime_id UUID;
    adv_ana_id UUID;
    loc_cidade_alta_id UUID;
    loc_benfica_id UUID;

    -- IDs dos imóveis a serem criados
    prop1_id UUID;
    prop2_id UUID;
    prop3_id UUID;
BEGIN
    -- Obter IDs dos registos que acabamos de criar
    SELECT id INTO adv_confianca_id FROM public.advertisers WHERE email = 'geral@confianca.co.ao';
    SELECT id INTO adv_prime_id FROM public.advertisers WHERE email = 'vendas@huamboprime.co.ao';
    SELECT id INTO adv_ana_id FROM public.advertisers WHERE email = 'ana.costa@email.com';
    SELECT id INTO loc_cidade_alta_id FROM public.locations WHERE name = 'Cidade Alta';
    SELECT id INTO loc_benfica_id FROM public.locations WHERE name = 'Benfica';

    -- Imóvel 1: Vivenda T4 no Huambo (Pendente)
    INSERT INTO public.properties (advertiser_id, location_id, title, description, type, transaction_type, price, bedrooms, bathrooms, area, status)
    VALUES (adv_prime_id, loc_cidade_alta_id, 'Vivenda T4 de Luxo na Cidade Alta', 'Uma vivenda espaçosa com acabamentos de luxo, ideal para famílias.', 'Vivenda', 'Venda', 85000000, 4, 5, 450, 'pendente')
    RETURNING id INTO prop1_id;

    INSERT INTO public.property_images (property_id, image_url, is_primary) VALUES
    (prop1_id, 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&q=80', true),
    (prop1_id, 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=600&q=80', false),
    (prop1_id, 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=600&q=80', false);

    -- Imóvel 2: Apartamento T2 em Luanda (Ativo)
    INSERT INTO public.properties (advertiser_id, location_id, title, description, type, transaction_type, price, bedrooms, bathrooms, area, status)
    VALUES (adv_confianca_id, loc_benfica_id, 'Apartamento T2 Moderno em Benfica', 'Apartamento novo, pronto a habitar, com excelente localização e vista mar.', 'Apartamento', 'Arrendamento', 450000, 2, 2, 120, 'ativo')
    RETURNING id INTO prop2_id;

    INSERT INTO public.property_images (property_id, image_url, is_primary) VALUES
    (prop2_id, 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=600&q=80', true),
    (prop2_id, 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=600&q=80', false);

    -- Imóvel 3: Terreno no Huambo (Ativo)
    INSERT INTO public.properties (advertiser_id, location_id, title, description, type, transaction_type, price, area, status)
    VALUES (adv_ana_id, loc_cidade_alta_id, 'Terreno para Construção no Bairro Académico', 'Excelente terreno plano com 1000m², ideal para construção de moradia.', 'Terreno', 'Venda', 15000000, 1000, 'ativo')
    RETURNING id INTO prop3_id;

    INSERT INTO public.property_images (property_id, image_url, is_primary) VALUES
    (prop3_id, 'https://images.unsplash.com/photo-1560253836-322a1b593401?w=600&q=80', true);

END $$;

-- Associar Comodidades aos Imóveis
DO $$
DECLARE
    prop1_id UUID;
    prop2_id UUID;
    piscina_id UUID;
    garagem_id UUID;
    seguranca_id UUID;
BEGIN
    -- Obter IDs
    SELECT id INTO prop1_id FROM public.properties WHERE title LIKE 'Vivenda T4 de Luxo%';
    SELECT id INTO prop2_id FROM public.properties WHERE title LIKE 'Apartamento T2 Moderno%';
    SELECT id INTO piscina_id FROM public.amenities WHERE name = 'Piscina';
    SELECT id INTO garagem_id FROM public.amenities WHERE name = 'Garagem';
    SELECT id INTO seguranca_id FROM public.amenities WHERE name = 'Segurança 24h';

    -- Associar comodidades à Vivenda
    INSERT INTO public.property_amenities (property_id, amenity_id) VALUES
    (prop1_id, piscina_id),
    (prop1_id, garagem_id),
    (prop1_id, seguranca_id);

    -- Associar comodidades ao Apartamento
    INSERT INTO public.property_amenities (property_id, amenity_id) VALUES
    (prop2_id, garagem_id),
    (prop2_id, seguranca_id);

END $$;


-- Fim do Script



























































































































































































































































































































-