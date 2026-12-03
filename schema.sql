-- BANCO DE DADOS: CATEGORIAS
-- Execute este arquivo no SQL Editor do Neon.

CREATE TABLE IF NOT EXISTS categoria (
    id_categoria SERIAL PRIMARY KEY,
    descricao TEXT NOT NULL
);
