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

function formatarPreco(valor) {
    const numero = Number(valor);
    if (Number.isNaN(numero)) return 'R$ 0,00';
    return numero.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

const listaProdutos = document.getElementById('lista-produtos');
if (listaProdutos) {
    const formulario = document.getElementById('form-produto');
    const campoTitulo = document.getElementById('titulo');
    const campoPreco = document.getElementById('preco');
    const campoEstoque = document.getElementById('estoque');
    const mensagem = document.getElementById('mensagem');
    const produtoId = document.getElementById('produto-id');
    const tituloSecao = document.getElementById('titulo-produto');
    const botaoSalvar = document.getElementById('btn-produto');
    const botaoCancelar = document.getElementById('btn-cancelar-produto');

    async function carregarProdutos() {
        listaProdutos.replaceChildren(itemVazio('Carregando...'));
        try {
            const resposta = await fetch('/api/produtos');
            const dados = await resposta.json();
            if (!resposta.ok) throw new Error(dados.erro || 'Falha ao carregar produtos.');
            listaProdutos.replaceChildren();
            dados.forEach(produto => {
                const editar = botaoAcao('Editar', 'secundario', () => {
                    produtoId.value = produto.id_produto;
                    campoTitulo.value = produto.titulo;
                    campoPreco.value = produto.preco;
                    campoEstoque.value = produto.estoque ?? 0;
                    tituloSecao.textContent = `Editar produto #${produto.id_produto}`;
                    botaoSalvar.textContent = 'Salvar';
                    botaoCancelar.hidden = false;
                    campoTitulo.focus();
                });
                const excluir = botaoAcao('Excluir', 'perigo', async () => {
                    if (!confirm(`Excluir o produto "${produto.titulo}"?`)) return;
                    try {
                        const r = await fetch(`/api/produtos/${produto.id_produto}`, { method: 'DELETE' });
                        const d = await r.json();
                        if (!r.ok) throw new Error(d.erro || 'Falha ao excluir produto.');
                        mostrarMensagem(mensagem, 'Produto excluído.');
                        await carregarProdutos();
                    } catch (e) { mostrarMensagem(mensagem, e.message, true); }
                });
                const estoqueExibido = produto.estoque ?? 0;
                listaProdutos.appendChild(
                    criarItem(
                        produto.titulo,
                        `${formatarPreco(produto.preco)} • Estoque: ${estoqueExibido} • ID: ${produto.id_produto}`,
                        [editar, excluir]
                    )
                );
            });
            if (!dados.length) listaProdutos.appendChild(itemVazio('Nenhum produto cadastrado.'));
        } catch (erro) {
            listaProdutos.replaceChildren(itemVazio(`Erro: ${erro.message}`));
        }
    }

    function cancelarEdicao() {
        formulario.reset();
        produtoId.value = '';
        tituloSecao.textContent = 'Novo produto';
        botaoSalvar.textContent = 'Cadastrar';
        botaoCancelar.hidden = true;
    }

    botaoCancelar.addEventListener('click', cancelarEdicao);
    formulario.addEventListener('submit', async evento => {
        evento.preventDefault();
        if (!campoEstoque) {
            mostrarMensagem(mensagem, 'Campo de estoque não encontrado na página.', true);
            return;
        }
        const id = produtoId.value;
        const tituloLimpo = campoTitulo.value.trim();
        const precoNumero = Number(String(campoPreco.value).replace(',', '.'));
        const estoqueTexto = String(campoEstoque.value).trim();
        const estoqueNumero = Number(estoqueTexto);

        if (!tituloLimpo || estoqueTexto === '' || Number.isNaN(precoNumero) || precoNumero < 0 || Number.isNaN(estoqueNumero) || !Number.isInteger(estoqueNumero) || estoqueNumero < 0) {
            mostrarMensagem(mensagem, 'Informe um título, preço e estoque válido.', true);
            return;
        }

        try {
            const resposta = await fetch(id ? `/api/produtos/${id}` : '/api/produtos', {
                method: id ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    titulo: tituloLimpo,
                    preco: precoNumero,
                    estoque: estoqueNumero
                })
            });
            const dados = await resposta.json();
            if (!resposta.ok) throw new Error(dados.erro || 'Falha ao salvar produto.');
            cancelarEdicao();
            mostrarMensagem(mensagem, id ? 'Produto atualizado.' : 'Produto cadastrado.');
            await carregarProdutos();
        } catch (erro) { mostrarMensagem(mensagem, erro.message, true); }
    });

    carregarProdutos();
}
