# `reactive-node/effect`

_Gerado por `src/.scripts/doc/generate.ts` a partir do código-fonte — não editar à mão._

[← Índice da API](../README.md)

| Símbolo | Tipo | Resumo |
|---|---|---|
| [`effect`](#effect) | função | Runs `body` now and again whenever a signal or computed it read changes; unlike `computed`, it may write to signals. A function returned by `body` is its cleanup: it runs before the next run and when the effect stops. Changes made inside `Signal.batch` run it once. An effect that keeps changing what it reads stops with an error after 100 runs in the same update. Returns the function that stops it. |

---

## `effect`

função · [src/reactive-node/effect/model.ts:17](../../../src/reactive-node/effect/model.ts#L17)

Runs `body` now and again whenever a signal or computed it read changes; unlike `computed`, it may write to signals.
A function returned by `body` is its cleanup: it runs before the next run and when the effect stops.
Changes made inside `Signal.batch` run it once. An effect that keeps changing what it reads stops with an error
after 100 runs in the same update. Returns the function that stops it.

```ts
function effect(body: TEffectBody): TStopEffect
```

**Exemplo**

```ts
const query = signal('')
const stop = effect(() => {
	const controller = new AbortController()
	search(query(), controller.signal)
	return () => controller.abort()
})
```
