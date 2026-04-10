/**
 * Test: wrapAnsi function correctly handles CJK text and preserves indentation.
 * 
 * This test verifies the fix for severe display corruption caused by
 * Bun.wrapAnsi stripping leading whitespace (ignoring trim:false option).
 */
import { describe, test, expect } from 'bun:test'
import { wrapAnsi } from '../src/ink/wrapAnsi.js'

describe('wrapAnsi - CJK and indentation handling', () => {
  test('preserves leading whitespace when trim is false', () => {
    const input = '  ✅ 安装 gstack 到 ~/.claude/skills/gstack'
    const result = wrapAnsi(input, 80, { trim: false, hard: true })
    expect(result.startsWith('  ')).toBe(true)
  })

  test('preserves indentation for all indented lines', () => {
    const indentedStrings = [
      '  Bash(git add CLAUDE.md && git commit -m "chore: add gstack skill routing rules to CLAUDE.md")',
      '  ⎿  429 {type:error}',
      '  ✅ 安装 gstack',
      '  ✅ 启用社区遥测',
      '  ✅ 启用主动建议模式',
      '  ✅ 添加技能路由规则到项目 CLAUDE.md',
      '  ✅ 提交到 git',
    ]
    for (const s of indentedStrings) {
      const result = wrapAnsi(s, 80, { trim: false, hard: true })
      expect(result.startsWith('  ')).toBe(true)
    }
  })

  test('correctly measures CJK characters as width 2', () => {
    // Each CJK char is 2 columns, so 4 CJK chars = 8 columns
    const input = '正在生成中'
    const result = wrapAnsi(input, 8, { hard: true, trim: false })
    // Should wrap: 4 chars (width 8) fits in 8 columns, last char (width 2) wraps
    expect(result).toBe('正在生成\n中')
  })

  test('wraps mixed CJK and ASCII text correctly', () => {
    const input = '✢ 正在生成… (25m 13s · ↑ 1.6k 令牌)'
    const result = wrapAnsi(input, 30, { hard: true, trim: false })
    const lines = result.split('\n')
    // Should wrap into 2 lines, each <= 30 columns
    expect(lines.length).toBe(2)
  })

  test('handles spinner + Chinese status line', () => {
    const input = '正在组装… 508'
    const result = wrapAnsi(input, 80, { hard: true, trim: false })
    expect(result).toBe(input) // Should not wrap, fits in 80 cols
  })

  test('handles long indented Chinese text wrapping', () => {
    const input = '  - ✅ 安装 gstack 到 ~/.claude/skills/gstack'
    const result = wrapAnsi(input, 40, { hard: true, trim: false })
    const lines = result.split('\n')
    // First line should still start with indentation
    expect(lines[0]!.startsWith('  ')).toBe(true)
  })

  test('separator lines are not corrupted', () => {
    const input = '─'.repeat(60)
    const result = wrapAnsi(input, 80, { hard: true, trim: false })
    expect(result).toBe(input)
  })

  test('preserves exact content through wrap/unwrap cycle', () => {
    const inputs = [
      '  Running…',
      '● 正在运行…',
      '  ⎿  Retrying in 4 seconds…',
      '已完成：',
    ]
    for (const input of inputs) {
      const result = wrapAnsi(input, 80, { trim: false, hard: true })
      // For short strings that fit, output should be identical
      expect(result).toBe(input)
    }
  })
})
