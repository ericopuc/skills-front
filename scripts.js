/*
  --------------------------------------------------------------------------------------
  Endereço base da API e estado compartilhado da aplicação
  --------------------------------------------------------------------------------------
*/
const API = 'http://127.0.0.1:5000';

// skill atualmente aberta no modal de detalhe (guarda o conteúdo completo)
let skillAtual = null;

// última lista de categorias carregada (usada pelo modal de categorias)
let categoriasCache = [];


/*
  --------------------------------------------------------------------------------------
  Função para obter as categorias do servidor via GET e popular os campos
  que listam categorias (filtro e seleção do formulário de nova skill)
  --------------------------------------------------------------------------------------
*/
const carregarCategorias = async () => {
  const url = `${API}/categorias`;
  return fetch(url, { method: 'get' })
    .then((response) => response.json())
    .then((data) => {
      preencherCamposCategorias(data.categorias);
    })
    .catch((error) => {
      console.error('Error:', error);
      mostrarAviso('Não foi possível carregar as categorias.', true);
    });
};


/*
  --------------------------------------------------------------------------------------
  Função para preencher o filtro de categorias e o select do formulário
  com a lista recebida da API
  --------------------------------------------------------------------------------------
*/
const preencherCamposCategorias = (categorias) => {
  categoriasCache = categorias;
  const filtro = document.getElementById('filtroCategoria');
  const select = document.getElementById('novaSkillCategoria');

  // preserva a categoria selecionada no filtro durante a atualização
  const filtroAtual = filtro.value;

  filtro.innerHTML = '<option value="">Todas as categorias</option>';
  select.innerHTML = '';

  categorias.forEach((categoria) => {
    const opcaoFiltro = document.createElement('option');
    opcaoFiltro.value = categoria.id;
    opcaoFiltro.textContent = `${categoria.nome} (${categoria.total_skills})`;
    filtro.appendChild(opcaoFiltro);

    const opcaoSelect = document.createElement('option');
    opcaoSelect.value = categoria.id;
    opcaoSelect.textContent = categoria.nome;
    select.appendChild(opcaoSelect);
  });

  filtro.value = filtroAtual;
};


/*
  --------------------------------------------------------------------------------------
  Função para obter todas as skills do servidor via GET (sem filtros). A
  filtragem por categoria e a busca textual são feitas no próprio navegador.
  --------------------------------------------------------------------------------------
*/
const carregarSkills = async () => {
  const url = `${API}/skills`;
  return fetch(url, { method: 'get' })
    .then((response) => response.json())
    .then((data) => {
      renderizarSkills(data.skills);
    })
    .catch((error) => {
      console.error('Error:', error);
      mostrarAviso('Não foi possível carregar as skills.', true);
    });
};


/*
  --------------------------------------------------------------------------------------
  Função para renderizar a lista de skills como cartões na tela
  --------------------------------------------------------------------------------------
*/
const renderizarSkills = (skills) => {
  const lista = document.getElementById('listaSkills');
  lista.innerHTML = '';

  // exibe apenas as versões ativas (a versão corrente de cada skill)
  const ativas = skills.filter((skill) => skill.status === 'ativa');

  ativas.forEach((skill) => {
    const cartao = document.createElement('div');
    cartao.className = 'cartao';
    cartao.onclick = () => abrirDetalhe(skill.id);

    // guarda os dados usados na filtragem/busca feita no navegador
    cartao.dataset.categoria = skill.categoria;
    cartao.dataset.busca = `${skill.nome} ${skill.descricao || ''}`.toLowerCase();

    cartao.innerHTML = `
      <div class="cartao-topo">
        <h3>${escaparHtml(skill.nome)}</h3>
      </div>
      <p>${escaparHtml(skill.descricao || '')}</p>
      <div class="cartao-rodape">
        <span class="selo selo-categoria">${escaparHtml(nomeCategoria(skill.categoria))}</span>
        <span class="selo selo-versao">v${skill.versao}</span>
      </div>`;

    lista.appendChild(cartao);
  });

  // reaplica os filtros atuais aos cartões recém-renderizados
  aplicarFiltros();
};


/*
  --------------------------------------------------------------------------------------
  Função para filtrar a listagem no próprio navegador (sem novo fetch),
  escondendo/mostrando os cartões conforme a categoria e a busca textual
  --------------------------------------------------------------------------------------
*/
const aplicarFiltros = () => {
  const categoria = document.getElementById('filtroCategoria').value;
  const termo = document.getElementById('campoBusca').value.trim().toLowerCase();
  const cartoes = document.querySelectorAll('#listaSkills .cartao');

  let visiveis = 0;
  cartoes.forEach((cartao) => {
    const correspondeCategoria = !categoria || cartao.dataset.categoria === categoria;
    const correspondeBusca = !termo || cartao.dataset.busca.includes(termo);
    const visivel = correspondeCategoria && correspondeBusca;
    cartao.hidden = !visivel;
    if (visivel) visiveis += 1;
  });

  document.getElementById('mensagemVazia').hidden = visiveis > 0;
};


/*
  --------------------------------------------------------------------------------------
  Função auxiliar para obter o nome de uma categoria a partir do seu id,
  consultando o select já carregado
  --------------------------------------------------------------------------------------
*/
const nomeCategoria = (categoriaId) => {
  const select = document.getElementById('novaSkillCategoria');
  const opcao = select.querySelector(`option[value="${categoriaId}"]`);
  return opcao ? opcao.textContent : 'Sem categoria';
};


/*
  --------------------------------------------------------------------------------------
  Função para cadastrar uma nova categoria via POST e atualizar todos os
  campos que listam categorias
  --------------------------------------------------------------------------------------
*/
const criarCategoria = (nome) => {
  const formData = new FormData();
  formData.append('nome', nome);

  const url = `${API}/categoria`;
  return fetch(url, { method: 'post', body: formData })
    .then((response) => response.json().then((data) => ({ status: response.status, data })));
};


/*
  --------------------------------------------------------------------------------------
  Função para adicionar categoria a partir do formulário de nova skill,
  recarregando os campos e já selecionando a categoria recém-criada
  --------------------------------------------------------------------------------------
*/
const adicionarCategoria = async () => {
  const campo = document.getElementById('novaCategoriaNome');
  const nome = campo.value.trim();

  if (nome === '') {
    mostrarAviso('Escreva o nome da categoria!', true);
    return;
  }

  criarCategoria(nome)
    .then(({ status, data }) => {
      if (status === 200) {
        campo.value = '';
        mostrarAviso('Categoria adicionada!');
        carregarCategorias().then(() => {
          document.getElementById('novaSkillCategoria').value = data.id;
        });
      } else {
        mostrarAviso(data.mensagem || 'Não foi possível adicionar a categoria.', true);
      }
    })
    .catch((error) => {
      console.error('Error:', error);
      mostrarAviso('Erro ao adicionar a categoria.', true);
    });
};


/*
  --------------------------------------------------------------------------------------
  Função para abrir o modal de gerenciamento de categorias
  --------------------------------------------------------------------------------------
*/
const abrirModalCategorias = () => {
  document.getElementById('novaCategoriaModalNome').value = '';
  carregarCategorias().then(renderizarListaCategorias);
  abrirModal('modalCategorias');
};


/*
  --------------------------------------------------------------------------------------
  Função para renderizar a lista de categorias dentro do modal, com a
  contagem de skills e o botão de exclusão
  --------------------------------------------------------------------------------------
*/
const renderizarListaCategorias = () => {
  const lista = document.getElementById('listaCategorias');
  lista.innerHTML = '';

  if (!categoriasCache.length) {
    lista.innerHTML = '<li class="categoria-vazia">Nenhuma categoria cadastrada.</li>';
    return;
  }

  categoriasCache.forEach((categoria) => {
    const item = document.createElement('li');
    item.className = 'item-categoria';

    // categorias com skills associadas não podem ser removidas (regra da API)
    const temSkills = categoria.total_skills > 0;
    const titulo = temSkills
      ? 'Não é possível excluir: possui skills associadas'
      : 'Excluir categoria';

    item.innerHTML = `
      <span class="item-categoria-nome">${escaparHtml(categoria.nome)}</span>
      <span class="selo">${categoria.total_skills} skill(s)</span>
      <button type="button" class="botao-remover" title="${titulo}"
        ${temSkills ? 'disabled' : ''}>&times;</button>`;

    item.querySelector('.botao-remover').onclick = () => excluirCategoria(categoria);
    lista.appendChild(item);
  });
};


/*
  --------------------------------------------------------------------------------------
  Função para adicionar categoria a partir do modal de categorias,
  atualizando a lista do modal e os demais campos
  --------------------------------------------------------------------------------------
*/
const adicionarCategoriaPeloModal = async () => {
  const campo = document.getElementById('novaCategoriaModalNome');
  const nome = campo.value.trim();

  if (nome === '') {
    mostrarAviso('Escreva o nome da categoria!', true);
    return;
  }

  criarCategoria(nome)
    .then(({ status, data }) => {
      if (status === 200) {
        campo.value = '';
        mostrarAviso('Categoria adicionada!');
        carregarCategorias().then(renderizarListaCategorias);
      } else {
        mostrarAviso(data.mensagem || 'Não foi possível adicionar a categoria.', true);
      }
    })
    .catch((error) => {
      console.error('Error:', error);
      mostrarAviso('Erro ao adicionar a categoria.', true);
    });
};


/*
  --------------------------------------------------------------------------------------
  Função para excluir uma categoria via DELETE, com confirmação. Só remove
  categorias sem skills associadas
  --------------------------------------------------------------------------------------
*/
const excluirCategoria = (categoria) => {
  if (categoria.total_skills > 0) {
    mostrarAviso('Categoria com skills associadas não pode ser excluída.', true);
    return;
  }

  if (!confirm(`Excluir a categoria "${categoria.nome}"?`)) return;

  const url = `${API}/categoria?id=${categoria.id}`;
  fetch(url, { method: 'delete' })
    .then((response) => response.json().then((data) => ({ status: response.status, data })))
    .then(({ status, data }) => {
      if (status === 200) {
        mostrarAviso('Categoria removida!');
        carregarCategorias().then(renderizarListaCategorias);
      } else {
        mostrarAviso(data.mensagem || 'Não foi possível excluir a categoria.', true);
      }
    })
    .catch((error) => {
      console.error('Error:', error);
      mostrarAviso('Erro ao excluir a categoria.', true);
    });
};


/*
  --------------------------------------------------------------------------------------
  Função para salvar uma nova skill via POST, validando a entrada do usuário
  --------------------------------------------------------------------------------------
*/
const salvarNovaSkill = async () => {
  const nome = document.getElementById('novaSkillNome').value.trim();
  const descricao = document.getElementById('novaSkillDescricao').value.trim();
  const conteudo = document.getElementById('novaSkillConteudo').value.trim();
  const categoria = document.getElementById('novaSkillCategoria').value;

  if (nome === '') {
    mostrarAviso('Escreva o título da skill!', true);
    return;
  }
  if (!categoria) {
    mostrarAviso('Selecione ou cadastre uma categoria!', true);
    return;
  }

  const formData = new FormData();
  formData.append('nome', nome);
  formData.append('descricao', descricao);
  formData.append('conteudo', conteudo);
  formData.append('categoria', categoria);

  const url = `${API}/skill`;
  fetch(url, { method: 'post', body: formData })
    .then((response) => response.json().then((data) => ({ status: response.status, data })))
    .then(({ status, data }) => {
      if (status === 200) {
        fecharModal('modalNovaSkill');
        mostrarAviso('Skill adicionada!');
        carregarCategorias();
        carregarSkills();
      } else {
        mostrarAviso(data.mensagem || 'Não foi possível salvar a skill.', true);
      }
    })
    .catch((error) => {
      console.error('Error:', error);
      mostrarAviso('Erro ao salvar a skill.', true);
    });
};


/*
  --------------------------------------------------------------------------------------
  Função para abrir o modal de detalhe de uma skill, buscando o conteúdo
  completo (GET /skill) e as versões anteriores (GET /skill/versoes)
  --------------------------------------------------------------------------------------
*/
const abrirDetalhe = async (skillId) => {
  const url = `${API}/skill?id=${skillId}`;
  fetch(url, { method: 'get' })
    .then((response) => response.json())
    .then((skill) => {
      if (skill.mensagem) {
        mostrarAviso(skill.mensagem, true);
        return;
      }
      skillAtual = skill;
      renderizarDetalhe(skill);
      carregarVersoes(skill.slug, skill.id);
      abrirModal('modalDetalhe');
    })
    .catch((error) => {
      console.error('Error:', error);
      mostrarAviso('Não foi possível abrir a skill.', true);
    });
};


/*
  --------------------------------------------------------------------------------------
  Função para preencher o modal de detalhe com os dados de uma skill
  --------------------------------------------------------------------------------------
*/
const renderizarDetalhe = (skill) => {
  document.getElementById('detalheNome').textContent = skill.nome;
  document.getElementById('detalheDescricao').textContent = skill.descricao || '';

  const meta = document.getElementById('detalheMeta');
  const seloStatus = skill.status === 'ativa'
    ? '<span class="selo">ativa</span>'
    : '<span class="selo selo-obsoleta">obsoleta</span>';
  meta.innerHTML = `
    <span class="selo selo-categoria">${escaparHtml(nomeCategoria(skill.categoria))}</span>
    <span class="selo selo-versao">versão ${skill.versao}</span>
    ${seloStatus}`;

  document.getElementById('detalheConteudo').innerHTML = renderizarMarkdown(skill.conteudo || '');
};


/*
  --------------------------------------------------------------------------------------
  Função para listar as versões anteriores de uma skill (mesmo slug)
  --------------------------------------------------------------------------------------
*/
const carregarVersoes = async (slug, idAtual) => {
  const url = `${API}/skill/versoes?slug=${encodeURIComponent(slug)}`;
  fetch(url, { method: 'get' })
    .then((response) => response.json())
    .then((data) => {
      const lista = document.getElementById('listaVersoes');
      lista.innerHTML = '';

      // ordena da versão mais recente para a mais antiga
      const versoes = (data.skills || []).sort((a, b) => b.versao - a.versao);

      versoes.forEach((versao) => {
        const item = document.createElement('li');
        item.className = 'item-versao' + (versao.id === idAtual ? ' ativa' : '');
        const selo = versao.status === 'ativa'
          ? '<span class="selo">ativa</span>'
          : '<span class="selo selo-obsoleta">obsoleta</span>';
        item.innerHTML = `<span>v${versao.versao}</span> ${selo}`;
        item.onclick = () => abrirDetalhe(versao.id);
        lista.appendChild(item);
      });
    })
    .catch((error) => {
      console.error('Error:', error);
    });
};


/*
  --------------------------------------------------------------------------------------
  Função para baixar o Markdown exportado da skill aberta (GET /skill/export)
  --------------------------------------------------------------------------------------
*/
const baixarMarkdown = () => {
  if (!skillAtual) return;
  const url = `${API}/skill/export?id=${skillAtual.id}`;
  // âncora temporária aponta para o endpoint de export, que devolve o arquivo
  const link = document.createElement('a');
  link.href = url;
  link.download = `${skillAtual.slug}-v${skillAtual.versao}.md`;
  document.body.appendChild(link);
  link.click();
  link.remove();
};


/*
  --------------------------------------------------------------------------------------
  Função para excluir a versão de skill aberta via DELETE, com confirmação
  --------------------------------------------------------------------------------------
*/
const excluirSkill = () => {
  if (!skillAtual) return;

  const confirmou = confirm(
    `Excluir a skill "${skillAtual.nome}" (versão ${skillAtual.versao})? ` +
    'Esta ação não pode ser desfeita.');
  if (!confirmou) return;

  const url = `${API}/skill?id=${skillAtual.id}`;
  fetch(url, { method: 'delete' })
    .then((response) => response.json().then((data) => ({ status: response.status, data })))
    .then(({ status, data }) => {
      if (status === 200) {
        fecharModal('modalDetalhe');
        mostrarAviso('Skill excluída!');
        carregarCategorias();
        carregarSkills();
      } else {
        mostrarAviso(data.mensagem || 'Não foi possível excluir a skill.', true);
      }
    })
    .catch((error) => {
      console.error('Error:', error);
      mostrarAviso('Erro ao excluir a skill.', true);
    });
};


/*
  --------------------------------------------------------------------------------------
  Função para abrir o modal de edição/melhoria, pré-preenchendo os campos
  com os dados da skill aberta
  --------------------------------------------------------------------------------------
*/
const abrirModalMelhorar = () => {
  if (!skillAtual) return;
  document.getElementById('melhorarNome').value = skillAtual.nome;
  document.getElementById('melhorarDescricao').value = skillAtual.descricao || '';
  document.getElementById('melhorarConteudo').value = skillAtual.conteudo || '';
  abrirModal('modalMelhorar');
};


/*
  --------------------------------------------------------------------------------------
  Função para salvar uma melhoria via PUT, criando uma nova versão da skill
  --------------------------------------------------------------------------------------
*/
const salvarMelhoria = async () => {
  if (!skillAtual) return;

  const nome = document.getElementById('melhorarNome').value.trim();
  const descricao = document.getElementById('melhorarDescricao').value.trim();
  const conteudo = document.getElementById('melhorarConteudo').value.trim();

  if (nome === '') {
    mostrarAviso('Escreva o título da skill!', true);
    return;
  }

  const formData = new FormData();
  formData.append('nome', nome);
  formData.append('descricao', descricao);
  formData.append('conteudo', conteudo);

  const url = `${API}/skill/melhorar?id=${skillAtual.id}`;
  fetch(url, { method: 'put', body: formData })
    .then((response) => response.json().then((data) => ({ status: response.status, data })))
    .then(({ status, data }) => {
      if (status === 200) {
        fecharModal('modalMelhorar');
        mostrarAviso('Nova versão criada!');
        carregarSkills();
        // reabre o detalhe já na nova versão
        abrirDetalhe(data.id);
      } else {
        mostrarAviso(data.mensagem || 'Não foi possível criar a nova versão.', true);
      }
    })
    .catch((error) => {
      console.error('Error:', error);
      mostrarAviso('Erro ao salvar a nova versão.', true);
    });
};


/*
  --------------------------------------------------------------------------------------
  Função para converter Markdown simples em HTML (sem dependências externas).
  Cobre títulos, listas, blocos de código, ênfase, código inline e links.
  --------------------------------------------------------------------------------------
*/
const renderizarMarkdown = (texto) => {
  // separa e protege blocos de código cercados por ```
  const blocos = [];
  let escapado = escaparHtml(texto).replace(/```([\s\S]*?)```/g, (_, codigo) => {
    blocos.push(codigo.replace(/^\n/, ''));
    return ` BLOCO${blocos.length - 1} `;
  });

  const linhas = escapado.split('\n');
  let html = '';
  let emLista = false;

  const fechaLista = () => {
    if (emLista) {
      html += '</ul>';
      emLista = false;
    }
  };

  linhas.forEach((linha) => {
    const placeholder = linha.match(/^ BLOCO(\d+) $/);
    if (placeholder) {
      fechaLista();
      html += `<pre><code>${blocos[placeholder[1]]}</code></pre>`;
      return;
    }

    if (/^### /.test(linha)) {
      fechaLista();
      html += `<h3>${aplicarInline(linha.slice(4))}</h3>`;
    } else if (/^## /.test(linha)) {
      fechaLista();
      html += `<h2>${aplicarInline(linha.slice(3))}</h2>`;
    } else if (/^# /.test(linha)) {
      fechaLista();
      html += `<h1>${aplicarInline(linha.slice(2))}</h1>`;
    } else if (/^\s*[-*] /.test(linha)) {
      if (!emLista) {
        html += '<ul>';
        emLista = true;
      }
      html += `<li>${aplicarInline(linha.replace(/^\s*[-*] /, ''))}</li>`;
    } else if (linha.trim() === '') {
      fechaLista();
    } else {
      fechaLista();
      html += `<p>${aplicarInline(linha)}</p>`;
    }
  });

  fechaLista();
  return html;
};


/*
  --------------------------------------------------------------------------------------
  Função auxiliar para aplicar formatação inline do Markdown (negrito,
  itálico, código e links) a um trecho de texto já escapado
  --------------------------------------------------------------------------------------
*/
const aplicarInline = (texto) => {
  return texto
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
};


/*
  --------------------------------------------------------------------------------------
  Função auxiliar para escapar caracteres especiais de HTML, evitando injeção
  --------------------------------------------------------------------------------------
*/
const escaparHtml = (texto) => {
  const div = document.createElement('div');
  div.textContent = texto;
  return div.innerHTML;
};


/*
  --------------------------------------------------------------------------------------
  Funções para abrir e fechar os modais
  --------------------------------------------------------------------------------------
*/
const abrirModal = (id) => {
  document.getElementById(id).hidden = false;
};

const fecharModal = (id) => {
  document.getElementById(id).hidden = true;
};


/*
  --------------------------------------------------------------------------------------
  Função para abrir o modal de nova skill, limpando os campos do formulário
  --------------------------------------------------------------------------------------
*/
const abrirModalNovaSkill = () => {
  document.getElementById('novaSkillNome').value = '';
  document.getElementById('novaSkillDescricao').value = '';
  document.getElementById('novaSkillConteudo').value = '';
  document.getElementById('novaCategoriaNome').value = '';
  abrirModal('modalNovaSkill');
};


/*
  --------------------------------------------------------------------------------------
  Função para exibir um aviso temporário ao usuário (toast)
  --------------------------------------------------------------------------------------
*/
const mostrarAviso = (mensagem, erro = false) => {
  const toast = document.getElementById('aviso');

  const novaToast = document.createElement('div');
  novaToast.className = 'toast';
  if (erro) novaToast.className += ' erro';
  novaToast.textContent = mensagem;
  setTimeout(() => {
    novaToast.className += ' fadeOut';
    setTimeout(() => {
      novaToast.remove();
    }, 3000);
  }, 3000);
  toast.appendChild(novaToast);
};


/*
  --------------------------------------------------------------------------------------
  Registro dos eventos de filtro: busca textual e categoria filtram a lista
  já carregada diretamente no navegador, sem novas requisições
  --------------------------------------------------------------------------------------
*/
document.getElementById('campoBusca').addEventListener('input', aplicarFiltros);
document.getElementById('filtroCategoria').addEventListener('change', aplicarFiltros);

// fecha qualquer modal ao clicar no fundo escuro (fora do conteúdo)
document.querySelectorAll('.modal').forEach((modal) => {
  modal.addEventListener('click', (evento) => {
    if (evento.target === modal) modal.hidden = true;
  });
});


/*
  --------------------------------------------------------------------------------------
  Carregamento inicial: primeiro as categorias (para resolver os nomes) e
  depois as skills
  --------------------------------------------------------------------------------------
*/
const iniciar = async () => {
  await carregarCategorias();
  await carregarSkills();
};

iniciar();
