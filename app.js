function mostrarMensagem(elemento, texto, erro = false) {
    elemento.textContent = texto;
    elemento.classList.toggle('erro', erro);
}

function itemVazio(texto) {
    const item = document.createElement('li');
    item.className = 'vazio';
    item.textContent = texto;
    return item;
}

function botaoAcao(texto, classe, aoClicar) {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = `pequeno ${classe}`.trim();
    botao.textContent = texto;
    botao.addEventListener('click', aoClicar);
    return botao;
}

// Linha de lista padrão (igual nas duas páginas): título, detalhe e botões Editar/Excluir.
function criarItem(titulo, detalhe, botoes) {
    const item = document.createElement('li');
    const texto = document.createElement('span');
    const forte = document.createElement('strong');
    forte.textContent = titulo;
    texto.append(forte);
    if (detalhe) {
        const pequeno = document.createElement('small');
        texto.append(document.createElement('br'), pequeno);
        pequeno.textContent = detalhe;
    }
    const acoes = document.createElement('div');
    acoes.className = 'acoes-registro';
    acoes.append(...botoes);
    item.append(texto, acoes);
    return item;
}

// CATEGORIAS: executa somente na página que contém o formulário de categorias.
const listaCategorias = document.getElementById('lista-categorias');
if (listaCategorias) {
    const formulario = document.getElementById('form-categoria');
    const campoDescricao = document.getElementById('descricao');
    const mensagem = document.getElementById('mensagem');
    const categoriaId = document.getElementById('categoria-id');
    const titulo = document.getElementById('titulo-categoria');
    const botaoSalvar = document.getElementById('btn-categoria');
    const botaoCancelar = document.getElementById('btn-cancelar-categoria');

    async function carregarCategorias() {
        listaCategorias.replaceChildren(itemVazio('Carregando...'));
        try {
            const resposta = await fetch('/api/categorias');
            const dados = await resposta.json();
            if (!resposta.ok) throw new Error(dados.erro || 'Falha ao carregar categorias.');
            listaCategorias.replaceChildren();
            dados.forEach(categoria => {
                const editar = botaoAcao('Editar', 'secundario', () => {
                    categoriaId.value = categoria.id_categoria;
                    campoDescricao.value = categoria.descricao;
                    titulo.textContent = `Editar categoria #${categoria.id_categoria}`;
                    botaoSalvar.textContent = 'Salvar';
                    botaoCancelar.hidden = false;
                    campoDescricao.focus();
                });
                const excluir = botaoAcao('Excluir', 'perigo', async () => {
                    if (!confirm(`Excluir a categoria "${categoria.descricao}"?`)) return;
                    try {
                        const r = await fetch(`/api/categorias/${categoria.id_categoria}`, { method: 'DELETE' });
                        const d = await r.json();
                        if (!r.ok) throw new Error(d.erro || 'Falha ao excluir categoria.');
                        mostrarMensagem(mensagem, 'Categoria excluída.');
                        await carregarCategorias();
                    } catch (e) { mostrarMensagem(mensagem, e.message, true); }
                });
                listaCategorias.appendChild(
                    criarItem(categoria.descricao, `ID: ${categoria.id_categoria}`, [editar, excluir])
                );
            });
            if (!dados.length) listaCategorias.appendChild(itemVazio('Nenhuma categoria cadastrada.'));
        } catch (erro) {
            listaCategorias.replaceChildren(itemVazio(`Erro: ${erro.message}`));
        }
    }

    function cancelarEdicao() {
        formulario.reset();
        categoriaId.value = '';
        titulo.textContent = 'Nova categoria';
        botaoSalvar.textContent = 'Cadastrar';
        botaoCancelar.hidden = true;
    }

    botaoCancelar.addEventListener('click', cancelarEdicao);
    formulario.addEventListener('submit', async evento => {
        evento.preventDefault();
        const id = categoriaId.value;
        try {
            const resposta = await fetch(id ? `/api/categorias/${id}` : '/api/categorias', {
                method: id ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ descricao: campoDescricao.value.trim() })
            });
            const dados = await resposta.json();
            if (!resposta.ok) throw new Error(dados.erro || 'Falha ao salvar categoria.');
            cancelarEdicao();
            mostrarMensagem(mensagem, id ? 'Categoria atualizada.' : 'Categoria cadastrada.');
            await carregarCategorias();
        } catch (erro) { mostrarMensagem(mensagem, erro.message, true); }
    });

    carregarCategorias();
}
