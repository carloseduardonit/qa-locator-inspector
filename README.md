# QA Locator Inspector — v1.5.1

Extensão Firefox (Manifest V2) para inspecionar elementos HTML e sugerir seletores para automação QA.

## Recursos

- Seleção visual de elementos na página; `Esc` cancela a seleção.
- Inspeção da tag, atributos, classes, texto, `outerHTML` e ancestrais.
- Candidatos CSS e XPath com contagem de correspondências.
- Prioridade para atributos de teste e semânticos: `data-testid`, `data-test`, `data-qa`, `data-cy`, `data-test-id`, `componentkey`, `id`, `name`, `aria-label`, `title`, `placeholder`, `alt`, `role`, `type` e `href`.
- Heurística para sinalizar classes potencialmente dinâmicas.
- Gerador de snippets para 10 perfis:
  1. Robot Framework SeleniumLibrary
  2. Robot Framework Browser
  3. Cypress
  4. Playwright JavaScript
  5. Playwright Python
  6. Selenium WebDriver Python
  7. Selenium WebDriver Java
  8. WebdriverIO
  9. Puppeteer
  10. Appium em contexto Web

## Instalação temporária no Firefox

1. Extraia o ZIP.
2. Abra `about:debugging#/runtime/this-firefox`.
3. Clique em **Carregar extensão temporária…**.
4. Selecione o `manifest.json` da pasta extraída.
5. Abra uma página web comum e use o ícone da extensão.

## Uso

1. Escolha o framework no seletor fixo do painel (ele fica visível antes e depois da inspeção).
2. Clique em **Selecionar elemento**.
3. Clique no elemento HTML na página.
4. Compare a contagem dos seletores. Prefira candidatos com uma única correspondência.
5. Copie o snippet gerado para o framework selecionado.
6. Valide o locator no projeto de testes antes de utilizá-lo.

## Limitações

- O número de correspondências é calculado no documento/frame em que o elemento foi inspecionado.
- A seleção é iniciada na aba ativa; páginas especiais do Firefox e algumas páginas protegidas não permitem injeção.
- Shadow DOM fechado não é acessível. A inspeção de Shadow DOM aberto não é completa nesta versão.
- Iframes podem exigir iniciar a seleção dentro do frame correspondente.
- Appium está coberto apenas para contexto Web. Elementos nativos Android/iOS exigem locators próprios (Accessibility ID, resource-id, UiSelector, iOS Predicate etc.).
- O snippet de Cypress XPath exige o plugin `cypress-xpath`; para CSS, usa `cy.get()`.
- Snippets são exemplos iniciais. Imports, fixtures, seletores e APIs devem ser adaptados ao projeto.
- A extensão não executa testes nem garante estabilidade futura dos seletores.
