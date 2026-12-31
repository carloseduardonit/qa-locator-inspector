# QA Locator Inspector — v1.5.2

Extensão para Firefox que inspeciona elementos HTML, pesquisa elementos na página e gera locators/snippets para 10 perfis de automação QA.

## Novidade desta versão: busca Ctrl+F

- Ctrl+F (ou Cmd+F no macOS) na página abre o painel da extensão e posiciona o cursor na busca.
- A busca localiza texto, tag HTML, id, classe, name, placeholder, role e atributos.
- Também aceita seletores diretos: `css:button[data-testid="save"]` e `xpath://button[@type="submit"]`.
- Os resultados mostram tag, identificador, resumo do texto e visibilidade.
- Ao clicar em um resultado, a página rola até o elemento, destaca-o e atualiza a inspeção/locators.
- São exibidos até 50 resultados por consulta.

## Perfis de snippets

1. Robot Framework — SeleniumLibrary
2. Robot Framework — Browser
3. Cypress
4. Playwright — JavaScript
5. Playwright — Python
6. Selenium WebDriver — Python
7. Selenium WebDriver — Java
8. WebdriverIO
9. Puppeteer
10. Appium — contexto Web

## Como pesquisar

- `login`: busca texto e atributos que contenham "login".
- `tag:button`: encontra elementos button.
- `id:login`: pesquisa por id.
- `class:primary`: pesquisa por classe.
- `text:Entrar`: pesquisa pelo texto.
- `name:email`: pesquisa pelo atributo name.
- `attr:data-testid=save`: pesquisa por um atributo e valor específicos.
- `css:form button[type="submit"]`: executa um seletor CSS.
- `xpath://input[@type="email"]`: executa um XPath.

## Instalação temporária

1. Extraia o ZIP.
2. Abra `about:debugging#/runtime/this-firefox` no Firefox.
3. Clique em **Carregar extensão temporária…**.
4. Selecione o `manifest.json` da pasta extraída.
5. Recarregue a página de teste aberta antes de instalar/atualizar a extensão.

## Limitações

- Ctrl+F passa a abrir a busca da extensão nas páginas em que o content script está ativo; a busca nativa do Firefox fica substituída nesse atalho. A busca também pode ser aberta clicando no campo dentro do painel.
- A pesquisa cobre o documento/frame em que o content script recebe a consulta; iframes podem exigir executar a busca dentro do frame correspondente.
- Páginas internas/protegidas do Firefox não permitem injeção de scripts.
- Shadow DOM fechado não é acessível; a inspeção de Shadow DOM aberto não é completa.
- Appium está coberto somente para contexto Web. Elementos nativos Android/iOS exigem locators próprios.
- Cypress XPath exige o plugin `cypress-xpath`.
- Snippets são exemplos iniciais e devem ser validados no projeto de testes.
