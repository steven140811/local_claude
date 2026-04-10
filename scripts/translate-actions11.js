const fs = require('fs');
const path = require('path');

// Batch 11: Commands labels
const replacements = [
  // thinkback
  [/label: "Play animation"/g, 'label: "播放动画"'],
  [/label: "Edit content"/g, 'label: "编辑内容"'],
  [/label: "Fix errors"/g, 'label: "修复错误"'],
  [/label: "Regenerate"/g, 'label: "重新生成"'],
  [/label: "Let's go!"/g, 'label: "开始！"'],
  
  // tag
  [/label: "Yes, remove tag"/g, 'label: "是，移除标签"'],
  [/label: "No, keep tag"/g, 'label: "否，保留标签"'],
  
  // UltrareviewOverageDialog
  [/label: "Proceed with Extra Usage billing"/g, 'label: "继续使用额外用量计费"'],
  
  // rate-limit-options
  [/label: "Upgrade your plan"/g, 'label: "升级您的方案"'],
  [/label: "Stop and wait for limit to reset"/g, 'label: "停止并等待限制重置"'],
  
  // install-github-app
  [/label: "Update workflow file with latest version"/g, 'label: "更新工作流文件到最新版本"'],
  [/label: "Skip workflow update \(configure secrets only\)"/g, 'label: "跳过工作流更新（仅配置密钥）"'],
  [/label: "Exit without making changes"/g, 'label: "退出，不做更改"'],
  
  // insights time periods
  [/label: "Morning \(6-12\)"/g, 'label: "上午 (6-12)"'],
  [/label: "Afternoon \(12-18\)"/g, 'label: "下午 (12-18)"'],
  [/label: "Evening \(18-24\)"/g, 'label: "晚上 (18-24)"'],
  [/label: "Night \(0-6\)"/g, 'label: "深夜 (0-6)"'],
  
  // ide
  [/label: "None"/g, 'label: "无"'],
  
  // copy
  [/label: "Full response"/g, 'label: "完整回复"'],
  
  // chrome
  [/label: "Install Chrome extension"/g, 'label: "安装 Chrome 扩展"'],
  
  // Always copy full response (already translated in batch 5)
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

console.log('Starting batch 11 translations...');
const result = processDir(path.join(__dirname, '..', 'src'));
console.log(`\nDone! ${result.totalReplacements} replacements in ${result.filesModified} files.`);
