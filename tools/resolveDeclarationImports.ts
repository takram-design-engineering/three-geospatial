import { existsSync } from 'node:fs'
import * as path from 'node:path'

const specifierRegExp =
  /(\b(?:from|import)\s*\(?\s*)(['"])(\.\.?(?:\/[^'"]*)?)\2/g

function resolveSpecifier(specifier: string, sourceDir: string): string {
  const base = path.resolve(sourceDir, specifier)
  const name = specifier.replace(/\/$/, '')
  if (
    !/^\.\.?$/.test(name) &&
    ['.ts', '.tsx'].some(ext => existsSync(base + ext))
  ) {
    return `${name}.js`
  }
  if (['.ts', '.tsx'].some(ext => existsSync(path.join(base, `index${ext}`)))) {
    return `${name}/index.js`
  }
  return specifier
}

// Declarations in a package with "type": "module" are treated as ES modules,
// where node16 and nodenext module resolutions require the relative specifiers
// to have file extensions.
export function resolveDeclarationImports(
  content: string,
  sourceDir: string
): string {
  return content.replace(
    specifierRegExp,
    (_, prefix: string, quote: string, specifier: string) =>
      `${prefix}${quote}${resolveSpecifier(specifier, sourceDir)}${quote}`
  )
}

// Creates the "beforeWriteFile" hook of vite-plugin-dts for the declarations
// emitted from the files in sourceRoot to outDir.
export function createDeclarationImportResolver(
  sourceRoot: string,
  outDir: string
) {
  return (filePath: string, content: string): { content: string } => ({
    content: resolveDeclarationImports(
      content,
      path.resolve(sourceRoot, path.relative(outDir, path.dirname(filePath)))
    )
  })
}
