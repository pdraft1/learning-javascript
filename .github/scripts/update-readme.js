const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '../..');
const README_PATH = path.join(ROOT_DIR, 'README.md');

const IGNORE_NAMES = new Set(['.git', 'node_modules', '.DS_Store']);

const PLANNED_LESSONS = [
  '01-foundations/01-script-tags-and-console.html',
  '01-foundations/02-variables-and-types.html',
  '01-foundations/03-operators-and-strings.html',
  '02-control-and-data/01-conditionals.html',
  '02-control-and-data/02-loops.html',
  '02-control-and-data/03-arrays-basics.html',
  '02-control-and-data/04-objects-basics.html',
  '03-functions-and-dom/01-functions-and-scope.html',
  '03-functions-and-dom/02-dom-selectors-and-text.html',
  '03-functions-and-dom/03-events-and-forms.html',
  '04-modern-js-and-async/01-array-methods-and-destructuring.html',
  '04-modern-js-and-async/02-fetch-and-promises.html',
  '04-modern-js-and-async/03-async-await-and-errors.html',
  '05-capstone/01-todo-and-storage.html',
];

function buildTree(dir, prefix = '') {
  const entries = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => !IGNORE_NAMES.has(entry.name))
    .sort((a, b) => {
      if (a.isDirectory() && !b.isDirectory()) return -1;
      if (!a.isDirectory() && b.isDirectory()) return 1;
      return a.name.localeCompare(b.name);
    });

  const lines = [];
  entries.forEach((entry, index) => {
    const isLast = index === entries.length - 1;
    const connector = isLast ? '└── ' : '├── ';
    const childPrefix = isLast ? '    ' : '│   ';
    const displayName = entry.isDirectory() ? `${entry.name}/` : entry.name;

    lines.push(`${prefix}${connector}${displayName}`);

    if (entry.isDirectory()) {
      lines.push(...buildTree(path.join(dir, entry.name), prefix + childPrefix));
    }
  });

  return lines;
}

function escapeTableCell(value) {
  return String(value).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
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

  return {
    lessonTitle: lessonTitle ? escapeTableCell(lessonTitle) : null,
    goal: escapeTableCell(goal),
  };
}

function formatFolderLabel(folderName) {
  return folderName
    .replace(/^\d{2}-/, '')
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function renderProgressBar(completed, total, width = 14) {
  if (total === 0) return `[${'░'.repeat(width)}] 0%`;
  const ratio = Math.min(1, Math.max(0, completed / total));
  const filled = Math.round(ratio * width);
  const pct = Math.round(ratio * 100);
  return `[${'█'.repeat(filled)}${'░'.repeat(width - filled)}] ${pct}%`;
}

function buildPlan() {
  const milestoneDirs = fs
    .readdirSync(ROOT_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^\d{2}-/.test(entry.name))
    .sort((a, b) => a.name.localeCompare(b.name));

  const foundLessons = new Set();
  const sections = [];
  let totalLessons = 0;

  for (const dir of milestoneDirs) {
    const dirPath = path.join(ROOT_DIR, dir.name);
    const htmlFiles = fs
      .readdirSync(dirPath, { withFileTypes: true })
      .filter((f) => f.isFile() && f.name.endsWith('.html'))
      .sort((a, b) => a.name.localeCompare(b.name));

    if (htmlFiles.length === 0) continue;

    const folderLabel = formatFolderLabel(dir.name);
    const lines = [
      `### 📁 \`${dir.name}/\` — ${folderLabel}`,
      '',
      '| Lesson | File | Goal |',
      '| :--- | :--- | :--- |',
    ];

    for (const file of htmlFiles) {
      totalLessons++;
      const relPath = `${dir.name}/${file.name}`;
      foundLessons.add(relPath);
      const { lessonTitle, goal } = extractLessonMetadata(path.join(dirPath, file.name));
      const displayTitle = lessonTitle || file.name.replace(/\.html$/i, '');
      lines.push(`| **${displayTitle}** | [\`${file.name}\`](./${relPath}) | ${goal} |`);
    }

    sections.push(lines.join('\n'));
  }

  const plannedSet = new Set(PLANNED_LESSONS);
  const completedPlanned = PLANNED_LESSONS.filter((p) => foundLessons.has(p)).length;
  const bonusCount = [...foundLessons].filter((p) => !plannedSet.has(p)).length;
  const bar = renderProgressBar(completedPlanned, PLANNED_LESSONS.length);

  const summaryParts = [
    `**Roadmap Progress:** ${bar} (${completedPlanned}/${PLANNED_LESSONS.length} planned lessons)`,
    `**Uploaded Lesson Files:** ${totalLessons}${bonusCount > 0 ? ` (includes ${bonusCount} bonus)` : ''}`,
  ];

  if (sections.length === 0) {
    return (
      `${summaryParts.join(' · ')}\n\n` +
      '*No lessons added yet. Add your first `.html` file inside a milestone folder (for example, `01-foundations/01-script-tags-and-console.html`) to populate the learning plan automatically.*'
    );
  }

  return `${summaryParts.join(' · ')}\n\n${sections.join('\n\n')}`;
}

function replaceSection(content, markerName, newBody) {
  const startTag = `<!-- ${markerName}:START -->`;
  const endTag = `<!-- ${markerName}:END -->`;
  const regex = new RegExp(`${startTag}[\\s\\S]*?${endTag}`);

  if (!regex.test(content)) {
    throw new Error(`Markers ${startTag} and ${endTag} not found in README.md`);
  }

  return content.replace(regex, () => `${startTag}\n${newBody}\n${endTag}`);
}

function main() {
  let readme = fs.readFileSync(README_PATH, 'utf8');

  const treeMarkdown = ['```text', 'learning-javascript/', ...buildTree(ROOT_DIR), '```'].join('\n');
  const planMarkdown = buildPlan();

  readme = replaceSection(readme, 'TREE', treeMarkdown);
  readme = replaceSection(readme, 'PLAN', planMarkdown);

  fs.writeFileSync(README_PATH, readme, 'utf8');
  console.log('README.md updated successfully.');
}

main();


