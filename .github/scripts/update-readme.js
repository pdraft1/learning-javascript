const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '../..');
const README_PATH = path.join(ROOT_DIR, 'README.md');

const IGNORE_DIRS = new Set(['.git', 'node_modules', '.DS_Store']);

function buildTree(dir, prefix = '') {
  const entries = fs.readdirSync(dir, { withFileTypes: true })
    .filter(entry => !IGNORE_DIRS.has(entry.name))
    .sort((a, b) => {
      if (a.isDirectory() && !b.isDirectory()) return -1;
      if (!a.isDirectory() && b.isDirectory()) return 1;
      return a.name.localeCompare(b.name);
    });

  let lines = [];
  entries.forEach((entry, index) => {
    const isLast = index === entries.length - 1;
    const connector = isLast ? '└── ' : '├── ';
    const childPrefix = isLast ? '    ' : '│   ';
    const displayName = entry.isDirectory() ? `${entry.name}/` : entry.name;

    lines.push(`${prefix}${connector}${displayName}`);

    if (entry.isDirectory()) {
      lines = lines.concat(buildTree(path.join(dir, entry.name), prefix + childPrefix));
    }
  });

  return lines;
}

function extractLessonMetadata(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const commentMatch = content.match(/<!--[\s\S]*?-->/);
  let lessonTitle = null;
  let goal = 'No goal specified.';

  if (commentMatch) {
    const commentBlock = commentMatch[0];
    const lessonMatch = commentBlock.match(/Lesson:\s*(.+)/i);
    const goalMatch = commentBlock.match(/Goal:\s*(.+)/i);

    if (lessonMatch) lessonTitle = lessonMatch[1].trim();
    if (goalMatch) goal = goalMatch[1].trim();
  }

  return { lessonTitle, goal };
}

function buildPlan() {
  const milestoneDirs = fs.readdirSync(ROOT_DIR, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && /^\d{2}-/.test(entry.name))
    .sort((a, b) => a.name.localeCompare(b.name));

  if (milestoneDirs.length === 0) {
    return '*No lessons added yet. Add your first `.html` file inside a milestone folder (e.g., `01-foundations/`) to populate the learning plan automatically.*';
  }

  let sections = [];
  let totalLessons = 0;

  for (const dir of milestoneDirs) {
    const dirPath = path.join(ROOT_DIR, dir.name);
    const htmlFiles = fs.readdirSync(dirPath, { withFileTypes: true })
      .filter(f => f.isFile() && f.name.endsWith('.html'))
      .sort((a, b) => a.name.localeCompare(b.name));

    if (htmlFiles.length === 0) continue;

    const folderLabel = dir.name
      .replace(/^\d{2}-/, '')
      .split('-')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

    sections.push(`### 📁 \`${dir.name}/\` — ${folderLabel}`);
    sections.push('');
    sections.push('| Lesson | File | Goal |');
    sections.push('| :--- | :--- | :--- |');

    for (const file of htmlFiles) {
      totalLessons++;
      const relPath = `${dir.name}/${file.name}`;
      const { lessonTitle, goal } = extractLessonMetadata(path.join(dirPath, file.name));
      const displayTitle = lessonTitle || file.name.replace('.html', '');
      sections.push(`| **${displayTitle}** | [\`${file.name}\`](./${relPath}) | ${goal} |`);
    }

    sections.push('');
  }

  if (totalLessons === 0) {
    return '*No `.html` lessons found inside milestone folders yet.*';
  }

  const summary = `**Total Completed Lessons:** ${totalLessons}\n\n`;
  return summary + sections.join('\n').trim();
}

function replaceSection(content, markerName, newBody) {
  const startTag = `<!-- ${markerName}:START -->`;
  const endTag = `<!-- ${markerName}:END -->`;
  const regex = new RegExp(`${startTag}[\\s\\S]*?${endTag}`);

  if (!regex.test(content)) {
    throw new Error(`Markers ${startTag} and ${endTag} not found in README.md`);
  }

  return content.replace(regex, `${startTag}\n${newBody}\n${endTag}`);
}

function main() {
  let readme = fs.readFileSync(README_PATH, 'utf8');

  const treeLines = ['```text', 'learning-javascript/', ...buildTree(ROOT_DIR), '```'];
  const planMarkdown = buildPlan();

  readme = replaceSection(readme, 'TREE', treeLines.join('\n'));
  readme = replaceSection(readme, 'PLAN', planMarkdown);

  fs.writeFileSync(README_PATH, readme, 'utf8');
  console.log('README.md updated successfully.');
}

main();
