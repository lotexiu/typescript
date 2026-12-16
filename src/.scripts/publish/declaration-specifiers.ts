import { PUBLISH_REGEX } from "./declarations"

class DeclarationSpecifierUtils {
	static withExtensions(content: string): string {
		return content.replace(PUBLISH_REGEX.RELATIVE_SPECIFIER, (match, prefix: string, specifier: string, suffix: string) =>
			specifier.endsWith(".js") ? match : `${prefix}${DeclarationSpecifierUtils.filePath(specifier)}${suffix}`
		)
	}

	static filePath(specifier: string): string {
		if (!PUBLISH_REGEX.DIRECTORY_SPECIFIER.test(specifier)) return `${specifier}.js`
		return `${specifier.replace(PUBLISH_REGEX.TRAILING_SLASH, "")}/index.js`
	}
}

export { DeclarationSpecifierUtils }
