import fs from "fs"
import path from "path"
import { DeclarationSpecifierUtils } from "./declaration-specifiers"
import { DECLARATION_EXTENSION, DIST_DIRECTORY } from "./declarations"

function main(): void {
	const dist = path.join(process.cwd(), DIST_DIRECTORY)
	for (const entry of fs.readdirSync(dist, { recursive: true, encoding: "utf-8" })) {
		if (!entry.endsWith(DECLARATION_EXTENSION)) continue
		const file = path.join(dist, entry)
		fs.writeFileSync(file, DeclarationSpecifierUtils.withExtensions(fs.readFileSync(file, "utf-8")))
	}
}

main()
