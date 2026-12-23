import { TTimeout } from "./types";

/** What `setTimeout` returns where the code runs: a `Timeout` object in Node, a number in the browser. */
type Timeout = ReturnType<typeof setTimeout>;
/** The constructor of what `setTimeout` returns (Node doesn't expose it directly, so it's recovered from a throwaway call); `Number` in the browser. */
const Timeout = setTimeout(()=>{}).constructor as TTimeout;

export {
	Timeout
}
