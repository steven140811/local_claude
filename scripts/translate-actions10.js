const fs = require('fs');
const path = require('path');

// Batch 10: Agent wizard options, Grove terms, remaining
const replacements = [
  // Grove - accept terms with xB7
  [/label: "Accept terms \\xB7 Help improve Claude: OFF \(for emails with your domain\)"/g, 'label: "接受条款 · 帮助改进 Claude: 关闭（针对您域名的邮箱）"'],
  [/label: "Accept terms \\xB7 Help improve Claude: ON"/g, 'label: "接受条款 · 帮助改进 Claude: 开启"'],
  [/label: "Accept terms \\xB7 Help improve Claude: OFF"/g, 'label: "接受条款 · 帮助改进 Claude: 关闭"'],
  
  // AgentsMenu delete confirm
  [/label: "Yes, delete"/g, 'label: "是，删除"'],
  [/label: "No, cancel"/g, 'label: "否，取消"'],
  
  // ToolSelector
  [/label: "Individual Tools:"/g, 'label: "单独工具："'],
  
  // LocationStep
  [/label: "Project \(\.claude\/agents\/\)"/g, 'label: "项目 (.claude/agents/)"'],
  [/label: "Personal \(~\/\.claude\/agents\/\)"/g, 'label: "个人 (~/.claude/agents/)"'],
  
  // MethodStep  
  [/label: "Generate with Claude \(recommended\)"/g, 'label: "使用 Claude 生成（推荐）"'],
  [/label: "Manual configuration"/g, 'label: "手动配置"'],
  
  // MemoryStep
  [/label: "User scope \(~\/\.claude\/agent-memory\/\) \(Recommended\)"/g, 'label: "用户范围 (~/.claude/agent-memory/)（推荐）"'],
  [/label: "None \(no persistent memory\)"/g, 'label: "无（不持久化记忆）"'],
  [/label: "Project scope \(\.claude\/agent-memory\/\) \(Recommended\)"/g, 'label: "项目范围 (.claude/agent-memory/)（推荐）"'],
  [/label: "Project scope \(\.claude\/agent-memory\/\)"/g, 'label: "项目范围 (.claude/agent-memory/)"'],
  [/label: "Local scope \(\.claude\/agent-memory-local\/\)"/g, 'label: "本地范围 (.claude/agent-memory-local/)"'],
  [/label: "User scope \(~\/\.claude\/agent-memory\/\)"/g, 'label: "用户范围 (~/.claude/agent-memory/)"'],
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

console.log('Starting batch 10 translations...');
const result = processDir(path.join(__dirname, '..', 'src'));
console.log(`\nDone! ${result.totalReplacements} replacements in ${result.filesModified} files.`);
