const fs = require('fs');
const path = require('path');

// Batch 8: All remaining option labels across components
const replacements = [
  // TeleportError
  [/label: "Login with Claude account"/g, 'label: "使用 Claude 账户登录"'],
  [/label: "Exit"/g, 'label: "退出"'],
  
  // RemoteSessionDetailDialog
  [/label: "Terminate session"/g, 'label: "终止会话"'],
  [/label: "Review in Claude Code on the web"/g, 'label: "在网页版 Claude Code 中查看"'],
  [/label: "Stop ultraplan"/g, 'label: "停止 ultraplan"'],
  [/label: "Stop ultrareview"/g, 'label: "停止 ultrareview"'],
  [/label: "Open in Claude Code on the web"/g, 'label: "在网页版 Claude Code 中打开"'],
  [/label: "Dismiss"/g, 'label: "关闭"'],
  
  // MemoryFileSelector
  [/label: "Open auto-memory folder"/g, 'label: "打开自动记忆文件夹"'],
  [/label: "Open team memory folder"/g, 'label: "打开团队记忆文件夹"'],
  
  // MCPServerApprovalDialog
  [/label: "Use this and all future MCP servers in this project"/g, 'label: "使用此项目中所有当前和未来的 MCP 服务器"'],
  [/label: "Use this MCP server"/g, 'label: "使用此 MCP 服务器"'],
  [/label: "Continue without using this MCP server"/g, 'label: "不使用此 MCP 服务器继续"'],
  
  // ManagedSettingsSecurityDialog
  [/label: "Yes, I trust these settings"/g, 'label: "是，我信任这些设置"'],
  [/label: "No, exit Claude Code"/g, 'label: "否，退出 Claude Code"'],
  
  // InvalidSettingsDialog
  [/label: "Exit and fix manually"/g, 'label: "退出并手动修复"'],
  [/label: "Continue without these settings"/g, 'label: "不使用这些设置继续"'],
  
  // InvalidConfigDialog
  [/label: "Reset with default configuration"/g, 'label: "重置为默认配置"'],
  
  // IdleReturnDialog
  [/label: "Continue this conversation"/g, 'label: "继续此对话"'],
  [/label: "Send message as a new conversation"/g, 'label: "作为新对话发送消息"'],
  [/label: "Don't ask me again"/g, 'label: "不再询问"'],
  
  // PluginHintMenu
  [/label: "No, and don't show plugin installation hints again"/g, 'label: "否，不再显示插件安装提示"'],
  
  // grove Not now
  [/label: "Not now"/g, 'label: "暂时不用"'],
  
  // AgentsMenu
  [/label: "View agent"/g, 'label: "查看代理"'],
  [/label: "Edit agent"/g, 'label: "编辑代理"'],
  [/label: "Delete agent"/g, 'label: "删除代理"'],
  [/label: "Create new agent"/g, 'label: "创建新代理"'],
  
  // ToolSelector
  [/label: "Continue"/g, 'label: "继续"'],
  [/label: "MCP Servers:"/g, 'label: "MCP 服务器："'],
  
  // ClaudeMdExternalIncludesDialog
  [/label: "Approve these files"/g, 'label: "批准这些文件"'],
  [/label: "Skip for now"/g, 'label: "暂时跳过"'],
  
  // RemoteEnvironmentDialog
  [/label: "Switch environment"/g, 'label: "切换环境"'],
  [/label: "Keep current"/g, 'label: "保持当前"'],
  
  // ChannelDowngradeDialog
  [/label: "Cancel"/g, 'label: "取消"'],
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

console.log('Starting batch 8 translations...');
const result = processDir(path.join(__dirname, '..', 'src'));
console.log(`\nDone! ${result.totalReplacements} replacements in ${result.filesModified} files.`);
