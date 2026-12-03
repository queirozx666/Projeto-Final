function obterDatabaseUrl() {
    return process.env.DATABASE_URL;
}

// Guarda o motivo da última falha para facilitar o diagnóstico (nunca inclui a senha).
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

// CATEGORIAS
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

module.exports = {
    executarQueryNeon,
    obterUltimoErro,
    atualizarCategoria,
    excluirCategoriaBanco
};
