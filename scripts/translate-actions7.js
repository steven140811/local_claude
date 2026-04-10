const fs = require('fs');
const path = require('path');

// Batch 7: Dialog titles and subtitles
const replacements = [
  // Dialog titles
  [/title="Accessing workspace:"/g, 'title="访问工作区："'],
  [/title="Stop ultraplan\?"/g, 'title="停止 ultraplan？"'],
  [/title="Stop ultrareview\?"/g, 'title="停止 ultrareview？"'],
  [/title="Do you wish to enable auto-connect to IDE\?"/g, 'title="是否启用自动连接到 IDE？"'],
  [/title="Do you wish to disable auto-connect to IDE\?"/g, 'title="是否禁用自动连接到 IDE？"'],
  [/subtitle="You can also configure this in \/config"/g, 'subtitle="您也可以在 /config 中配置"'],
  [/title="Hook Configuration - Disabled"/g, 'title="Hook 配置 - 已禁用"'],
  [/title="Hooks"/g, 'title="Hooks 钩子"'],
  [/title="Data Privacy"/g, 'title="数据隐私"'],
  [/title="Global Search"/g, 'title="全局搜索"'],
  [/placeholder=\{"Type to search\\u2026"\}/g, 'placeholder={"输入搜索…"}'],
  [/title="Export Conversation"/g, 'title="导出对话"'],
  [/subtitle="Select export method:"/g, 'subtitle="选择导出方式："'],
  [/title="WARNING: Loading development channels"/g, 'title="警告：正在加载开发频道"'],
  [/title="Try Claude Code Desktop"/g, 'title="试用 Claude Code 桌面版"'],
  [/title="You've spent \$5 on the Anthropic API this session\."/g, 'title="本次会话已花费 $5 的 Anthropic API 费用。"'],
  [/title="Claude in Chrome \(Beta\)"/g, 'title="Claude in Chrome（测试版）"'],
  [/title="Plugin Recommendation"/g, 'title="插件推荐"'],
  [/title="Switch to Stable Channel"/g, 'title="切换到稳定版频道"'],
  [/title="WARNING: Claude Code running in Bypass Permissions mode"/g, 'title="警告：Claude Code 正在绕过权限模式运行"'],
  [/title="Enable auto mode\?"/g, 'title="启用自动模式？"'],
  [/title="Delete agent"/g, 'title="删除代理"'],
  [/subtitle="No agents found"/g, 'subtitle="未找到代理"'],
  [/title="Create new agent"/g, 'title="创建新代理"'],
  [/subtitle="Choose background color"/g, 'subtitle="选择背景颜色"'],
  [/subtitle="Select model"/g, 'subtitle="选择模型"'],
  [/subtitle="Configure agent memory"/g, 'subtitle="配置代理记忆"'],
  [/subtitle="Choose location"/g, 'subtitle="选择位置"'],
  [/subtitle="Creation method"/g, 'subtitle="创建方式"'],
  [/subtitle="Description \(tell Claude when to use this agent\)"/g, 'subtitle="描述（告诉 Claude 何时使用此代理）"'],
  
  // MCPServerMultiselectDialog
  [/subtitle="Select any you wish to enable\."/g, 'subtitle="选择要启用的项。"'],
  
  // Sandbox tab
  [/title="Sandbox:"/g, 'title="沙箱："'],
  
  // Select labels inside dialogs
  [/label: "Allow possible downgrade to stable version"/g, 'label: "允许降级到稳定版本"'],
  
  // Browse commands
  [/title="Browse ant-only commands:"/g, 'title="浏览 ant-only 命令："'],
  [/title="\[ant-only\]"/g, 'title="[仅内部]"'],
];

function processDir(dir) {
  let totalReplacements = 0;
  let filesModified = 0;
  
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const result = processDir(fullPath);
      totalReplacements += result.totalReplacements;
      filesModified += result.filesModified;
    } else if (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      let originalContent = content;
      let fileReplacements = 0;
      
      for (const [pattern, replacement] of replacements) {
        const matches = content.match(pattern);
        if (matches) {
          fileReplacements += matches.length;
          content = content.replace(pattern, replacement);
        }
      }
      
      if (content !== originalContent) {
        fs.writeFileSync(fullPath, content, 'utf8');
        filesModified++;
        totalReplacements += fileReplacements;
        console.log(`  ${fullPath}: ${fileReplacements} replacements`);
      }
    }
  }
  return { totalReplacements, filesModified };
}

console.log('Starting batch 7 translations...');
const result = processDir(path.join(__dirname, '..', 'src'));
console.log(`\nDone! ${result.totalReplacements} replacements in ${result.filesModified} files.`);
