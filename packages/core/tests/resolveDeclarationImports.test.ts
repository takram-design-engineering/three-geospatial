import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import * as path from 'node:path'

import {
  createDeclarationImportResolver,
  resolveDeclarationImports
} from '../../../tools/resolveDeclarationImports'

describe('resolveDeclarationImports', () => {
  let root: string

  beforeAll(() => {
    root = mkdtempSync(path.join(tmpdir(), 'declarations-'))
    mkdirSync(path.join(root, 'src/r3f'), { recursive: true })
    writeFileSync(path.join(root, 'src/index.ts'), '')
    writeFileSync(path.join(root, 'src/Ellipsoid.ts'), '')
    writeFileSync(path.join(root, 'src/r3f/index.ts'), '')
    writeFileSync(path.join(root, 'src/r3f/EllipsoidMesh.tsx'), '')
  })

  afterAll(() => {
    rmSync(root, { recursive: true })
  })

  test('files', () => {
    const sourceDir = path.join(root, 'src')
    expect(
      resolveDeclarationImports("export * from './Ellipsoid';", sourceDir)
    ).toBe("export * from './Ellipsoid.js';")
    expect(
      resolveDeclarationImports(
        'import { EllipsoidMesh } from "./r3f/EllipsoidMesh";',
        sourceDir
      )
    ).toBe('import { EllipsoidMesh } from "./r3f/EllipsoidMesh.js";')
    expect(
      resolveDeclarationImports(
        "declare const a: import('./Ellipsoid').Ellipsoid;",
        sourceDir
      )
    ).toBe("declare const a: import('./Ellipsoid.js').Ellipsoid;")
  })

  test('directories', () => {
    const sourceDir = path.join(root, 'src/r3f')
    expect(resolveDeclarationImports("export * from './r3f';", root)).toBe(
      "export * from './r3f';"
    )
    expect(
      resolveDeclarationImports(
        "export * from './r3f';",
        path.join(root, 'src')
      )
    ).toBe("export * from './r3f/index.js';")
    expect(resolveDeclarationImports("export * from '..';", sourceDir)).toBe(
      "export * from '../index.js';"
    )
    expect(resolveDeclarationImports("import '.';", sourceDir)).toBe(
      "import './index.js';"
    )
  })

  test('other specifiers', () => {
    const sourceDir = path.join(root, 'src')
    const content = [
      "import { Vector3 } from 'three';",
      "import { Ellipsoid } from './Ellipsoid.js';",
      "import { Missing } from './Missing';"
    ].join('\n')
    expect(resolveDeclarationImports(content, sourceDir)).toBe(content)
  })

  test('hook', () => {
    const resolver = createDeclarationImportResolver(
      path.join(root, 'src'),
      path.join(root, 'types')
    )
    expect(
      resolver(
        path.join(root, 'types/r3f/index.d.ts'),
        "export * from '../Ellipsoid';\nexport * from './EllipsoidMesh';"
      )
    ).toEqual({
      content:
        "export * from '../Ellipsoid.js';\nexport * from './EllipsoidMesh.js';"
    })
  })
})
