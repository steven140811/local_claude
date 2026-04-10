import wrapAnsiNpm from 'wrap-ansi'

type WrapAnsiOptions = {
  hard?: boolean
  wordWrap?: boolean
  trim?: boolean
}

// Bun.wrapAnsi has a bug: it strips leading whitespace even when trim=false,
// which causes severe display corruption (garbled/overlapping text) because
// Ink's layout calculations depend on indentation being preserved.
// Force using the npm wrap-ansi package which handles trim:false correctly.
// See: https://github.com/oven-sh/bun/issues — Bun.wrapAnsi ignores trim option
const wrapAnsiBun = null

const wrapAnsi: (
  input: string,
  columns: number,
  options?: WrapAnsiOptions,
) => string = wrapAnsiBun ?? wrapAnsiNpm

export { wrapAnsi }
