# Migração da 2.x para a 3.0

Nenhum símbolo foi removido. O que pode quebrar código existente:

## Métodos em `String`, `Object` e `Function` são opcionais

Importar a lib não altera mais os prototypes. Se o seu código chama `'texto'.toKebabCase()`, `objeto.valueFromPath(...)`, `objeto.toJson(...)` ou depende dos tipos ajustados de `Object.entries` e `Array.includes`, acrescente uma vez, no ponto de entrada da aplicação:

```ts
import '@lotexiu/typescript/globals'
```

## Cores sem `colorjs.io`

`TColor` é agora a classe `Color` da própria lib, e o `colorjs.io` deixou de ser instalado junto. Quem usava apenas `ColorUtils` não precisa mudar nada.

| 2.x (`colorjs.io`) | 3.0 (`Color`) |
|---|---|
| `color.space.id` | `color.space` |
| `color.toGamut({ space })` alterava a própria cor | `color.toGamut(space)` devolve uma cópia |
| `toString()` de uma cor lida de texto repetia o formato do texto (`#336699` → `#369`) | usa sempre o formato do espaço (`rgb(20% 40% 60%)`); para hex, `toString({ format: 'hex' })` |
| `color.coords` tipado como `number` | `number \| null` (`null` é o `none` do CSS, como o matiz de um cinza) |
| `color.mix(outra)` interpolava em `lab` por padrão | interpola em `oklch` por padrão |
| `opposite`, `onColor` e `ColorUtils` aceitavam objetos do `colorjs.io` | só `Color`; converta com `new Color(objeto.toString())` |

Com `metric: 'APCA'`, o contraste agora trata a primeira cor como texto e a segunda como fundo. Antes a ordem era invertida, então os valores e os tons escolhidos por `enforce` podem mudar. `WCAG21` não muda.

## Formato do pacote

- Um arquivo por módulo, para o bundler descartar o que não for usado.
- O formato UMD deu lugar a CommonJS. Não há mais como carregar a lib por `<script>` sem bundler.
- Caminhos internos de `dist/` mudaram; importe só pela raiz ou pelos [subcaminhos](../../README.md#importações).

## Comportamentos corrigidos que agora lançam erro ou mudam o resultado

- Configuração de máscara numérica inválida, `NaN` em `PlainDate.add`, `PlainTime.fromMilliseconds`, tom de paleta ou transparência lançam `RangeError`.
- <kbd>Esc</kbd> em `Menu`, `Select` e `Combobox` só fecha a camada do topo.
- Valores iniciais fora dos limites em `WindowFrame`, `Drag` e `Listbox` são normalizados.

## Novidades

`effect()`, os subcaminhos (`/signals`, `/headless`, `/theme`...) e a classe `Color`.

[← Voltar ao README](../../README.md)
