const fs = require('fs');
const path = require('path');

// Batch 6: Message text, plan mode labels, other remaining visible text
const replacements = [
  // PermissionPrompt placeholders
  [/accept: 'tell Claude what to do next'/g, "accept: '告诉 Claude 接下来做什么'"],
  [/reject: 'tell Claude what to do differently'/g, "reject: '告诉 Claude 应该怎么做'"],
  
  // EnterPlanModePermissionRequest
  [/label: "Yes, enter plan mode"/g, 'label: "是，进入计划模式"'],
  [/label: "No, start implementing now"/g, 'label: "否，立即开始实现"'],
  
  // SubmitQuestionsView
  [/label: "Submit answers"/g, 'label: "提交回答"'],
  
  // ComputerUseApproval
  [/label: "Open System Settings \\u2192 Accessibility"/g, 'label: "打开系统设置 → 辅助功能"'],
  [/label: "Open System Settings → Accessibility"/g, 'label: "打开系统设置 → 辅助功能"'],
  [/label: "Open System Settings \\u2192 Screen Recording"/g, 'label: "打开系统设置 → 屏幕录制"'],
  [/label: "Open System Settings → Screen Recording"/g, 'label: "打开系统设置 → 屏幕录制"'],
  [/label: "Try again"/g, 'label: "重试"'],
  
  // QuestionView
  [/label: "Other"/g, 'label: "其他"'],
  
  // PlanApprovalMessage
  [/>Feedback: \{/g, '>反馈: {'],
  [/Please revise your plan based on the feedback and call ExitPlanMode again\./g, '请根据反馈修改您的计划，然后重新调用 ExitPlanMode。'],
  [/response\.feedback \|\| 'Please revise your plan'/g, "response.feedback || '请修改您的计划'"],
  
  // AdvisorMessage
  [/Advisor has reviewed the conversation and will apply the feedback/g, '顾问已审查对话并将应用反馈'],
  
  // UserToolErrorMessage
  [/Denied by auto mode classifier/g, '被自动模式分类器拒绝'],
  [/\/feedback if incorrect/g, '/feedback 如有误'],
  
  // RemoteSessionProgress
  [/>done</g, '>完成<'],
  
  // BackgroundTask agent text  
  [/plural\(task\.agentCount, "agent"\)/g, 'plural(task.agentCount, "个代理")'],
  
  // Grove.tsx accept terms
  [/Accept terms · Help improve Claude: OFF \(for emails with your domain\)/g, '接受条款 · 帮助改进 Claude: 关闭（针对您域名的邮箱）'],
  [/Accept terms · Help improve Claude: ON/g, '接受条款 · 帮助改进 Claude: 开启'],
  [/Accept terms · Help improve Claude: OFF/g, '接受条款 · 帮助改进 Claude: 关闭'],

  // Sandbox permission request labels
  [/label: "Use Docker sandbox"/g, 'label: "使用 Docker 沙箱"'],
  [/label: "Proceed without sandbox"/g, 'label: "不使用沙箱继续"'],
  [/label: "Don't sandbox"/g, 'label: "不使用沙箱"'],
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

console.log('Starting batch 6 translations...');
const result = processDir(path.join(__dirname, '..', 'src'));
console.log(`\nDone! ${result.totalReplacements} replacements in ${result.filesModified} files.`);
