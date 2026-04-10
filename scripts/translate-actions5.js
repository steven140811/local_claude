const fs = require('fs');
const path = require('path');

// Batch 5: Option labels, status text, misc visible text
const replacements = [
  // Yes/No option labels
  [/label: "Yes",/g, 'label: "是",'],
  [/label: "No",/g, 'label: "否",'],
  
  // Cancel/Back labels
  [/label: "Cancel",/g, 'label: "取消",'],
  [/label: "Back",/g, 'label: "返回",'],
  
  // description="close"
  [/description="close"/g, 'description="关闭"'],
  
  // BackgroundTasksDialog actions
  [/action="select"/g, 'action="选择"'],
  [/action="view"/g, 'action="查看"'],
  [/action="foreground"/g, 'action="前台"'],
  [/action="stop"/g, 'action="停止"'],
  [/action="stop all agents"/g, 'action="停止所有代理"'],
  [/action="close"/g, 'action="关闭"'],
  
  // Tab to amend
  [/' · Tab to amend'/g, "' · Tab 修改'"],
  [/" · Tab to amend"/g, '" · Tab 修改"'],
  [/" \\xB7 Tab to amend"/g, '" \\xB7 Tab 修改"'],
  [/' \\xB7 Tab to amend'/g, "' \\xB7 Tab 修改'"],
  [/\xB7 Tab to amend/g, '\\xB7 Tab 修改'],
  
  // Done status
  [/label="done"/g, 'label="完成"'],
  [/"completed" \? "done"/g, '"completed" ? "完成"'],
  
  // "done" as status text  
  [/>done</g, '>完成<'],
  
  // Agent count text
  [/plural\(task\.agentCount, "agent"\)/g, 'plural(task.agentCount, "个代理")'],
  
  // Auto-updating
  [/Auto-updating…/g, '正在自动更新…'],
  
  // Notebook edit
  [/operation = edit_mode === "delete" \? "delete" : `\$\{edit_mode\} cell in`/g, 'operation = edit_mode === "delete" ? "删除" : `${edit_mode} 单元格于`'],
  
  // RemoteEnvironmentDialog
  [/message=\{"Updating\\u2026"\}/g, 'message={"更新中…"}'],
  
  // ChannelDowngradeDialog
  [/label: "Allow possible downgrade to stable version"/g, 'label: "允许降级到稳定版本"'],
  
  // Grove accept terms
  [/label: "Accept terms · Help improve Claude: OFF \(for emails with your domain\)"/g, 'label: "接受条款 · 帮助改进 Claude: 关闭（针对您域名的邮箱）"'],
  [/label: "Accept terms · Help improve Claude: ON"/g, 'label: "接受条款 · 帮助改进 Claude: 开启"'],
  [/label: "Accept terms · Help improve Claude: OFF"/g, 'label: "接受条款 · 帮助改进 Claude: 关闭"'],
  
  // Copy command
  [/label: "Always copy full response"/g, 'label: "始终复制完整回复"'],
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

console.log('Starting batch 5 translations...');
const result = processDir(path.join(__dirname, '..', 'src'));
console.log(`\nDone! ${result.totalReplacements} replacements in ${result.filesModified} files.`);
