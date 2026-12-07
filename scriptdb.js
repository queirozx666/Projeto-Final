function obterDatabaseUrl() {
    return process.env.DATABASE_URL;
}

let ultimoErro = null;
function obterUltimoErro() {
    return ultimoErro;
}

async function executarQueryNeon(querySQL, parametros = []) {
    ultimoErro = null;
    const databaseUrl = (obterDatabaseUrl() || '').trim();
    if (!databaseUrl) {
        ultimoErro = 'Variável DATABASE_URL não definida no servidor.';
        console.error(ultimoErro);
        return null;
    }

    let endpoint;
    try {
        const host = new URL(databaseUrl).host;
        endpoint = `https://${host}/sql`;
    } catch (erro) {
        ultimoErro = 'DATABASE_URL inválida (confira se é só a URL postgresql://..., sem aspas nem "DATABASE_URL=").';
        console.error(ultimoErro, erro.message);
        return null;
    }

    try {
        const resposta = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Neon-Connection-String': databaseUrl,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ query: querySQL, params: parametros })
        });

        if (!resposta.ok) {
            const detalhe = await resposta.text();
            ultimoErro = `Neon HTTP ${resposta.status}: ${detalhe}`.slice(0, 300).replaceAll(databaseUrl, '[URL]');
            console.error(ultimoErro);
            return null;
        }

        const dados = await resposta.json();
        return dados.rows ?? [];
    } catch (erro) {
        ultimoErro = `Erro de conexão com o Neon: ${erro.cause?.message || erro.message}`;
        console.error(ultimoErro);
        return null;
    }
}

async function atualizarCategoria(id, descricao) {
    return executarQueryNeon(
        'UPDATE categoria SET descricao = $1 WHERE id_categoria = $2 RETURNING *',
        [descricao, id]
    );
}

async function excluirCategoriaBanco(id) {
    const linhas = await executarQueryNeon(
        'DELETE FROM categoria WHERE id_categoria = $1 RETURNING id_categoria', [id]
    );
    if (linhas === null) return { erro: 'Não foi possível excluir a categoria no banco de dados.' };
    return { excluido: linhas.length > 0 };
}

async function listarProdutos() {
    return executarQueryNeon('SELECT id_produto, titulo, preco, estoque FROM produtos ORDER BY id_produto');
}

async function criarProduto(titulo, preco, estoque) {
    return executarQueryNeon(
        'INSERT INTO produtos (titulo, preco, estoque) VALUES ($1, $2, $3) RETURNING id_produto, titulo, preco, estoque',
        [titulo, preco, estoque]
    );
}

async function atualizarProduto(id, titulo, preco, estoque) {
    return executarQueryNeon(
        'UPDATE produtos SET titulo = $1, preco = $2, estoque = $3 WHERE id_produto = $4 RETURNING id_produto, titulo, preco, estoque',
        [titulo, preco, estoque, id]
    );
}

async function excluirProdutoBanco(id) {
    const linhas = await executarQueryNeon(
        'DELETE FROM produtos WHERE id_produto = $1 RETURNING id_produto', [id]
    );
    if (linhas === null) return { erro: 'Não foi possível excluir o produto no banco de dados.' };
    return { excluido: linhas.length > 0 };
}

module.exports = {
    executarQueryNeon,
    obterUltimoErro,
    atualizarCategoria,
    excluirCategoriaBanco,
    listarProdutos,
    criarProduto,
    atualizarProduto,
    excluirProdutoBanco
};
