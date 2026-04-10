const fs = require('fs');
const path = require('path');

const replacements = [
  [/action="confirm"/g, 'action="确认"'],
  [/action="select"/g, 'action="选择"'],
  [/action="switch"/g, 'action="切换"'],
  [/action="return"/g, 'action="返回"'],
  [/action="tabs"/g, 'action="标签页"'],
  [/action="navigate"/g, 'action="导航"'],
  [/action="cancel"/g, 'action="取消"'],
  [/action="copy"/g, 'action="复制"'],
  [/action="cycle"/g, 'action="切换"'],
  [/action="manage"/g, 'action="管理"'],
  [/action="interrupt"/g, 'action="中断"'],
  [/action="stop"/g, 'action="停止"'],
  [/action="close"/g, 'action="关闭"'],
  [/action="go back"/g, 'action="返回"'],
  [/action="foreground"/g, 'action="前台"'],
  [/action="teleport"/g, 'action="传送"'],
  [/action="run in background"/g, 'action="后台运行"'],
  [/action="complete"/g, 'action="补全"'],
  [/action="add"/g, 'action="添加"'],
  [/action="expand"/g, 'action="展开"'],
  [/action="toggle"/g, 'action="切换"'],
  [/action="resume"/g, 'action="恢复"'],
  [/action="background"/g, 'action="后台"'],
  [/action="unset"/g, 'action="清除"'],
  [/description="cancel"/g, 'description="取消"'],
  [/description="close"/g, 'description="关闭"'],
  [/description="clear"/g, 'description="清除"'],
  [/description="change"/g, 'description="修改"'],
  [/description="save"/g, 'description="保存"'],
  [/description="back"/g, 'description="返回"'],
  [/description="reject all"/g, 'description="全部拒绝"'],
  [/description="disable external includes"/g, 'description="禁用外部引用"'],
];

const files = [
  'src/components/Settings/Config.tsx',
  'src/components/mcp/MCPAgentServerMenu.tsx',
  'src/components/mcp/MCPStdioServerMenu.tsx',
  'src/components/mcp/MCPRemoteServerMenu.tsx',
  'src/components/mcp/MCPToolListView.tsx',
  'src/components/mcp/MCPListPanel.tsx',
  'src/components/mcp/ElicitationDialog.tsx',
  'src/components/RemoteEnvironmentDialog.tsx',
  'src/components/WorkflowMultiselectDialog.tsx',
  'src/components/TeammateViewHeader.tsx',
  'src/components/tasks/BackgroundTaskStatus.tsx',
  'src/components/tasks/InProcessTeammateDetailDialog.tsx',
  'src/components/tasks/RemoteSessionDetailDialog.tsx',
  'src/components/tasks/ShellDetailDialog.tsx',
  'src/components/tasks/DreamDetailDialog.tsx',
  'src/components/tasks/AsyncAgentDetailDialog.tsx',
  'src/components/wizard/WizardNavigationFooter.tsx',
  'src/components/SessionPreview.tsx',
  'src/components/SessionBackgroundHint.tsx',
  'src/components/ResumeTask.tsx',
  'src/components/MCPServerMultiselectDialog.tsx',
  'src/components/MCPServerDesktopImportDialog.tsx',
  'src/utils/autoRunIssue.tsx',
  'src/tools/PowerShellTool/UI.tsx',
  'src/tools/BashTool/BashToolResultMessage.tsx',
  'src/tools/BashTool/UI.tsx',
  'src/tools/AgentTool/UI.tsx',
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
