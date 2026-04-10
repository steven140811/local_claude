const fs = require('fs');
const path = require('path');

// Phase 2: Translate "Press ... again to exit" and other common patterns
const replacements = [
  // "Press {exitState.keyName} again to exit" patterns
  [/Press \{exitState\.keyName\} again to exit/g, '再次按 {exitState.keyName} 退出'],
  // "Esc to cancel" patterns  
  [/>Esc to cancel</g, '>Esc 取消<'],
  // "Enter to confirm · Esc to cancel"
  [/>Enter to confirm · Esc to cancel</g, '>Enter 确认 · Esc 取消<'],
  // "Enter to confirm · Esc to exit"
  [/>Enter to confirm · Esc to exit</g, '>Enter 确认 · Esc 退出<'],
  // "Enter to submit · Esc to cancel"
  [/>Enter to submit · Esc to cancel</g, '>Enter 提交 · Esc 取消<'],
  // "Enter to copy link · Esc to cancel"
  [/>Enter to copy link · Esc to cancel</g, '>Enter 复制链接 · Esc 取消<'],
  // description="go back"
  [/description="go back"/g, 'description="返回"'],
  // action="save" (for KeyboardShortcutHint)
  [/action="save"/g, 'action="保存"'],
  // Searching with Claude
  [/>Searching with Claude…</g, '>正在搜索…<'],
  // "← back" in diff dialog
  [/>← back</g, '>← 返回<'],
  // source/select/view/close in diff dialog
  [/>←\/→ source</g, '>←/→ 来源<'],
  [/>↑\/↓ select</g, '>↑/↓ 选择<'],
  [/>Enter view</g, '>Enter 查看<'],
  // "Esc cancel" standalone
  [/>\{dismissShortcut\} close</g, '>{dismissShortcut} 关闭<'],
  // Remote session details
  [/title="Remote session details"/g, 'title="远程会话详情"'],
  // MCP server requests your input
  [/MCP server \\u201c/g, 'MCP 服务器 \\u201c'],
  [/\\u201d requests your input/g, '\\u201d 请求输入'],
  [/\\u201d \\u2014 waiting for completion/g, '\\u201d \\u2014 等待完成'],
  // Submit Feedback
  [/title="Submit Feedback \/ Bug Report"/g, 'title="提交反馈 / 错误报告"'],
  // auto-updates dialog texts
  [/title="Enable Auto-Updates"/g, 'title="启用自动更新"'],
  [/'Enable with latest channel'/g, "'使用最新通道启用'"],
  [/'Enable with stable channel'/g, "'使用稳定通道启用'"],
  // anytime 
  [/>Press <KeyboardShortcutHint shortcut="Esc" action="取消" \/> anytime</g, '>随时按 Esc 取消<'],
];

const files = [
  'src/components/permissions/rules/PermissionRuleList.tsx',
  'src/components/permissions/rules/AddWorkspaceDirectory.tsx',
  'src/components/permissions/rules/PermissionRuleInput.tsx',
  'src/components/mcp/MCPStdioServerMenu.tsx',
  'src/components/mcp/MCPToolListView.tsx',
  'src/components/mcp/MCPToolDetailView.tsx',
  'src/components/mcp/ElicitationDialog.tsx',
  'src/components/mcp/MCPListPanel.tsx',
  'src/components/MessageSelector.tsx',
  'src/components/Passes/Passes.tsx',
  'src/components/WorkflowMultiselectDialog.tsx',
  'src/components/TrustDialog/TrustDialog.tsx',
  'src/components/tasks/AsyncAgentDetailDialog.tsx',
  'src/components/tasks/DreamDetailDialog.tsx',
  'src/components/tasks/InProcessTeammateDetailDialog.tsx',
  'src/components/tasks/RemoteSessionDetailDialog.tsx',
  'src/components/tasks/BackgroundTasksDialog.tsx',
  'src/components/tasks/ShellDetailDialog.tsx',
  'src/components/ManagedSettingsSecurityDialog/ManagedSettingsSecurityDialog.tsx',
  'src/components/LogSelector.tsx',
  'src/components/grove/Grove.tsx',
  'src/components/Feedback.tsx',
  'src/commands/login/login.tsx',
  'src/components/ExportDialog.tsx',
  'src/components/diff/DiffDialog.tsx',
  'src/components/SessionPreview.tsx',
  'src/components/ResumeTask.tsx',
  'src/components/RemoteEnvironmentDialog.tsx',
  'src/utils/autoRunIssue.tsx',
  'src/utils/swarm/It2SetupPrompt.tsx',
  'src/components/Settings/Config.tsx',
];

let totalChanges = 0;
for (const file of files) {
  const filePath = path.join(process.cwd(), file);
  if (!fs.existsSync(filePath)) {
    console.log(`SKIP: ${file} not found`);
    continue;
  }
  let content = fs.readFileSync(filePath, 'utf8');
  let fileChanges = 0;
  for (const [pattern, replacement] of replacements) {
    const matches = content.match(pattern);
    if (matches) {
      fileChanges += matches.length;
      content = content.replace(pattern, replacement);
    }
  }
  if (fileChanges > 0) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`${file}: ${fileChanges} replacements`);
    totalChanges += fileChanges;
  }
}
console.log(`Total: ${totalChanges} replacements`);
