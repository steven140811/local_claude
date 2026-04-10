import { getInitialSettings } from '../utils/settings/settings.js'

export function getSpinnerVerbs(): string[] {
  const settings = getInitialSettings()
  const config = settings.spinnerVerbs
  if (!config) {
    return SPINNER_VERBS
  }
  if (config.mode === 'replace') {
    return config.verbs.length > 0 ? config.verbs : SPINNER_VERBS
  }
  return [...SPINNER_VERBS, ...config.verbs]
}

// Spinner verbs for loading messages
export const SPINNER_VERBS = [
  '正在酝酿',
  '正在构思',
  '正在施法',
  '正在琢磨',
  '正在编织',
  '正在烹饪',
  '正在冥想',
  '正在发功',
  '正在搅拌',
  '正在酿造',
  '正在生成',
  '正在雕琢',
  '正在沏茶',
  '正在打磨',
  '正在推演',
  '正在炼丹',
  '正在熬制',
  '正在调配',
  '正在凝聚',
  '正在编排',
  '正在组装',
  '正在勾勒',
  '正在斟酌',
  '正在融合',
  '正在揉捏',
  '正在发酵',
  '正在催化',
  '正在孵化',
  '正在萌芽',
  '正在蜕变',
  '正在进化',
  '正在绽放',
  '正在点化',
  '正在参悟',
  '正在运算',
  '正在推敲',
  '正在修炼',
  '正在调试',
  '正在翻腾',
  '正在涌动',
  '正在闪烁',
  '正在穿梭',
  '正在飘荡',
  '正在萦绕',
  '正在流转',
  '正在旋转',
  '正在跃动',
  '正在折腾',
  '正在捣鼓',
  '正在忙活',
]
