import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import dts from 'vite-plugin-dts';
import { indexGenPlugin } from "./src/.scripts/vite-plugin.ts";
import { tsconfigAliases } from "./src/.scripts/doc/tsconfig-alias.ts";
import { DeclarationSpecifierUtils } from "./src/.scripts/publish/declaration-specifiers.ts";

const manifest = JSON.parse(readFileSync(resolve(process.cwd(), "package.json"), "utf-8"));
const entryNames: string[] = [
	"index",
	...manifest.lotexiuEntries.optIn,
	...Object.keys(manifest.lotexiuEntries.subpaths).map((name) => `entries/${name}`),
];
const external = Object.keys(manifest.dependencies ?? {}).map((name) => new RegExp(`^${name}($|/)`));

export default defineConfig({
	resolve: {
		alias: tsconfigAliases(process.cwd())
	},
	plugins: [
		indexGenPlugin(process.cwd(), "src/index.ts"),
		dts({
			outDirs: 'dist',
			entryRoot: 'src',
			compilerOptions: { declarationMap: false },
			include: ['src'],
			exclude: ['src/.test/**', 'src/.scripts/**'],
			beforeWriteFile: (filePath, content) => ({ filePath, content: DeclarationSpecifierUtils.withExtensions(content) }),
		}),
	],
	build: {
		minify: false,
		lib: {
			entry: Object.fromEntries(entryNames.map((name) => [name, resolve(process.cwd(), `src/${name}.ts`)])),
			formats: ["es", "cjs"],
			fileName: (format, entryName) => `${entryName}.${format === "es" ? "js" : "cjs"}`
		},
		rollupOptions: {
			external,
			output: {
				preserveModules: true,
				preserveModulesRoot: resolve(process.cwd(), "src"),
			},
		},
	},
});
