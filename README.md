# QA Locator Inspector v1.2.0

Versões 1.1 e 1.2 reunidas.

## Melhorias

- Detecta heurísticamente classes geradas como `g1zjxy`, `css-*`, `sc-*`, `jsx-*`, hashes e tokens longos.
- Evita classes suspeitas ao montar o locator estrutural.
- Gera candidatos com `data-testid`, `data-test`, `data-qa`, `data-cy`, `id`, `name`, `aria-label`, `title`, `placeholder`, `role` e texto.
- Exibe quantidade de correspondências e destaca candidatos únicos.
- Seleção em iframes com content scripts em todos os frames correspondentes.
- Seleção visual em Shadow DOM aberto; a avaliação de CSS/XPath não atravessa automaticamente a fronteira do shadow root.
- Exemplos para Robot Framework SeleniumLibrary, Robot Framework Browser, Python Selenium e Playwright.

## Instalação temporária

1. Extraia o ZIP.
2. Abra `about:debugging#/runtime/this-firefox`.
3. Clique em **Este Firefox** → **Carregar extensão temporária…**.
4. Selecione `manifest.json`.
5. Recarregue a página alvo, se ela já estava aberta.
6. Abra o painel pelo ícone da extensão.

A instalação temporária é removida ao reiniciar o Firefox. Para uso permanente, é necessário empacotar e assinar a extensão pela Mozilla.

## Sobre o seletor enviado
O seletor longo com classes `g1z...` e muitos `nth-of-type()` é frágil: mudanças de layout, wrappers ou build podem invalidá-lo. A extensão tenta priorizar atributos semânticos e identificadores estáveis. Se a página não expõe esses atributos, pode ser necessário pedir à equipe de desenvolvimento um `data-testid` ou `data-qa`.

## Limitações
- Não funciona em páginas internas/protegidas do Firefox.
- Iframes dependem de permissões e de o content script conseguir executar no frame.
- Shadow DOM fechado não é acessível. Em Shadow DOM aberto, a seleção visual pode encontrar o elemento, mas os locators devem ser usados no contexto do componente.
- Detecção de classes dinâmicas é heurística; confirme estabilidade em execuções reais.
- Snippets são exemplos e pressupõem navegador e bibliotecas já inicializados.
- Os contadores são calculados no documento/frame selecionado.

## Compatibilidade
Firefox 109+, Manifest V2.
