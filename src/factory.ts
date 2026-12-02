import eslint from "@eslint/js"
import type {Linter} from "eslint"

import {
  imports,
  javascript,
  jsonc,
  react,
  stylistic,
  typescript,
} from "./configs/index"
import {GLOB_EXCLUDE, GLOB_SRC} from "./globs"
import type {OptionsConfig} from "./types"

/**
 * Construct an array of ESLint flat config items.
 *
 * @param options - The options for generating the ESLint configurations.
 * @param userConfigs - Additional user configurations to be appended.
 * @returns The composed ESLint configurations.
 *
 * @example
 * ```js
 * // eslint.config.js
 * import createConfig from "@miskamyasa/eslint-config"
 *
 * export default createConfig({
 *   tsconfigRootDir: import.meta.dirname,
 * })
 * ```
 */
export function createConfig(
  options: OptionsConfig = {},
  ...userConfigs: Linter.Config[]
): Linter.Config[] {
  const {
    tsconfigRootDir = process.cwd(),
    ignores = [],
    react: enableReact = true,
    jsonc: enableJsonc = true,
  } = options

  return [
    // Global ignores
    {
      name: "miskamyasa/ignores",
      ignores: [
        ...GLOB_EXCLUDE,
        ...ignores,
      ],
    },

    // ESLint recommended rules (scoped to source files -
    // core rules use JS-specific sourceCode APIs incompatible with other languages)
    {
      name: "miskamyasa/eslint/recommended",
      files: GLOB_SRC,
      rules: eslint.configs.recommended.rules,
    },

    // TypeScript
    ...typescript({tsconfigRootDir}),

    // Imports
    ...imports(),

    // React
    ...(enableReact ? react() : []),

    // Stylistic
    ...stylistic(),

    // JSONC/JSON
    ...(enableJsonc ? jsonc() : []),

    // JavaScript/CJS overrides (must come after TypeScript rules)
    ...javascript(),

    // User configs (appended last for maximum override power)
    ...userConfigs,
  ]
}
