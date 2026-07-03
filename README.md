# Skills — Frontend (SPA)

Single Page Application em **HTML, CSS e JavaScript vanilla**  que consome a **Skills API** (`skills-api/`). 
Permite navegar, buscar, filtrar, criar, melhorar e exportar skills versionadas para uso em IAs.

## Funcionalidades

- **Listagem em cards**
- **Filtro por categoria** e **busca textual**
- **Modal de nova skill**
- **Modal de gestão de categorias**
- **Detalhe da skill** em modal: conteúdo renderizado de Markdown
- **Lista de versões** e **download do Markdown**.
- **Edição / melhoria**: cria uma nova versão da skill e marca a anterior como obsoleta.
- **Exclusão** de uma versão da skill, com confirmação.

## Como executar

1. Suba a **Skills API** em `http://127.0.0.1:5000` (ver `skills-api/README.md`).
2. Abra o arquivo `index.html` diretamente no navegador.

> Sem a API rodando, as chamadas `fetch` falham e a lista aparece vazia. O CORS já está habilitado no backend.