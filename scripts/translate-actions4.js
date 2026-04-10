const fs = require('fs');
const path = require('path');

// Phase 4: Remaining descriptions and action labels
const replacements = [
  // description props
  [/description="cancel"/g, 'description="取消"'],
  [/description="go back"/g, 'description="返回"'],
  [/description="expand"/g, 'description="展开"'],
  [/description="search history"/g, 'description="搜索历史"'],
  [/description="retry"/g, 'description="重试"'],
  [/description="stash"/g, 'description="暂存"'],
  [/description="select"/g, 'description="选择"'],

  // action labels in KeyboardShortcutHint
  [/action="search"/g, 'action="搜索"'],
  [/action="skip"/g, 'action="跳过"'],
  [/action="toggle branch"/g, 'action="切换分支"'],
  [/action="preview"/g, 'action="预览"'],
  [/action="rename"/g, 'action="重命名"'],
  [/>Type to Search</g, '>输入搜索<'],
  [/>Type to search</g, '>输入搜索<'],
  
  // LogSelector toggle actions
  [/"show current dir"/g, '"显示当前目录"'],
  [/"all projects"/g, '"所有项目"'],
  [/"current worktree"/g, '"当前工作树"'],
  [/"all worktrees"/g, '"所有工作树"'],
  [/action={`show \$/g, 'action={`显示 $'],
];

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
console.log(`Total: ${totalChanges} replacements`);
