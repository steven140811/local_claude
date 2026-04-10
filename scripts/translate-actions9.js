const fs = require('fs');
const path = require('path');

// Batch 9: Agent wizard subtitles, remaining dialog body text
const replacements = [
  // Agent wizard steps
  [/subtitle="System prompt"/g, 'subtitle="系统提示词"'],
  [/subtitle="Select tools"/g, 'subtitle="选择工具"'],
  [/subtitle="Agent type \(identifier\)"/g, 'subtitle="代理类型（标识符）"'],
  
  // InvalidConfigDialog and InvalidSettingsDialog titles
  [/title="Invalid Configuration"/g, 'title="无效配置"'],
  [/title="Invalid Settings"/g, 'title="无效设置"'],
  
  // IdleReturnDialog
  [/title="Welcome back"/g, 'title="欢迎回来"'],
  
  // MCPServerApprovalDialog
  [/title="MCP Server"/g, 'title="MCP 服务器"'],
  
  // ManagedSettingsSecurityDialog
  [/title="Managed Settings Security"/g, 'title="托管设置安全"'],
  
  // TeleportError
  [/title="Connection Error"/g, 'title="连接错误"'],
  
  // TeleportRepoMismatchDialog
  [/title="Repository Mismatch"/g, 'title="仓库不匹配"'],
  
  // ChannelDowngradeDialog body
  [/label: "Continue with stable version"/g, 'label: "继续使用稳定版本"'],
  
  // ClaudeMdExternalIncludesDialog
  [/title="External Includes"/g, 'title="外部包含"'],
  
  // Agent wizard - NameStep
  [/subtitle="Choose a name"/g, 'subtitle="选择名称"'],
  
  // Agent creation labels
  [/label: "Create new agent"/g, 'label: "创建新代理"'],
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

console.log('Starting batch 9 translations...');
const result = processDir(path.join(__dirname, '..', 'src'));
console.log(`\nDone! ${result.totalReplacements} replacements in ${result.filesModified} files.`);
