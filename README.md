# QA Locator Inspector — 1.3.0

Extensão Firefox para inspecionar elementos HTML e sugerir seletores para QA.

## Recursos

- Seleção visual de um elemento na página.
- Exibe a tag HTML, atributos, classes, texto e `outerHTML`.
- Sugere CSS e XPath com contagem de correspondências.
- Prioriza atributos semânticos e de teste: `data-testid`, `data-test`, `data-qa`, `data-cy`, `id`, `name`, `aria-label`, `title`, `placeholder` e `componentkey`.
- Sinaliza classes com aparência potencialmente dinâmica (heurística; não é uma garantia).
- Gera exemplos iniciais para Robot Framework SeleniumLibrary e Browser.
- Mantém XPath absoluto apenas como último recurso.

## Instalação temporária no Firefox

1. Extraia o ZIP em uma pasta.
2. Abra `about:debugging#/runtime/this-firefox`.
3. Clique em **Carregar extensão temporária…**.
4. Selecione o arquivo `manifest.json` da pasta extraída.
5. Abra uma página comum e clique no ícone da extensão.

A instalação temporária pode ser removida quando o Firefox for reiniciado.

## Uso

1. Clique no ícone da extensão para abrir o painel lateral e iniciar a seleção.
2. Clique no elemento HTML desejado.
3. Confira a contagem de correspondências de cada seletor.
4. Prefira seletores únicos e baseados em atributos estáveis.
5. Use **Copiar seletor** para copiar a expressão.

## Observações e limitações

- A detecção de classes dinâmicas é heurística. Valide os seletores em diferentes carregamentos e estados da aplicação.
- A extensão inspeciona o documento/frame em que o elemento foi selecionado. Iframes de origem diferente podem ter restrições do navegador.
- Shadow DOM fechado não é acessível; Shadow DOM aberto pode exigir inspeção específica.
- Páginas internas do Firefox (`about:`), páginas protegidas e algumas páginas especiais não permitem injeção de scripts.
- Os snippets são exemplos iniciais; confirme a sintaxe e o contexto do seu projeto antes de incorporar aos testes.
- A extensão não executa testes nem garante estabilidade futura dos seletores.
