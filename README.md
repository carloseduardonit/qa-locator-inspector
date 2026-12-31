# QA Locator Inspector — 1.5.0

Extensão Firefox para inspeção visual de tags HTML e geração de seletores para automação QA.

## Recursos

- Seleção visual de elementos HTML no frame principal.
- Exibição de tag, atributos, classes, texto, elementos pai/filhos e outerHTML.
- Candidatos CSS e XPath com contagem de correspondências.
- Priorização de `data-testid`, `data-test`, `data-qa`, `data-cy`, `componentkey`, `id`, `name` e atributos semânticos.
- Sinalização heurística de classes potencialmente dinâmicas.
- Seletores estruturais com `nth-of-type` apenas como fallback.
- Snippets iniciais para Robot Framework SeleniumLibrary e Browser.
- Botões para copiar seletores e snippets.

## Instalação temporária
1. Extraia o ZIP.
2. Abra `about:debugging#/runtime/this-firefox`.
3. Clique em **Carregar extensão temporária…**.
4. Selecione `manifest.json`.
5. Abra uma página web e clique no ícone da extensão.

## Uso
1. Abra o painel da extensão.
2. Clique em **Selecionar elemento**.
3. Clique no elemento desejado na página.
4. Avalie a contagem de correspondências.
5. Prefira seletores únicos baseados em atributos estáveis.

## Limitações
- A classificação de classes dinâmicas é heurística, não uma garantia.
- A inspeção de XPath em Shadow DOM não é suportada por XPath nativo.
- Iframes de origem diferente podem ter restrições do navegador.
- Páginas internas do Firefox e páginas protegidas não permitem injeção.
- Os snippets devem ser validados no contexto do projeto.
- A extensão não executa testes nem garante estabilidade futura dos seletores.
