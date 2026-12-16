import { describe, it, expect } from 'vitest';
import { DeclarationSpecifierUtils } from '../../.scripts/publish/declaration-specifiers';

describe('DeclarationSpecifierUtils', () => {
	it('appends the extension to relative file specifiers', () => {
		expect(DeclarationSpecifierUtils.withExtensions("export { a } from './a';")).toBe("export { a } from './a.js';");
		expect(DeclarationSpecifierUtils.withExtensions("type A = import('../../mask/types').A;")).toBe("type A = import('../../mask/types.js').A;");
	});

	it('points directory specifiers at their index', () => {
		expect(DeclarationSpecifierUtils.withExtensions("import('..').A")).toBe("import('../index.js').A");
		expect(DeclarationSpecifierUtils.withExtensions("import('../..').A")).toBe("import('../../index.js').A");
	});

	it('leaves package specifiers and resolved ones alone', () => {
		const content = "import { a } from 'colorjs.io';\nimport './b.js';";
		expect(DeclarationSpecifierUtils.withExtensions(content)).toBe(content);
	});
});
