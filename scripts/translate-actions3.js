const fs = require('fs');
const path = require('path');

// Phase 3: Dialog titles and other UI text
const replacements = [
  // Dialog titles
  [/title="Background tasks"/g, 'title="后台任务"'],
  [/title="Select GitHub workflows to install"/g, 'title="选择要安装的 GitHub 工作流"'],
  [/subtitle="We'll create a workflow file in your repository for each one you select\."/g, 'subtitle="我们将为您选择的每个工作流在仓库中创建一个工作流文件。"'],
  [/title="Skills"/g, 'title="技能"'],
  [/subtitle="No skills found"/g, 'subtitle="未找到技能"'],
  [/title="Quick Open"/g, 'title="快速打开"'],
  [/placeholder=\{"Type to search files\\u2026"\}/g, 'placeholder={"输入搜索文件\\u2026"}'],
  [/selectAction="open in editor"/g, 'selectAction="在编辑器中打开"'],
  [/title="Manage MCP servers"/g, 'title="管理 MCP 服务器"'],
  [/title="Import MCP Servers from Claude Desktop"/g, 'title="从 Claude Desktop 导入 MCP 服务器"'],
  [/title="Settings Error"/g, 'title="设置错误"'],
  [/title="Configuration Error"/g, 'title="配置错误"'],
  [/title="Hook details"/g, 'title="Hook 详情"'],
  [/title="Hooks"/g, 'title="Hooks"'],
  [/title="Preferred output style"/g, 'title="首选输出风格"'],
  [/title="Detected a custom API key in your environment"/g, 'title="检测到环境中的自定义 API 密钥"'],
  [/title="Ultraplan ready"/g, 'title="Ultraplan 就绪"'],
  [/title="Remote Control"/g, 'title="远程控制"'],
  [/title="LSP Plugin Recommendation"/g, 'title="LSP 插件推荐"'],
  [/title="Log in to Claude"/g, 'title="登录 Claude"'],
  [/title="Teleport to Repo"/g, 'title="传送到仓库"'],
  [/title="Working Directory Has Changes"/g, 'title="工作目录有未保存的更改"'],
  [/title="Exiting worktree session"/g, 'title="退出工作树会话"'],
  [/title="Computer Use needs macOS permissions"/g, 'title="Computer Use 需要 macOS 权限"'],
  [/title="Computer Use wants to control these apps"/g, 'title="Computer Use 想要控制这些应用"'],
  [/title="Updates to Consumer Terms and Policies"/g, 'title="消费者条款和政策更新"'],
  [/title="Search prompts"/g, 'title="搜索提示"'],
  [/placeholder="Filter history…"/g, 'placeholder="筛选历史…"'],
  [/title="Overview"/g, 'title="概览"'],
  [/title="Models"/g, 'title="模型"'],
  [/title="Mode"/g, 'title="模式"'],
  [/title="Overrides"/g, 'title="覆盖设置"'],
  [/title="Config"/g, 'title="配置"'],
  [/title="Dependencies"/g, 'title="依赖"'],
  // BashTool related
  [/Running in the background/g, '正在后台运行'],
  [/\(No output\)/g, '(无输出)'],
];

// Glob all tsx files
const glob = require('path');
function walkDir(dir) {
  const results = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkDir(fullPath));
    } else if (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts')) {
      results.push(fullPath);
    }
  }
  return results;
}

const srcDir = path.join(process.cwd(), 'src');
const files = walkDir(srcDir);

let totalChanges = 0;
for (const filePath of files) {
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
    const relPath = path.relative(process.cwd(), filePath);
    console.log(`${relPath}: ${fileChanges} replacements`);
    totalChanges += fileChanges;
  }
}
console.log(`Total: ${totalChanges} replacements across ${files.length} files scanned`);
