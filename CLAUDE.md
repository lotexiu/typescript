# CLAUDE.md

Contexto do projeto para auxiliar Claude em sessões de desenvolvimento.
Atualizar incrementalmente conforme decisões são tomadas — não reescrever em bloco.

---

## O que é este projeto

`@lotexiu/typescript` é uma lib TypeScript de primitivos universais agnósticos de framework, publicada no npm. Cobre os problemas mais comuns no desenvolvimento de software: reatividade, estado, máscaras, parsing, utilitários de string, temas, variantes, histórico de valores, etc.

O objetivo é publicar uma versão estável que precise apenas de manutenções pontuais após o lançamento. Existe uma versão antiga considerada defeituosa — este projeto é uma reescrita completa deliberada.

**Bar diferente de um app repo:**
- Estabilidade e previsibilidade da API pública importam mais que em código de aplicação — cada export é superfície que consumidores dependem
- Zero dependências de runtime — `colorjs.io` é só de desenvolvimento, como referência nos testes de `theme/color`
- O projeto ainda está tomando forma — convenções abaixo são o padrão alvo atual, não definitivo. Código que não segue uma convenção é drift pré-existente, não licença para inventar um terceiro padrão
- **O autor faz reescritas em escala, de propósito, quando algo para de "parecer certo"** — não é acidente nem instabilidade. Quando isso acontece, é comum um módulo inteiro (estrutura, testes, documentação) ser deletado em bloco — mas **"deletado" não significa a mesma coisa toda vez**: às vezes é permanente (o código não volta, o conceito foi descartado), às vezes é intencional-pra-refazer-diferente (o conceito continua válido, só a forma vai mudar quando for reconstruído). De fora não dá pra saber qual dos dois é sem perguntar — não presumir nenhum dos lados. Testes e docs, especificamente, tendem a voltar só quando a forma nova estabilizar, não junto com a reescrita. Ver "⚠️ Este arquivo pode estar desatualizado" logo abaixo e em "Mantendo este arquivo" no final.

### ⚠️ Este arquivo pode estar desatualizado — e isso é esperado, não um bug do processo

CLAUDE.md descreve o estado do projeto **no momento em que foi escrito**. Depois de uma reescrita em escala (ver bullet acima), partes inteiras deste arquivo podem não bater mais com o código — módulos documentados aqui podem ter sido deletados, testes/docs podem ter sumido de propósito para voltar depois, convenções podem ter mudado. **Isso não significa que o arquivo está "errado" ou que precisa virar verdade absoluta — significa que numa conversa nova, antes de agir sobre uma afirmação estrutural (existência de um módulo/arquivo, cobertura de teste, comando de um script), vale a pena checar rápido (`ls`, `grep`, ler o arquivo) em vez de assumir.**

O que tende a ficar estável mesmo entre reescritas (pode confiar direto): filosofia, convenções de nomenclatura/arquivo, critérios de qualidade, "o que NÃO fazer", histórico de bugs (o padrão do bug tende a se repetir mesmo que o arquivo específico mude).
O que é mais volátil (checar antes de confiar): a árvore de "Estrutura de módulos", afirmações de "X não existe mais"/"Y foi removido", presença/ausência de testes e docs, comandos exatos em `package.json`.

**"Removido" tem dois sentidos possíveis, e não dá pra saber qual de fora:** às vezes é definitivo — o conceito foi descartado, não volta. Às vezes é intencional-pra-refazer-diferente — o conceito continua válido, só a implementação vai mudar de forma quando for reconstruído. As notas de "X foi removido" espalhadas por este arquivo (sistema de plugins, reactive proxy, `ValueCell`/`VariantCell`, etc.) registram **que sumiu e quando**, não qual dos dois casos é — isso só o autor sabe com certeza. Não assumir nenhum dos lados: nem que vai voltar igual, nem que morreu de vez. Se a resposta importar pra uma decisão (ex.: vale a pena reconstruir algo parecido agora?), perguntar em vez de supor.

Estado registrado em 2026-11-18 (branch `master`, depois de juntar o `clean-code`): há testes (`src/.test/`, ~1150, espelhando `src/`), documentação gerada em `docs/api/` com JSDoc em 100% do público, e diagnóstico da própria gramática em `docs/DIAGNOSTICS.md` (0 erros, 0 avisos). Módulos removidos na reescrita de 2026-08 (`html/`, plugins, `capture-manager/`, `value-cell/`, `variant-cell/`, `natives/validation/`, `spy/`, `path-map/`, proxy reativo) continuam fora — não trazer de volta especulativamente.

---

## Estrutura de módulos

Uma pasta por módulo (`model.ts`/`utils.ts`/`types.ts`/`declarations.ts`), testes em `src/.test/<mesmo caminho>`.

```
src/
  reactive-node/      — núcleo reativo: signal/computed (fachadas) + ReactiveNode (@internal). Alias `@tsr-node/*`
  composables/        — fábricas sobre o núcleo: field, variant, selection, activeIndex, toggle, bitFlag, ticker, task,
                        sort, debouncedValue, readonlyValue, uiInteraction, writable
  headless/           — controles de UI sem DOM (ver seção "Headless"): control, list-control, collection, navigation,
                        checkbox, switch, disclosure, slider, pagination, text-field, listbox, select, radio-group, tabs,
                        dialog, popover, menu, combobox, position, layer, definition, form
  theme/              — Theme, palette/, factory/, role/, style/, color/, adjustment/
  mask/               — Mask v2 (engine/, formatter/, checks/, number/, date/, token/, compiled-pattern/)
  plain/ calendar/    — PlainDate/PlainTime/Duration (vocabulário do Temporal) e grade de mês
  motion/ geometry/ noise/ — easing, Spring, Tween; PathBuilder (SVG/Path2D); ValueNoise
  language/ parser/ aho-corasick/ — motor de gramática + TypescriptLang, parser de escopos, busca multi-padrão
  natives/            — utilitários de tipos nativos (StringUtils, ObjectUtils, FunctionUtils, MathUtils, ...)
  decimal/ random/ id/ result/ checksum/ cache/ chunk/ matrix/ priority-queue/ semaphore/ mutex/ service/
  state/ (keyboard, mouse) · stopwatch/ · subscription/ · value-history/ · locale/ · global/ · time/ (legado)
  globals.ts          — extensões de prototype nativo (`declare global` + GlobalUtils.register), só via `@lotexiu/typescript/globals`
  entries/            — GERADO: recortes do index para os subcaminhos (`package.json#lotexiuEntries`)
  .scripts/doc/       — extrator, gerador de index e de docs (type-checked junto com src)
  .test/              — testes (vitest)
```

---

## Comandos

```bash
pnpm build          # clean + docs:check + vite build → dist/ (um arquivo por módulo, ESM + CJS + .d.ts)
pnpm test           # vitest run
pnpm docs:ast       # gera src/index.ts, docs/api/, docs/COVERAGE.md e docs/DIAGNOSTICS.md
pnpm docs:check     # idem, e falha se a gramática não entender algum trecho (usado no build)
pnpm docs:strict    # idem, e falha também se algo público ficar sem JSDoc (para CI)
```

Scripts de documentação ficam em `src/.scripts/doc/` e **são** type-checked pelo `tsc -p tsconfig.json`. Não há compiler API do TypeScript em lugar nenhum. Versionamento é manual (`docs/guide/release.md`).

---

**Efeito colateral no import é proibido fora de `globals.ts`.** `package.json#sideEffects` só lista ele; é isso que deixa `import { signal } from '@lotexiu/typescript'` enxuto. Um registro em nível de módulo em outro arquivo seria descartado pelo bundler de quem consome.

---

## Aliases de import

| Alias | Target |
|---|---|
| `@ts/*` | `src/*` |
| `@tsn/*` | `src/natives/*` |
| `@tsn-string/*` | `src/natives/string/*` |
| `@tsn-object/*` | `src/natives/object/*` |
| `@tsn-function/*` | `src/natives/function/*` |
| `@tsn-regex/*` | `src/natives/regex/*` |
| `@tsn-math/*`, `@tsn-number/*` | `src/natives/<name>/*` (parcial) |

Sempre importar via alias ao cruzar boundaries de `src/natives/<x>/`. Dentro de um mesmo diretório de módulo, imports relativos são o padrão.

---

## Convenção de arquivos por módulo

| Arquivo | Papel |
|---|---|
| `types.ts` | Exports de tipo puro (prefixo `T`). Sem código runtime. |
| `types.native.ts` | Re-derivações de builtins TS — só em `natives/object` |
| `implementations.ts` | A lógica real. Classe `_Foo` com `static` methods, tagged `@internal` — **modo antigo**, ver nota abaixo |
| `utils.ts` | Classe `FooUtils` de statics. **Modo novo (preferir):** a lógica direto aqui, sem `_Foo` nem `implementations.ts`. Modo antigo: só o wrapper público que delega para `_Foo`. |
| `model.ts` / `declarations.ts` | Classes com estado, singletons, constantes |

**Regra do split `_Foo`/`FooUtils`:** aplica-se a **classes de utilitários estáticos** (sem `new`, só static methods). **Não** aplica-se a **classes instanciáveis com estado** (`ValueHistory`, `Item`, `KeyboardState`, `MouseState`) — essas são exportadas diretamente. Ao adicionar um módulo novo: "é um namespace de static methods ou uma coisa instanciável com estado próprio?"

**Atualização 2026-08-27 — o split `_Foo` + `FooUtils` está sendo aposentado para módulos novos.** O autor considera `_Foo` redundante: um único `utils.ts` com `class FooUtils { static ... }` (statics diretos, chamadas entre irmãos sempre via `FooUtils.x` nunca `this`, superfície controlada por `@internal`/JSDoc) substitui `implementations.ts` + `utils.ts`. Free functions exportadas soltas também saem — vira tudo static da classe, um único export. Primeiro exemplo: `src/language/utils.ts` (`LanguageUtils`) — o exemplo original, `src/ast/grammar/utils.ts` (`GrammarUtils`), foi removido em 2026-09-14 junto com o motor antigo (`src/ast/grammar/` + `src/lexer/`, superados por `src/language/`). Módulos antigos com `implementations.ts` separado são drift pré-existente, não migrar especulativamente. (O basename fica `utils` no plural — cogitou-se `util` singular e desistiu-se.)

**Caso cinzento a observar: `Mask`.** Depois da reescrita em `mask/model.ts`, `Mask` é totalmente static (sem `new Mask()`, cache + `signal<Map>` de regras como estado de classe) mas não segue nem `_Foo`/`FooUtils` nem o padrão de instanciável-com-estado — é exportada direto como `Mask` (igual `model.ts`/`declarations.ts` da tabela acima: "singleton"). Não é necessariamente um erro, mas é uma terceira forma que a regra atual não cobre explicitamente — vale perguntar ao autor se isso deveria virar uma terceira categoria nomeada, em vez de inventar por conta própria.

**O projeto está em migração:** classes `_Foo` que ainda são object literals estão sendo convertidas para `class _Foo { static ... }`. Ao encontrar um `_Foo` que ainda é object literal, é essa migração em andamento, não uma convenção diferente.

---

## Convenções de nomenclatura

- Tipos/interfaces sempre prefixados com `T` (ex: `TMaskCompiled`, `TPlugin<T>`)
- Classes internas: `_Foo` + tag `@internal`
- Wrappers públicos: `FooUtils`
- Singletons de manager: camelCase (`keyboardManager`, `mouseManager`, `hotkey`)

---

## Módulos reativos

Reescritos em 2026-09-24 (branch `clean-code`): `Model`/`Computed`/`SubscriptionController` saíram (cópias em `.old/`), tudo passou a ser construído sobre `src/signal/`. Modelo push-pull com versões, o mesmo do Angular (`@angular/core/primitives/signals`), com diferenças medidas — ver "Decisões de performance do núcleo reativo" abaixo.

> **Nomes atuais (2026-11):** `derived` virou `computed`, `src/signal/` virou `src/reactive-node/` (`signal/model.ts`, `computed/model.ts`), tipos `Signal<T>`/`Computed<T>`/`TReactive<T>`; `field`/`variant` moram em `src/composables/`. O comportamento descrito abaixo continua valendo.

### `signal(initial, equal?)` / `derived(compute, equal?)` — `src/signal/model.ts`
- **Instância é uma função**: `s()` lê. Não existe `.value` (decisão do autor: uma forma só). Métodos são propriedades da função: signal tem `set`/`update`/`notify`/`subscribe`/`dispose`; derived tem `subscribe`/`dispose`. Tipos: `TSignal<T>`, `TDerived<T>`, `TReadable<T>` (o que os dois têm em comum) em `src/signal/types.ts`.
- **Dependências automáticas**: ler um signal/derived dentro do `compute` de um derived registra a dependência (`activeConsumer`). Não existe mais lista manual de dependências (`Computed.setDependencies`, parâmetro `dependencies` de `field`) — quem precisava ler algo só para registrar dependência lê explicitamente (ex.: `Parser._root` lê `configVersion()`).
- **`derived.subscribe(fn)`** recebe o **valor** e só é chamado quando ele **muda de fato** (recalcula na hora para comparar). Diferente do `Computed` antigo, que avisava a cada mudança de dependência, mesmo sem mudar o valor, passando a si mesmo. Listeners rodam depois que a propagação termina (ou no fim do `Signal.batch` mais externo); um listener com erro não impede os outros.
- **Escrever (`set`/`update`/`notify`) durante o `compute` de um derived lança erro** (`SIGNAL_LOCALES.writeInDerived`), como o Angular. Efeito colateral vai em `subscribe`. Escape: `Signal.untracked(() => s.set(x))`.
- `Signal.batch(fn)`, `Signal.untracked(fn)` (ou `Signal.untracked(s)` direto), `x instanceof Signal`/`Derived`.
- Métodos da fachada usam `this` (como métodos de classe) — `const { set } = s` não funciona. `field` usa closures de propósito (extraível).

### `effect(body)` — `src/reactive-node/effect/model.ts`
Nó com as flags `EFFECT`/`DISPOSED` que se observa sozinho; roda na criação e na mesma fila dos listeners (depois do `batch`). É o único nó em que escrever durante a execução é permitido. Devolver função = limpeza. Mais de `EFFECT_RUN_LIMIT` execuções numa atualização lança `effectLoop`.

### `Subscription<T>` — `src/subscription/model.ts`
Emissor de eventos **sem valor guardado** (`subscribe`/`notify`/`dispose`, tudo público). Para estado, usar `signal`. Listeners guardados por `ListenerUtils` (sem `Set`: `undefined` / a função / array copy-on-write) — o mesmo armazenamento do `ReactiveNode`.

### `field(source, get, set)` / `readField(source, get)`
Derived sobre parte de um signal; `field` escreve de volta mutando a fonte no lugar + `source.notify()`.

### `Variant<K,V>`
Classe: `key()`/`value()` (leituras reativas), `set(key)`, `prevKey`/`prevValue` (não reativos), `subscribe(fn)` (valor). `prevValue` saiu do núcleo e vive só aqui.

### `readonlyValue(compute)` — closure, por decisão do autor (2026-11-17)
Não é reativo (calcula uma vez e guarda). Uma medição de 2026-09-24 mostrou a versão em classe menor e mais rápida (104 vs 168 bytes, leitura 2x), mas o autor preferiu manter a closure pela consistência com os outros composables; a diferença só pesa em milhões de instâncias.

`ValueCell<T>` e `VariantCell<TName, TValue>` **não existem mais** — removidos junto com o sistema de plugins (`html/plugins/`) que era o único consumidor de `ValueCell`; `VariantCell` (o padrão "nome ativo + valor derivado cacheado, dois eixos independentes") não tem substituto direto hoje — `Theme` (`src/theme/model.ts`) usa dois signals simples (`mode`, `style`) em vez disso. Se o padrão de dois eixos independentes for necessário de novo, ele precisa ser reconstruído, não presumido presente.

### Decisões de performance do núcleo reativo (medidas em 2026-09-24, não refazer sem motivo novo)
- **Fachada = closure `() => node.read()` + métodos como propriedades próprias.** Testado contra: classe com `Object.setPrototypeOf` numa função (~10x mais caro de criar), `.value` como getter via `defineProperty` (mesmo custo), `bind` com prototype herdado (3x mais lento de criar, leitura 4.7x mais lenta) e `bind` puro sem métodos, estilo alien-signals (cria 2.5x mais rápido, mas **leitura 2.7x mais lenta** — leitura é o caminho quente, criação acontece uma vez).
- **Grafo em `ReactiveNode`, uma classe só para fonte e derivado** (formato único → acessos monomórficos). Estado de objeto-função é ~1.7x mais lento de escrever que de instância comum, por isso nada do grafo fica na fachada.
- **Booleanos do nó = bits em `#flags`** (`NODE_FLAGS` em `signal/declarations.ts`).
- **Dedup de leitura repetida** (`a() + b() + a()` cria 2 links, não 3) via `#runId`/`#trackedInRun`: −35% de memória nesse caso, ~5% mais lento numa cadeia não viva (a checagem roda em toda leitura rastreada).
- **Juntar `#recompute` dentro de `#refresh` para economizar quadro de pilha não aumentou a profundidade máxima** (5500 nos dois casos — o quadro que sobra fica maior). Por isso ficaram separados.
- **Profundidade:** a 1ª leitura de uma cadeia não viva recursa um nível de pilha por derived (limite ~5500 no Node). Inerente a qualquer modelo pull preguiçoso (Angular tem o mesmo) — o cálculo de um nível chama o anterior. A propagação (push) é iterativa e não tem esse limite.
- Benchmarks, fuzz com oráculo e casos de borda usados nessa rodada ficaram em `.tmp/` (fora do git, pode ter sido apagado).

---

## Filosofia de performance reativa — mutar in-place, notificar manualmente

Esta lib **não é obrigada a reproduzir a convenção de update imutável do React/Angular**. `signal.notify()` existe especificamente para que um consumidor possa mutar o objeto que um signal já guarda in-place e avisar diretamente, sem clonar para um novo objeto só para passar no `Object.is` do `set()`.

```ts
// preferir:
this.buttons().add(button)
this.buttons.notify()

// evitar (aloca objeto novo em cada chamada sem benefício):
this.buttons.set(new Set([...this.buttons(), button]))
```

**Exceção real:** ao bridgear para algo que gatea re-renders em identidade de referência (ex: `useSyncExternalStore` do React), produzir referência nova **naquele boundary específico**, não mudando como a lib atualiza seu estado interno.

---

## `_String` — utilitário de string nativo

### Regras críticas de Unicode

| Tipo | Exemplo | `.length` |
|---|---|---|
| ASCII / BMP | `a`, `é`, `中` | 1 |
| Surrogate pairs | `😀`, `𝄞` | 2 |
| ZWJ sequences | `👨‍👩‍👧` | 8 |
| Variation selectors | `❤️` | 3 |
| Bandeiras | `🇧🇷` | 4 |

### Estratégia híbrida de performance

A detecção de astral chars não vive mais em `_String` — foi centralizada em `_Regex.hasAstralChar()` (`src/natives/regex/`), reusada tanto por `_String` quanto por `Mask`:

```ts
// natives/regex/declarations.ts
UNICODE: { HIGH_SURROGATE: '[\\uD800-\\uDBFF]' } // só high surrogate — se tem um, é astral

// natives/regex/implementations.ts
static hasAstralChar(value: string): boolean { return _Regex.highSurrogateRegex.test(value) }

// natives/string/implementations.ts
private static readonly SEGMENTER = new Intl.Segmenter(); // instância estática única
```

- Sem astral chars (`!_Regex.hasAstralChar(str)`) → caminho rápido com indexação direta (~200x mais rápido que Segmenter em ASCII)
- Com astral chars → `SEGMENTER.segment(str)` para iterar por grafemas
- `forEach(str, callback)` chama `callback(char, index, size)` — `size` é a largura do grafema em code units (1 BMP, 2+ surrogate pair/ZWJ). `onChar(chars)` retorna uma função `(str, callback)` com `callback(index, size)` na mesma lógica — ver `TStrForEeachCallback`/`TStrOnCharCallback` em `types.ts`

### Métodos intencionalmente de baixo nível (code units UTF-16)
`charCodeArray`, `lookupArray`, `lookupArray128` — **não alterar para grafemas**, são de baixo nível por design. Documentar com `@internal` ou JSDoc indicando que operam em UTF-16 code units.

### Bug de flag `u` corrigido (2026-08-11)
Regexes com `\p{...}` (property escapes) sem flag `u`/`v` silenciosamente não funcionam — `\p{L}` sem `u` é parseado como literais `p{L}`. Predicados de caractere (`isLetter`, `isLowerCase`, `isUpperCase`, etc.) têm parâmetro `extended: boolean = false`: `false` usa ASCII/charCodeAt (rápido), `true` usa `\p{...}` com flag `u` (opt-in).

### Bug de `this` em chamadas entre static methods (2026-07-17)
Static methods que chamam um sibling via `this.outroMetodo()` em vez de `ClassName.outroMetodo()` quebram quando o método é extraído como referência bare. **Sempre usar o nome explícito da classe em chamadas internas**, nunca `this`. Afetou `_String`, `_Object`, `_Function`.

---

## `Mask` — máscara de string

### Regras padrão

| Token | Aceita |
|---|---|
| `0` | dígitos básicos |
| `A` | dígitos + letras |
| `W` | letras |
| `U` | maiúsculas |
| `L` | minúsculas |
| `S` | símbolos |
| `C` | moeda |
| `E` | emojis |
| `X` | qualquer char |

Quantificadores: `0{3}`, `0{1,3}`, `0{1,}` ou `0*`, `0?`
Alternativas: `||` (ex: `(00) 00000-0000||(00) 0000-0000`)

### API atual — `Mask` é uma classe totalmente static (sem `new Mask()`)
`Mask.apply(value, mask)`, `Mask.unapply(value, mask)`, `Mask.valid(value, mask)` — todos static, chamados direto na classe. Não existe `MaskUtils` no módulo ativo hoje (ver nota sobre `.old-mask/` abaixo).

Gerenciamento de regras (também static): `Mask.setRule(key, rule)` (substitui o antigo `setToken`), `Mask.resetRulesToDefault()`, `Mask.clearRules()`. `Mask.rules` é um `derived` com os valores registrados (array), `Mask.ruleKeys` um `derived` com as chaves — ambos recomputam quando o `signal<Map>` interno de regras muda; mudar regras invalida o cache de patterns compilados automaticamente (`Mask._rules.subscribe(() => Mask.cache.clear())`).

### Tokens compilados (`src/mask/token/`)
Um pattern (`mask.split('||')`) compila para uma lista de `TMaskToken` (literal) / `TMaskRuleToken` (regra, com `min`/`max`/`test: RegExp` pré-compilado) — classes reais em `token/model.ts`, não mais a union discriminada `{type: 'mask'|'rule', ...}` de antes. Distinguir com `instanceof`, não `.type`. `TMaskCompiledPattern` guarda `tokens` (ambos) e `ruleTokens` (só as regras, pré-filtrado, usado por `unapply`).

### Surrogate pairs
- `apply` — caminho rápido para strings sem astral chars; com astral chars, monta os tokens sobre `[...raw]` (array de code points) em vez de indexar a string crua
- `valid` — detecta astral chars via `_Regex.hasAstralChar` e avança por `codePointAt`/`String.fromCodePoint` em vez de `value[index]` cego quando precisa
- `unapply` — `for...of` correto para code points

### `caretPositionAfterFormat` — agora é `MaskFormatter.caret(typedText, typedCaret, nextText?)` (2026-10-28)
Função pura: o cursor segue os caracteres **de dado**, não os literais (da direita para a esquerda, conta a partir do fim). A ligação com o `<input>` (evento, IME, colar) é de um adaptador — ver `docs/study/09-gap-analysis.md`. Abaixo, o histórico da versão antiga:

### (histórico) `caretPositionAfterFormat` — não existe no módulo ativo
Vivia em `MaskUtils.caretPositionAfterFormat(previousDisplay, previousCaret, nextDisplay, mask)`: contava chars "raw" antes do caret no texto antigo e achava onde esse count era atingido no novo texto (parte DOM ficava no consumidor). Essa implementação só existe hoje em `src/.old-mask/` (arquivado, fora do build — ver "Estrutura de módulos"). Se o comportamento ainda for necessário, precisa ser reportado para o novo `Mask` — não assumir que já foi.

---

## `Parser` — parser de escopos

Parser genérico e configurável. **Não** é um parser de linguagem específica — reconhece apenas delimitadores (gates) e constrói uma árvore de escopos. Semântica fica a cargo de quem usa.

### `ParserGate`
- `open`/`close` — strings de 1 ou mais chars
- `opaque` — conteúdo interno ignorado (strings, comentários)
- `symmetric` — `open === close`

### Performance atual
- Lookup via `Uint8Array[128]` — early exit para ~94% dos chars
- `multiCharGates` separado para gates de 2+ chars

### Refatoração planejada
Ver `PROMPT-parser-refactor.md` para o prompt completo. Resumo:
- `_changed`/`_processed` manual → `signal<string>` + `derived<ParserRoot>` (**feito** em 2026-09-24: `text` é signal, `root` é derived)
- `ParserRoot.text: signal<string>` como fonte única da verdade (flyweight)
- `ParserNode.content` e `ParserGap.text` — extraídos lazy (hoje via `ReadonlyValue`)
- Adicionar `ParserGap` para intervalos entre nós
- `children` (typo `childrens` corrigido), `unclosed: boolean` explícito
- `closeOf` — remover (nunca lido)
- Referência ao `Parser` inteiro em `ParserNode` → apenas `ParserRoot`

---

## `src/language/` + `TypescriptLang` (`src/language/declarations/programing/typescript/`)

`src/language/` é o motor de gramática declarativo da lib — substituiu por completo o motor antigo (`src/ast/grammar/` + `src/lexer/`, removidos em 2026-09-14 junto com a conclusão do `TypescriptLang`: lexer e gramática separados viraram uma única `TLanguageSpec`). Uma `TLanguageSpec` só declara `scope`/`delimited`/`charClass`/`literal`/`grammar`, e `Language.define(spec).parse(source)`/`.analyze(source)` fazem tudo (tokeniza + roda a gramática). Combinadores em `G` (`src/language/grammar.ts`): `tok`/`val`/`seq`/`choice`/`many`/`opt`/`sepBy`/`field`/`ref`/`node` básicos, mais `into` (desce num escopo aninhado do `Parser` — aceita nome de regra registrada **ou** uma regra inline, `G.into("paren", G.sepBy(item, val(",")))`), `placeholder` (casa o escopo sem descer), `build` (constrói `AstNode` de baixo nível fora do fluxo normal), `binary` (cadeia binária esquerda-associativa achatada — 1 nó por nível, não 1 por operador) e `chain` (encadeamento postfix tipo `a.b().c` — cada `step` recebe o nó já construído e decide como envolvê-lo).

`TypescriptLang` (`src/ast/ts/declarations.ts` + `grammar-shared.ts`/`grammar-type.ts`/`grammar-expr.ts`/`grammar-stmt.ts`/`grammar-decl.ts`) é uma espec real de TypeScript sobre esse motor — não mais só "declaração top-level + `declTail` que pula o corpo" (isso foi a v1; virou uma reescrita completa em 2026-09-14): tipos (union/intersection/generics/mapped/condicional/tupla/função), expressões (precedência completa, arrow functions, template literals, optional chaining, generics em chamada), statements (`if`/`for`/`for-in`/`for-of`/`while`/`switch`/`try`), declarações com corpo real (classe com membros/decorators/heritage, interface, enum, namespace, `import`/`export` em todas as formas comuns). Cada `grammar-*.ts` só referencia as outras por nome (`G.ref`), nunca importa o objeto — sem risco de ciclo de import. `scripts/doc/extract.ts` (usado por `pnpm docs:ast`) consome essa gramática real: toda declaração de topo é `AstNode.kind === "Declaration"` com campo `kind` (a keyword) e `name` (ou `declarators` pra `const`/`let`/`var`, com `BindingName` podendo ser `ObjectPattern`/`ArrayPattern` — `collectBindingNames` em `extract.ts` desce recursivamente). Smoke test (não vitest, ver nota de testes no topo do arquivo): `src/.test/typescript-lang.ts`, rodável direto via `tsx`.

**Limitações aceitas de propósito** (documentadas também no JSDoc de `declarations.ts`): sem regex literal (`/…/` ambíguo com divisão sem lookback no `Parser` atual — use `new RegExp('...')`), sem JSX, e ASI só em `return`/`break`/`continue`. Desde 2026-11-17 `>>`/`>>>`/`>=`/`>>=` funcionam (tokens colados, `G.adjacent`) e palavras contextuais (`type`, `get`, `set`, `of`, `out`...) valem como nome — ver "Rodada 2026-11-17 (2ª parte)". O smoke test `src/.test/typescript-lang.ts` deu lugar a `src/.test/language/typescript.test.ts`.

---

## `src/language/` — ideias de evolução (backlog, não implementar sem pedir)

Registrado em 2026-08-31 (então sobre o motor antigo `src/lexer/`+`src/ast/grammar/`; atualizado em 2026-09-14 pros caminhos de `src/language/`, que o substituiu por completo — as duas ideias abaixo continuam válidas porque o comportamento subjacente não mudou na reescrita). **Não implementar nada disso especulativamente** (mesma regra de "Decisões técnicas") — só serve pra não perder a ideia.

- **Toggle explícito pra incluir `"unknown"` no trivia.** Hoje `"unknown"` é o fallback hardcoded de `LanguageUtils.#scanGap` (`src/language/utils.ts`) pra qualquer char sem `charClass`/`literal` que bata — não é uma trivia registrada, então nunca é filtrado por `keepTrivia`. Ideia: um jeito explícito de opt-in pra tratar `"unknown"` como trivia sem precisar registrar uma `charClass` fake — junto com reservar `"unknown"` como nome proibido em `charClass`/`literal`/`delimited` (erro se uma `TLanguageSpec` tentar usar esse nome), pra não colidir com o fallback do próprio motor. Motivação: tratar todo `"unknown"` como trivia é útil às vezes, mas perigoso por padrão — ele agrupa qualquer conteúdo real ainda não classificado, não só formatação; descartar do stream sem querer pode criar falsa adjacência entre tokens que na verdade estão longe um do outro no source.
- **Expor `ctx.furthest` no retorno de `Language.parse`/`analyze`.** Já é rastreado internamente (`TLangCtx.furthest`, atualizado em `G`'s `#fail`, `src/language/grammar.ts` — posição de token mais distante em que algum matcher falhou) mas não é exposto pra fora — `parse`/`analyze` (`src/language/model.ts`) só devolvem `AstRoot`/`TAnalysis` sem esse dado. É a base natural pra diagnóstico de erro sintático estilo "unexpected token at position N". Cobriria só erro *sintático* — erro semântico exigiria um type checker em cima da AST, escopo bem maior.

---

## Build e geração de código (ler antes de adicionar arquivos)

**`src/index.ts` é código gerado, não escrito à mão.** Nunca editar manualmente — qualquer mudança é sobrescrita no próximo build.

- Adicionar módulo = criar arquivo(s) em `src/`, exportar símbolos normalmente, rebuild — sem wiring manual
- `@required` (comentário standalone, não JSDoc) — força import por side-effect no entry gerado (usado por `src/declarations.ts`)
- `@internal` — exclui do `src/index.ts`

### Arquitetura dos scripts (pós-remoção do analyzer, 2026-08)

Tudo roda sobre `src/language` (`TypescriptLang`, `src/ast/ts/`) + `src/ast/node` — zero compiler API do TS.

- `scripts/doc/extract.ts` — `extractSource`/`extractFile`/`walkSourceFiles`: extração puramente sintática de um `.ts` (declarações top-level, `export { }`, `declare global`, `@required`)
- `scripts/doc/index-gen.ts` — `buildIndex`/`writeIndex`: gera `src/index.ts`. Rodável direto (`tsx scripts/doc/index-gen.ts`)
- `scripts/doc/generate.ts` — `pnpm docs:ast` → `docs/api/`, `docs/COVERAGE.md`, `docs/DIAGNOSTICS.md` (hoje em `src/.scripts/doc/`)
- `scripts/doc/tsconfig-alias.ts` — lê `paths` do `tsconfig.json` → alias de Vite/Vitest (substituiu `AnalyzerProject.resolvedAlias()`)
- `scripts/vite-plugin.ts` — `indexGenPlugin`: no `buildStart` roda `scripts/doc/index-gen.ts` num processo `tsx` separado (o loader de config do Vite não resolve os aliases `@ts/*`) + chokidar em `src/` pra pegar arquivo novo no watch

### Armadilhas do watcher (chokidar)
- **chokidar v4 removeu suporte a globs** — passar `src/**/*.ts` silenciosamente não observa nada. Observar o diretório e filtrar por extensão no handler
- **`writeFile` incondicional = loop infinito** — `src/index.ts` é o entry point, está no graph do Rollup. Escrever byte-identico bumpa o mtime e re-trigga o build infinitamente. `scripts/doc/write-if-changed.ts` pula a escrita quando o conteúdo não mudou — não remover esse check

---

## Geração de documentação

`pnpm docs:ast` gera `docs/api/<pasta de src>.md` (assinaturas recortadas da fonte, membros públicos, herança, JSDoc) + `docs/api/README.md` (índice) + `docs/api/globals.md` (extensões de prototype) + `docs/COVERAGE.md`. Público = exportado e sem `@internal`. **JSDoc só no que é público** (decisão do autor, 2026-11-17): resumo, `@param`, `@returns`, `@example`, `@deprecated`; nada de comentário em código interno.

---

## Sistema de plugins — REMOVIDO (`src/html/plugins/` não existe mais)

Existiu um sistema de plugins agnósticos de framework (`MaskPlugin`, `NumberPlugin`, `AsyncCheckPlugin`, e um `ValidationPlugin` já removido antes disso) inteiro descrito aqui — `html/` foi removido por completo na reescrita da branch `clean-code` (junto com `capture-manager/`, `value-cell/`, `natives/validation/`; ver "Branch `clean-code`" no topo do arquivo). O raciocínio de design original (adapter vs. logic plugin, type vs. modifier plugin, plugins nunca referenciam plugins-siblings, validação não é plugin) pode ainda ser válido **se** o sistema for reconstruído — mas não há código nenhum disso ativo hoje. Não presumir que `MaskPlugin`/`ValueCell`/etc. existem sem checar.

---

## Extensão de prototypes nativos

Padrão em `src/declarations.ts` + `src/global/`:
1. `src/<type>/types.ts` declara o tipo da função
2. `src/natives/<type>/implementations.ts` implementa a lógica
3. `src/declarations.ts` tem `declare global { interface Foo { ... } }` + chama `_Global.register(Foo, { methodName: _Fn.methodName.thisAsParameter() })`
4. `_Global.register` faz o `Object.defineProperty` no prototype

Se adicionar extensão nova: seguir os quatro passos — `declare global` sem `_Global.register` (ou vice-versa) compila mas não funciona em runtime.

---

## Reactive proxy — REMOVIDO (`src/natives/object/proxy/` não existe mais)

Existiu um `Proxy` reativo (`proxyHandler`/`deleteProxy`, com callbacks `onChanges`/`onSet`/`onGet`) descrito aqui em detalhe, incluindo dois bugs corrigidos no rebuild de 2026-07-17 (cache de nested proxy desatualizado em reassignment; `allProxy: true` não cascateando). O módulo inteiro foi removido na reescrita da branch `clean-code` — zero referências restantes em `src/`. Não presumir que existe sem checar.

---

## Temas e paletas de cor

- **`colorjs.io`** — única dependência de runtime (confirmado em `package.json`, `^0.6.1`). Justificada pela complexidade real: conversões entre espaços de cor (`oklch`, `lab`, `display-p3`), gamut mapping, variation selectors, formatos múltiplos. Mantida por Lea Verou (W3C CSS WG). Isolar atrás de adapter se possível
- **`src/theme/palette/`** — não é mais uma função `buildTonalPalette`. Hoje é uma classe abstrata `Palette` com subclasses `CustomPalette` (mapa de tons a partir de uma seed) e `TonalPalette<T>` — a derivação de tom é reativa de verdade (`seed: TSignal<T>` + cache de tons como `derived` da seed — ler `palette.get(tom)` dentro de um derived registra a dependência), não um rebuild imperativo. `TONE_STOPS` em `declarations.ts`; `PALETTES` (instâncias prontas) em `presets.ts` — separados em 2026-09-24 porque `declarations.ts` importava `model.ts` e vice-versa (import circular que quebrava quando `model.ts` carregava primeiro)
- **Papéis (2026-10-29, decisão do autor):** quem decide **tons e quais cores um componente precisa é o estilo/desenvolvedor, nunca a lib** — a lib não atribui significado a nenhum nome de papel ou de paleta (antes, o slot literalmente chamado `'neutral'` ganhava `NEUTRAL_SCHEME`; isso saiu, junto com `ACCENT_SCHEME`/`TRoleScheme`/`TRoleSpec`/`TRoles`). `src/theme/role/` (`RoleUtils.resolve`) avalia `TRoleRules` — `{ palette, tone (número | {dark, light} | ({mode, contrast}) => número), on?, min? }` — **na ordem de declaração** (`on` precisa apontar para um papel declarado antes; erro `LocaleError` caso contrário) e mede cada par `on`/`min` com uma métrica plugável (`TContrastMetric`: `'WCAG21'` | `'APCA'` | função; `min` está na unidade da métrica). Par reprovado vira **sugestão** (tom mais próximo que passa, senão o mais legível) em `checks`; `enforce` a aplica. **`PaletteFactory` (`src/theme/factory/`, 2026-10-29):** declara `seeds` (as entradas editáveis — uma cor, duas… — cada uma com `label` para a UI e `default`; aceita `Palette` ou só uma cor, que vira `TonalPalette`) e `palettes` (uma regra por id: `({ seeds }) => seeds.brand.derive(...)`). `build(valores?, overrides?)` roda as regras e devolve `{ id: Palette }` — o que `Theme.setPalettes`/`bindPalettes` recebem e, com as seeds padrão (`build()`), os padrões obrigatórios de um `ThemeStyle`; `overrides` troca à mão qualquer paleta gerada. É função pura, **não reativa** (chamar dentro de um `computed`); as regras só enxergam as seeds (não leem outras paletas geradas — simplificação deliberada; o antigo `rule-factory` do `master` tinha `get` e `suggest`, não portados). A UI lê `factory.seeds` em vez de assumir quantas cores existem. Seed ou override com id desconhecido → `LocaleError` e erro de compilador. Pedaços que ainda **não existem** e foram discutidos: componentes de verdade dentro do estilo (hoje `components` guarda o que o app quiser, tipado como `Record<string, any>`) e presets opcionais de regras. `Theme<S>` fica estreito demais para alternar entre estilos de papéis diferentes — tipar como `Theme<ThemeStyle>` nesse caso
- **`src/theme/style/`** — `ThemeStyle<N,P,R,C>` é **estático**: `{ name, palettes, roles, components, metric }`. **`palettes` = os ids de paleta que o estilo declara + uma paleta PADRÃO obrigatória para cada** (decisão do autor, 2026-10-29: o estilo manda — um pode usar 2 paletas, outro 3 ou 4; os papéis só podem citar ids declarados, checado no compilador quando os ids são literais e, no construtor, em tempo de execução → `LocaleError 'undeclaredPalette'`). O `Theme` guarda só as paletas **atribuídas** por id (`palettes`/`setPalettes`/`bindPalettes`); a paleta em uso de cada id é a atribuída, senão a padrão do estilo (`theme.activePalettes`). Por isso trocar para um estilo com mais ids nunca deixa um papel sem cor, e trocar de cor não recria o estilo. `setPalettes({ id: palette, … })` mescla por id, `undefined` volta ao padrão, recusa id que o estilo atual não declara, e a atribuição sobrevive à troca de estilo. O padrão obrigatório é uma solução **provisória** aceita pelo autor (alternativas discutidas: sortear entre paletas já criadas; `fallback` entre ids); a lista de paletas com nome que a UI mostra fica no app, não na lib. Também tem o tipo `SlotColor = {id, value: TReadable<Color>}`, hoje sem uso
- **`themeManager`** (`html/managers/theme/` — light/dark detect + persist + live system-preference tracking) **não existe mais** — removido junto com `html/`. `Theme` (`src/theme/model.ts`) não detecta o SO nem persiste o modo
- **`VariantCell` para style/theme como dois eixos independentes não existe mais** — ver nota em "Módulos reativos"

---

## Dependências

### Runtime
- `colorjs.io` — ver seção de temas

### DevDependencies — confiança alta (Microsoft/Vercel/comunidade)
`typescript`, `vite`, `vitest`, `prettier`, `turbo`, `@types/node`, `@microsoft/api-extractor`

### DevDependencies — avaliar/remover com o tempo
- `concurrently` — substituível por script próprio
- `chokidar` — avaliar `fs.watch` nativo (Node 22+)
- `tsx` — Node 22.6+ tem `--experimental-strip-types`
- `vite-plugin-dts` — avaliar substituição por `tsc` direto

---

## Plano de evolução

```
Auditoria dos módulos existentes (unicode, surrogate pairs)
        ↓
Refatoração do Parser (estrutura + reatividade via signal/derived)
        ↓
Lexer genérico (em cima do Parser)
        ↓
AST genérico mínimo
   ├── Interno: documentação, versionamento, geração de index.ts
   └── Exportado: parsers, DSLs, validadores customizados
        ↓
Publicação
        ↓
Possível reescrita de módulos de baixo nível em Rust/WASM
(distribuição multi-linguagem via runtime WASM)
```

**Por que Lexer/AST é bloqueante:** o compiler API do TypeScript é ~500ms para projetos pequenos, aloca objetos demais e tem API difícil. O AST próprio resolve geração de documentação, versionamento semântico por diff real e geração do `index.ts` de forma mais rápida e controlada.

**Atualização 2026-08:** a geração do `index.ts` **migrou para o AST próprio** (`scripts/doc/index-gen.ts` sobre `extract.ts`) e todo o código que dependia do compiler API foi **removido** — `scripts/analyzer/`, `scripts/tools/` inteiro (incl. o versionamento semântico por diff de API que chegou a existir sobre o `AnalyzerProject`) e o workflow `pr-analysis.yml`. `docs/EXTRACTED.md` era a única geração de doc (substituído por `docs/api/` em 2026-11-17). Versionamento voltou a ser manual. `Parser` refatorado / AST mais completo continuam não implementados.

---

## Critérios de qualidade

- **200+ linhas** → arquivo fazendo coisas demais, separar por responsabilidade
- **ms onde deveria ser µs** → abstração custando mais do que deveria, perfilar
- **API verbosa, limitada ou que exige conhecimento interno** → errado
- Os três puxam em direções opostas — equilíbrio é a meta

### Legibilidade para quem não acompanhou o código

O autor lê código de baixo nível devagar, não "de bater o olho" — otimizar para isso, não para
densidade. Duas regras concretas que caíram bem na reescrita do `aho-corasick` (2026-09-01):

- **Preferir várias funções pequenas de responsabilidade única a poucas funções grandes.** Uma
  função longa com 3 fases misturadas é mais difícil de acompanhar que 3 funções nomeadas
  chamadas em sequência, mesmo que o total de linhas cresça um pouco. Ex.: `compile()` virou
  `buildTrie` → `linkFailures` → `flatten`, cada uma isolada.
- **Sem número mágico solto.** Um literal no meio do código sem estar amarrado a um nome (ou, na
  falta disso, um comentário) que explique sua existência é confuso para quem não veio das
  versões anteriores — pode levar muito tempo pra entender por que aquele valor está ali.
  Extrair para constante nomeada. Ex.: o `128` do range ASCII virou `ASCII_ALPHABET_SIZE`.
- **Constantes e coisas estáticas vão preferencialmente em `declarations.ts`** do módulo — é a
  convenção do autor com arquivos desse nome. Marcar `@internal` se for detalhe de implementação
  que não deve vazar pro `src/index.ts` gerado.

- **Papel de cada arquivo (reforço, 2026-10-28):** `model.ts` = **só a classe** (e no máximo um tipo pequeno, de preferência em `types.ts`); nada de `const` nem função solta no topo. `declarations.ts` = constantes, enums, tabelas, regex compilado. `utils.ts` = **classe utilitária** com os auxiliares puros como `static` (o que era função solta no model vai para lá) e, se fizer sentido, propriedades `static readonly` que expõem constantes (`IdUtils.urlAlphabet`, `RegexUtils.patterns`) em vez de o consumidor importar o `declarations`. Cuidado com ciclo `model ↔ utils`: se o util precisa instanciar a classe (construtor privado), o método fica na classe; o `utils` só importa a classe como `import type`. Os composables (`signal`, `field`, `ticker`...) seguem o formato próprio de fábrica (`function x()` no `model.ts`) e não entram nesta regra.
- **Regex nunca é literal dentro de função, nem constante no topo de `utils.ts`/`model.ts`.** Um literal dentro de função é recriado a cada chamada. Regex reutilizável e genérico (UUID, só dígitos, zeros à esquerda...) vira *padrão em string* em `REGEX_PATTERNS` + regex compilado uma vez como `static readonly #x` em `RegexUtils` (com um método público). Regex específico de um módulo (formato ISO do `plain/`, texto decimal) fica compilado em constante no `declarations.ts` daquele módulo. Regex com flag `g`/`y` guarda `lastIndex` entre `test`/`exec`: só use `g` com `replace`. Não há compartilhamento entre threads a considerar (cada worker avalia o módulo e tem a sua cópia).

---

## Decisões técnicas — o que NÃO fazer

- **Não usar `str[i]` sem verificar surrogate pairs** em código que lida com texto de usuário
- **Não usar `split("")` ou `[...str]`** onde performance importa
- **Não chamar sibling static methods via `this`** — sempre usar `ClassName.method()`
- **Não usar `\p{...}` sem flag `u`/`v`** — silenciosamente não funciona
- **Não usar o compiler API do TypeScript** para análise de código nos scripts — agora é regra limpa: `scripts/analyzer/` e todo `scripts/tools/` que dependiam de `ts.Program` foram removidos (2026-08). O que sobrou (`scripts/doc/`) roda sobre `src/language` (`TypescriptLang`). Não reintroduzir `import ts from "typescript"` em script novo — se o AST próprio não dá conta, é sinal pra estender o AST, não pra voltar ao compiler API
- **Não copiar strings desnecessariamente** — padrão flyweight: guardar índices, extrair lazy
- **Não adicionar dependências de runtime** sem justificativa clara
- **Não escrever em signal dentro do `compute` de um derived** — lança erro de propósito (lazy = o efeito dependeria de quando alguém lê; o derived se dá por atualizado com valor inconsistente; listeners rodariam no meio do cálculo). Efeito colateral vai em `subscribe`
- **Não ressuscitar especulativamente** código removido intencionalmente (`isEmptyObj`, `ValidationPlugin`, etc.) — só se surgir necessidade concreta. E mesmo com necessidade concreta: checar primeiro se foi remoção definitiva ou "vai ser refeito diferente" (ver "⚠️ Este arquivo pode estar desatualizado" no topo) — trazer de volta na forma antiga quando o autor já queria uma forma nova é tão errado quanto ressuscitar sem necessidade nenhuma
- **Não deixar API pública sem JSDoc** (a estratégia foi definida em 2026-11-17: só no público) — `pnpm docs:strict` acusa
- **Não manter estado eager em field initializer/constructor** em managers que rodam sob Node em testes — manter lazy no primeiro acesso (`matchMedia`, `localStorage`, `document`)
- **Não fundir `Parser` e `Lexer` num autômato/scan único perseguindo performance** — testado de verdade (branch `clean-code`, 2026-08-26): um protótipo `Scanner` com um `AhoCorasick` só (padrões de gate + padrões de token juntos, 1 scan sobre o texto inteiro) saiu no empate com a composição atual `Lexer` (que usa `Parser` internamente + um segundo `AhoCorasick` só sobre os gaps) — e até um pouco pior no texto grande (500K chars: 34.4ms fundido vs 33.7ms composto). Razão: a composição atual já pula o interior de string/comentário inteiro na passada de literais (`Parser` devolve isso como gap excluído); o autômato fundido precisa transicionar por *todo* char do texto, inclusive dentro de delimitadores (só descarta o match ali, não evita o lookup na tabela `goto`). Ou seja, "1 passada com autômato maior" perde exatamente o que "2 passadas com autômatos menores, uma pulando region conhecida" ganha. Resultado idêntico byte-a-byte confirmado antes de descartar (não foi só benchmark, foi corretude + benchmark). Não tentar de novo sem um motivo novo que mude essa equação (ex: gaps ficarem raros/pequenos no uso real).

---

## Bugs notáveis corrigidos — histórico

| Data | Bug | Impacto |
|---|---|---|
| 2026-07-17 | `this.sibling()` em static methods | Quebrava API pública ao extrair métodos como referência |
| 2026-07-17 | `debounce()` usava `Timeout.refresh()` (Node-only) | Quebrava no browser |
| 2026-07-17 | `step()` off-by-one | Disparava com `amount+1` calls em vez de `amount` |
| 2026-07-18 | Cache de nested proxy desatualizado | Proxy wrappava objeto errado após reassignment |
| 2026-07-19 | `writeFile` incondicional = loop de rebuild infinito | Build travava em watch mode |
| 2026-07-19 | chokidar v4 sem suporte a globs | Novos arquivos não eram detectados |
| 2026-07-21 | Traversal do analyzer descendo em corpos de função | ~170 entradas espúrias em docs |
| 2026-08-11 | `\p{...}` sem flag `u` | Predicados de caractere sempre retornavam errado |
| 2026-08-23 | `dist/index.d.ts` nunca bundled | Tipos degradavam para `any` em consumidores |
| 2026-08-23 | `process.cwd()` em module scope em `ts-ast/model.ts` | Crash em qualquer browser (ReferenceError) |
| 2026-08-25 | `_String.capitalize` usava `charAt(0)`/`toUpperCase()` direto | Quebrava quando o primeiro char era um surrogate pair (astral) — corrigido para `codePointAt`/`String.fromCodePoint` |
| 2026-08-25 | `_String.charCodeArray` retornava `.toString(16)` (hex) | Nome do método promete code unit numérico; consumidor que esperava número quebrava. Corrigido para retornar o `charCodeAt` puro |
| 2026-09-24 | `TonalPalette.get` só limpava o cache ao pedir um tom novo | Depois de trocar a `seed`, tons já pedidos voltavam com a cor antiga — cache virou `derived` da seed |
| 2026-09-24 | `Time.calendarDays`: `for (i < 42 - calendarDays.length)` reavaliado enquanto o array crescia | Grade do calendário com menos de 42 células — virou `CALENDAR_CELLS` calculado uma vez |
| 2026-09-24 | `Time.getTime`/`toString`/... eram `bind` na data inicial | Com `new Time(data)`, devolviam a data padrão (agora) em vez da passada — viraram métodos que leem a data atual |
| 2026-09-24 | `import { read } from "fs"` sem uso em `theme/palette/model.ts` | Módulo Node-only numa lib que roda em browser — removido |
| 2026-09-14 | Regra de `G` (`src/language/grammar.ts`) escrita como `choice(node(seq(field(x, NIVEL_BAIXO), resto...)), NIVEL_BAIXO)` | `NIVEL_BAIXO` é computado 2x quando o padrão composto falha (1x tentando, 1x de novo no fallback) — sem problema isolado, mas se `NIVEL_BAIXO` for alcançável recursivamente através de si mesmo (típico em cadeia de precedência de expressão/tipo — parêntese, argumento de chamada, generic), a duplicação composta multiplicativamente a cada nível de aninhamento. Achado construindo `TypescriptLang`: `ConditionalExpr`/`AssignmentExpr`/`ConditionalType`/`ExponentExpr`/`UnaryExpr` tinham esse padrão: parsing de arquivo de ~250 linhas foi de timeout/OOM pra <50ms depois de reescrever essas 5 regras pra computar o nível-base 1x (`const x = NIVEL_BAIXO(ctx,pos); if (!x.ok) return x; ...`) e ramificar manualmente em vez de usar `choice`. Regra geral pra qualquer regra nova nesse estilo: nunca `choice(um-padrão-que-já-consome-X, X)` — sempre computar `X` uma vez só e ramificar a partir do resultado. |

---

## Ajustes de 2026-10-28 (vindos de um app de teste: tela de Android TV em `apps/react-desk/src/tv/`)

Tudo agnóstico (sem DOM/CSS), pensando no port futuro para Rust — só lógica e configuração. **Há testes** (`src/.test/`, 505 hoje; o trecho "não há `*.test.ts`" lá em cima está desatualizado). Itens sem commit, a revisar.

**Corrigido**
- `ChunkUtils`: métodos agora `static` (eram de instância; `byWorkers` usava `this` e quebrava extraído). Teste atualizado para `ChunkUtils.bySize(...)`.
- `src/theme/model.ts` tinha um bloco de CSS colado no fim (erro de sintaxe — quebrava o build). Removido.
- **Removido a pedido:** `DateUtils.formatMS` (+ `MS_CONVERTIONS`, `TMSConvertion(s)`, `TTimeUnit`) e a `DateUtils.clock` que eu havia criado — formatação de tempo deve ser resolvida pela `Mask`/um preset, não por funções de formato fixo.
- `MathUtils.random(min, max, true)`: o `max` é **exclusivo** (documentado no JSDoc; comportamento mantido).
- `activeIndex`: pedido de índice com a lista vazia (`set(0)` antes dos dados chegarem) deixou de ser perdido — a leitura continua `-1` até haver itens.

**Adicionado**
- `signal`/`computed` ganharam `version()` (contador sem rastreio): adaptadores de UI comparam números mesmo quando o valor é mutado no lugar. `TReactive` ganhou `version(): number`.
- `ticker(ms, { autoStart })` — timer como estado (`count`, `running`, `start/stop/reset/dispose`). `Time.refresh(date?)`.
- Cor/tema: `ColorUtils` (`toHex/toString/withAlpha/contrast/mix`) + tipo `TColor`; `Palette.get(tone: number)` aceita qualquer tom (o tipo `TToneStop` é só a convenção) e `CustomPalette` interpola tons não definidos; `Palette.onColor(bg)` (contraste WCAG), `.derive({ hueShift, chromaScale, chroma, name })`, `.neutral()`; `ColorUtils.contrast(fg, bg, metric?)`; `new ThemeStyle({ name, palettes, roles, components?, metric? })` + `new Theme({ style, palettes?, mode?, contrast?, enforce? })` → `theme.roles()` (cor por papel), `theme.checks()`, `theme.components()`, `theme.activePalettes()`, `theme.setPalettes({ id: palette })`, `bindStyle(source)`/`bindPalettes(source)` — ver "Papéis" e `src/theme/style/` acima.
- `activeIndex(length, { wrap })`; `selection`: `size`, `isEmpty`, `set(values)`; `uiInteraction`: `hover/unhover`; `ValueHistory`: `canUndo/canRedo` (`canUndo` é verdadeiro até em `index 0`, que ainda pode ir para `-1`).
- `FunctionUtils.throttle(fn, ms, { trailing })` — reexecuta a última chamada ignorada (padrão continua só *leading*).
- `DateUtils.duration(ms)` (só decompõe em dias/horas/min/s/ms — **provisório**, a formatação/preset de duração ainda será desenhada); `ArrayUtils.partition/range/zip`.
- `Cache`: `getOrSet(key, create)` e `maxEntries` (descarta o menos recente); `StopWatch.measure(fn)` (cronometra uma chamada avulsa) e `average` (`avarage` ficou como alias deprecated).

**Não adicionado de propósito**: bind de DOM para `KeyboardState`/`MouseState` (pertence a um adaptador), hook de React (idem — ver `version()`), grid 2-D de foco (específico de UI).

---

## Escopo: nada regional no núcleo (2026-10-28)

Documentos, formatos e regras que dependem de país/região (CPF, CNPJ, IE, CEP, DDD, moeda local…) **não** entram nesta lib. O núcleo só traz o **motor** genérico (`ChecksumUtils`, `Mask`, presets registráveis). Regras de região vivem em **pacotes separados e opcionais** que consomem o núcleo (ex.: `packages/br` → `@lotexiu/br`, caso de uso/vetores de teste, sem prioridade). Nenhum país em código, comentário ou vetor de teste daqui.

---

## `Mask` v2 (2026-10-28) — `src/mask/`

`Mask` continua sendo a porta única; a API estática antiga (`apply/unapply/valid`, `setRule`...) não mudou. Camadas:
`engine/` (`MaskEngine`, **por instância**: regras + cache de padrões; `reversed` = preencher o padrão invertido) · `checks/utils.ts` (`MaskCheckUtils`, checagens **como dados**) ·
`number/utils.ts` (`MaskNumberUtils`) · `date/utils.ts` (`MaskDateUtils.definition`: ordem/separador como parâmetro) · `MASK_CODECS` (texto ↔ valor tipado) em `declarations.ts` · `formatter/model.ts` (`MaskFormatter`: `apply/unapply/valid/check/parse/format/caret`, os 3 valores) · `declarations.ts` (regras padrão + `MASK_PRESETS` **neutros** + codecs) · `model.ts` (fachada `Mask` + `Mask.of`, `Mask.number`, `Mask.date`, `Mask.preset`).
Cada parte é uma **pasta** com `model.ts`/`utils.ts`/`types.ts` (como `token/` e `compiled-pattern/`), não um arquivo solto.

## Tempo: `src/plain/` (2026-10-28)

`Duration`, `PlainDate`, `PlainTime` (uma pasta cada: `plain/<nome>/model.ts`; `declarations.ts`/`types.ts` compartilhados) e `CalendarUtils` (`src/calendar/utils.ts`, grade de mês/dias da semana/intervalo; substituiu `Time.calendarDays` e `CalendarGrid`) — **vocabulário do Temporal**, imutáveis, sem `Date` por baixo, sem fuso. Uma data inválida não existe (`tryFrom/tryParse` → `undefined`; `from/parse` → `RangeError`). Anos 1–9999.
Integra com `Mask.date(...)`. Constantes em `plain/declarations.ts` são `@internal`. `Time` (antigo, mutável, em `src/time/`) é **legado**: não evoluir, migrar usos para `plain/`; ele **não tem mais** lógica de calendário (`firstDay/totalDays/totalWeeks/calendarDays` saíram). `DateUtils.duration`/`clock`/`formatMS` foram **removidos**.
`StopWatch` ganhou `pause()/resume()/paused` (o tempo parado não conta; `lap()` pausado fecha a volta no instante da pausa).
Vetores: `vectors/plain.json`.

---

## Estudos de evolução (2026-10-28)

`docs/study/` reúne pesquisa (bibliotecas e referências de várias linguagens) e propostas para `Mask`/formatação, headless, tempo/cor/tema e preparação para Rust — **propostas aguardando decisão, nada implementado**. Começar por `docs/study/README.md`.

---

## Mantendo este arquivo

Atualizar em pequenas edições conforme as coisas surgem — não reescrever em bloco. Quando algo parecer incomum, inconsistente, ou duas coisas disagreeing sem razão clara: registrar aqui (ou perguntar ao autor primeiro se for decisão viva). O objetivo é que sessões futuras não precisem redescobrir o que já foi resolvido.

**No começo de uma conversa nova, depois de um período sem trabalhar no projeto:** não assumir que a "Estrutura de módulos", a presença de testes/docs, ou uma seção "X foi removido" ainda reflete o código — o autor reescreve em escala periodicamente e esse arquivo só é atualizado quando alguém lembra de pedir. Uma checagem rápida (`ls src/`, grep pelo símbolo em questão) antes de agir sobre uma afirmação estrutural evita propagar informação stale — ver "⚠️ Este arquivo pode estar desatualizado" no topo.
## Primitivos agnósticos (2026-10-28) — levantamento em `docs/study/10-primitives-survey.md`

Uma pasta por módulo, testes espelhados em `src/.test`, vetores neutros em `vectors/*.json` calculados **fora do TypeScript** (Python) para valer também no port Rust.
`Random` (`random/`, xoshiro128** + splitmix32, estado serializável, `int` inclusivo, `shuffle/pick/weighted/bytes`; **não criptográfico**) · `IdUtils` (`id/`: `uuid` v4 e `short` estilo nanoid, fonte de bytes trocável) ·
`Decimal` (`decimal/`, BigInt + escala, exato, arredondamento sempre explícito, `fromMinor/toMinor`, `allocate` sem perder centavos; sem zero negativo) · `ResultUtils` (`result/`, `{ ok, value | error }`) ·
`PriorityQueue` (`priority-queue/`, heap estável) · `Semaphore`/`Mutex` (`semaphore/`, `mutex/`: **concorrência assíncrona dentro de uma thread**, FIFO, `AbortSignal`; não protegem entre workers — isso pediria `SharedArrayBuffer` + `Atomics`) ·
`AsyncUtils.timeout` + `TimeoutError` (`natives/async/error.ts`) · `RegexUtils.isUuid/isDigits/stripNonDigits/trimLeadingZeros/trimTrailingZeros`.

## Headless (2026-11-17) — `src/headless/`

Implementa a proposta de `docs/study/03-headless.md` / D4 de `07-decisions.md`. Padrões tirados de Zag (máquina + props por parte), Melt UI next (classes com estado reativo), Base UI/Radix (anatomia por partes, controlado × não controlado), Downshift (transição sobrescrevível) e APG (tabela de teclas/ARIA), e dos componentes reescritos à mão em a20 (`select`, `pagination`, `ToggleBase`, `UserActionDirective`).

- **Base `Control<V>`** (`control/`): `id`, `value` (um `TWritable<V>` — `signal`, `field` ou `writable`; passar um de fora = estado controlado), `initial`, `disabled`/`readOnly` (valor ou reativo), `interactive`, `dirty`, `set` (normaliza + `reducer`), `reset`, `keydown(event)`.
  **Regra:** `set()` é escrita programática e sempre passa; as **intenções** (`toggle`, `increment`, `choose`, `press`, `keydown`, `pointerDown`…) respeitam `disabled`/`readOnly`. `keydown` recebe qualquer objeto com `key`/`shiftKey`/`ctrlKey`/`altKey`/`metaKey`/`preventDefault?` — o `KeyboardEvent` do DOM ou do React serve direto — e chama `preventDefault` quando tratou.
  Handlers são propriedades-flecha (podem ser extraídos: `onKeyDown={slider.keydown}`).
- **Partes como dados**: `control.parts.<parte>(chave?)` devolve atributos HTML neutros (`role`, `aria-*`, `data-state`/`data-disabled`/`data-highlighted`, `tabindex`, `hidden: ''`). Nomes em HTML (minúsculo); cada adaptador converte (`toReactProps` em `@lotexiu/react`, como o `normalizeProps` do Zag). Nenhum texto visível/idioma na lib — erros do `TextField` são **códigos** (`required`, `pattern`, `tooLong`, ou o que o validador devolver).
- Controles: `Checkbox` (tri-state `'mixed'`), `Switch`, `Disclosure`, `Slider` (`SliderUtils`: normalize/ratio/pointerRatio com orientação e RTL; ponteiro entra como `pointerDown(offset, length)` — a geometria do DOM fica no adaptador), `Pagination` (`PaginationUtils.items` = algoritmo do MUI), `TextField<T>` (usa `Mask` → `input(texto, caret)` devolve `{ text, caret }`).
- Listas: `Collection` (itens → entradas com `key`/`label`/`disabled`; padrão aceita string pura ou `{ value|id, label, disabled }`, e o tipo `TDefaultKey<T>` espelha isso), `Navigation` (ativo, pula desabilitado, `wrap`, typeahead com relógio injetável), base `ListControl` → `Listbox` (single/multiple, `disallowEmpty`), `Select` (combobox só-seleção do APG), `RadioGroup` (roving tabindex, seleção segue o foco), `Tabs` (automatic/manual).
- **Montagem dinâmica**: `definition/` = os `kind` que nasceram em `theme/adjustment` (`range`/`toggle`/`choice`/`text`, com `optionLabels` e dica `control: 'radio'|'select'|'checkbox'|'switch'`) + `DefinitionUtils` (normalize/resolve; problemas como **valor** `TDefinitionIssue`, não exceção). `Form({ definitions, values? })` cria o controle certo por definição (tipado: `form.controls.edge` é `Select<'bottom'|'top'>`), todos ligados a um único registro de valores, que pode ser externo (ex.: `writable(() => theme.activeAdjustments(), v => theme.setAdjustments(v))`).
  `theme/adjustment` agora só guarda o vocabulário do tema (aliases de tipo + `AdjustmentUtils.validate/check` com os erros `undeclaredAdjustment`/`invalidAdjustment`); a lógica é a de `DefinitionUtils`.
- Novo composable `writable(read, write)` (computed + `set`/`update`) — ponte para qualquer estado que não é um signal.
- Consumidor de referência: `apps/react-desk` (componentes Plasma em `src/theme/plasma/controls/`, `FormControl` escolhe o componente por `instanceof`; a janela "Cadastro" é um `Form` puro). Verificado no Chrome headless: teclado, arrasto, roving focus, máscara com caret.
- **Fora de propósito (por enquanto):** combobox editável, menu, dialog/focus trap, tree, posicionamento de popover, virtualização (ver `09-gap-analysis.md` §1).

### Correções de estado nesta data (o texto acima desta seção está parcialmente defasado)
- O núcleo reativo hoje é `signal`/`computed` em `src/reactive-node/` (alias `@tsr-node/*`); `derived`/`readField` não existem. Composables (`field`, `variant`, `selection`, `activeIndex`, `toggle`, `ticker`, `task`, `writable`…) moram em `src/composables/`, no formato de fábrica.
- Há testes: `src/.test/` (≈1080). Scripts de doc moram em `src/.scripts/` (não `scripts/`).
- `ReadonlyValue` virou `readonlyValue` (closure) — **decisão do autor (2026-11-17): manter a closure** (formato de fábrica dos composables); a medição antiga em "Módulos reativos" fica só como histórico.
- Regex literal dentro de função ainda quebrava o `TypescriptLang` (`docs/DIAGNOSTICS.md` tinha 4 erros em `service/model.ts`) — movido para `service/declarations.ts` e `natives/string/declarations.ts`, compilado de string. Diagnósticos: 0 erros.

## Rodada 2026-11-17 (2ª parte) — headless de overlay, linguagem, documentação, motion

**Headless novo:** `position/` (`PositionUtils.compute`: placement/flip/shift/arrow/available, geometria pura como o Floating UI), `layer/` (`LayerStack.shared`: só o overlay do topo reage a Escape/clique fora), `dialog/` (`Dialog`, modal, `dismiss(reason)`), `popover/` (`Popover` = dialog não modal + `place()`), `menu/` (`Menu`, `onAction`), `combobox/` (`Combobox` editável; `collection` = opções visíveis, `allOptions` = todas; filtro ignora caixa e acento). `Control.keydown` ignora evento com `defaultPrevented` (controle interno já tratou) e `Control.dispose()` solta assinaturas.
Armadilha de inferência: `computed(() => [...])` escrito **dentro** das opções de `Menu`/`Listbox` faz o TS inferir `{}`; crie o `computed` antes (limitação do TS com genéricos aninhados). Callbacks com a chave usam `NoInfer<K>`.

**Linguagem (`src/language` + `TypescriptLang`):** `G.skip()` agora deixa nós `Skipped` e `G.into` marca sobras → `Language.analyze` emite `unrecognized-syntax` (antes a gramática falhava em silêncio). Corrigido: predicados de tipo, métodos `get`/`set`, `${a.b}` em template (bug do **Parser**: `{` sufixo de `${` abria bloco dentro da interpolação — `consumedUntil`), template vazio, palavras contextuais como identificador (`keywords.ts`, `Identifier`), `>>`/`>>>`/`>=`/`>>=` por tokens colados (`G.adjacent`; `>=` não é mais token), `infer X extends C`, template literal types, `+/-readonly`/`-?`, JSDoc em membros/parâmetros/objetos/uniões, expressão de instanciação `f<T>`, parâmetro `this`, vírgula final (`sepBy`), `|`/`&` iniciais, assinaturas de chamada, números (hex/bigint/`_`), ASI em `return`/`break`/`continue` (`G.sameLine`), elisão `[, a]`, `?.[k]`, modificador seguido de terminador vira nome (`static default:`). Hoje **0 sintaxe não reconhecida** em `src/`. Testes: `src/.test/language/`.

**Documentação gerada:** `pnpm docs:ast` → `docs/api/<pasta>.md` (assinaturas recortadas da fonte, membros públicos, herança, JSDoc com `@param`/`@example`/`@deprecated`, extensões globais em `docs/api/globals.md`), `docs/COVERAGE.md`, `docs/DIAGNOSTICS.md`. `EXTRACTED.md` saiu. `pnpm build` usa `docs:check` (falha com erro de sintaxe); `pnpm docs:strict` também falha se algo público ficar sem JSDoc (para CI). Cobertura atual: 100%. Regra: JSDoc **só no público** (memória do usuário); `language/`, `parser/` e `mask/` documentados em português (já eram), o resto em inglês. Regex literal em qualquer lugar quebra o `TypescriptLang` → sempre `new RegExp('...')` em `declarations.ts`.

**Motion/gráficos agnósticos:** `motion/` (`EasingUtils` com `cubicBezier`, `Spring` física de mola, `Tween`, `FrameUtils.schedule` injetável), `geometry/path` (`PathBuilder` → texto `d` de SVG / `Path2D`; `polar`, `arc`, `slice`, `star`, `roundedRect`), `noise/` (`ValueNoise` com semente, `fractal`). Nada de DOM: desenhar é do app.
**Adaptador React:** `useFocusTrap`, `useOutsidePointer`, `useFloating` (DOM fica aqui, não no núcleo; se vier Angular/Svelte, extrair um `@lotexiu/dom`).
**Bugs achados lendo o código:** `DateUtils.setEnd({ month })` ia para janeiro do ano seguinte; `charCodeArray` tipado como `string[]`; `toFunction` com tipo `() => T | T`; `invalidBy` (opção morta) removida de `TDelimitedSpec`; `LOCALES` tinha `/* @internal */` (1 asterisco — nunca funcionou).

## Publicação (2026-11-18)
- **`files` é obrigatório em todo pacote**: sem ele o npm usa o `.gitignore`, que exclui `dist/` — o tarball sairia com `src/` e sem build (era o caso da lib). Hoje: `files: ["dist", "README.md", "LICENSE"]` + `exports` com `types`/`import`/`require`. Conferir sempre com `npm pack --dry-run` e instalando o `.tgz` num projeto vazio (ESM e CJS).
- **Todo pacote publica `./dist`** (`pnpm release` = build + `npm publish ./dist --access public`). O último passo do build é `pnpm dist:prepare` (`src/.scripts/publish/prepare.ts`, o mesmo para todos os pacotes, rodado a partir da pasta de cada um): escreve `dist/package.json` só com os campos de publicação (entradas apontando para dentro do `dist`, `workspace:` trocado pela versão real — falha se sobrar algum; preserva o que o `ng-packagr` gerar), copia `LICENSE`, gera `dist/README.md` com links absolutos do GitHub (o npm resolve links relativos contra o repositório) e `dist/API.md` com todos os símbolos públicos e o resumo do JSDoc.
- Pacote Angular com compilação parcial só roda depois do *linker* do Angular CLI (ou com `import '@angular/compiler'` antes); importar no Node puro falha de propósito.
- Versões: `@lotexiu/typescript` 2.0.0 (1.x e alfas/betas depreciados), `@lotexiu/react`/`dom`/`angular` 1.0.0. `react-native`, `scss` e `tailwind` são da estrutura antiga de testes e foram depreciados por inteiro.
- Os outros pacotes (`dom`, `react`, `angular`) seguem as regras deste arquivo — ver o `CLAUDE.md` de cada um.
