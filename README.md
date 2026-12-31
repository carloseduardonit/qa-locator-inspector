# QA Locator Inspector

Extensão local para Firefox que permite selecionar um elemento da página e gerar XPath, CSS Selector e exemplos de automação.

## Funcionalidades

- Seleção visual de elementos na página (Esc cancela).
- XPath e CSS Selector com contagem de correspondências.
- Exibição de ID, name, role, aria-label, test id, texto e atributos HTML.
- Exemplos para Robot Framework + SeleniumLibrary, Robot Framework + Browser, Python Selenium e Playwright.
- Cópia individual de seletores, snippets e atributos.
- Processamento local, sem envio de dados para servidores externos.

## Instalação temporária para desenvolvimento

1. Extraia `qa-locator-inspector.zip` para uma pasta.
2. Abra `about:debugging#/runtime/this-firefox` no Firefox.
3. Clique em **Este Firefox**.
4. Clique em **Carregar extensão temporária…**.
5. Selecione o arquivo `manifest.json` dentro da pasta extraída.
6. Abra uma página web comum e clique no ícone da extensão ou abra o painel lateral pelo menu do Firefox.

A extensão temporária é removida quando o Firefox é reiniciado. Para uso permanente, é necessário empacotar e assinar a extensão conforme as regras de distribuição do Firefox/AMO.

## Como usar

1. Abra o painel QA Locator Inspector.
2. Clique em **Selecionar elemento na página**.
3. Passe o cursor sobre o elemento e clique nele.
4. Confira os seletores e o número de correspondências.
5. Escolha o framework e copie o snippet.

## Observações e limitações

- O inspetor não injeta conteúdo em páginas internas do Firefox (`about:`, `moz-extension://`), páginas protegidas e algumas páginas especiais.
- Se a extensão for instalada depois que a página já estava aberta, recarregue a página para ativar o content script.
- A inspeção de Shadow DOM fechado não é possível. Shadow DOM aberto e iframes exigem uma evolução específica do inspetor; a versão 1.0 inspeciona o documento/frame em que o content script estiver executando.
- XPath e CSS gerados são candidatos. Valide estabilidade e unicidade após mudanças no DOM.
- Para aplicações dinâmicas, prefira `data-testid`, `data-qa`, IDs estáveis e atributos acessíveis em vez de caminhos absolutos.
- O snippet Browser usa a sintaxe da biblioteca Robot Framework Browser; ajuste o locator conforme a estratégia de teste do projeto.
- O código gerado não inicia navegador nem configura fixtures; ele fornece a localização do elemento dentro de um teste já configurado.

## Estrutura

```text
qa-locator-inspector/
├── manifest.json
├── background.js
├── content.js
├── sidebar.html
├── sidebar.css
├── sidebar.js
├── README.md
└── icons/
    └── icon.svg
```

## Compatibilidade

Manifest V2, Firefox 109 ou superior. A distribuição final deve ser testada na versão estável do Firefox usada no ambiente de QA.
