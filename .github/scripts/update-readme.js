const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const README_PATH = path.join(ROOT, 'README.md');

const PLAN = [
  {
    folder: '01-foundations',
    title: '01. Foundations',
    target: 'How JS executes alongside HTML, variables, types, and basic operators.',
    lessons: [
      { file: '01-script-tags-and-console.html', desc: 'Script placement, `console.log`, and comments' },
      { file: '02-variables-and-types.html', desc: '`const`, `let`, primitives, and `typeof`' },
      { file: '03-operators-and-strings.html', desc: 'Math, comparisons, template literals, and coercion' },
    ],
  },
  {
    folder: '02-control-and-data',
    title: '02. Control & Data',
    target: 'Branching, iteration, and modeling data with arrays and objects.',
    lessons: [
      { file: '01-conditionals.html', desc: '`if`/`else`, `switch`, and truthiness' },
      { file: '02-loops.html', desc: '`for`, `while`, `for...of`, and break/continue' },
      { file: '03-arrays-basics.html', desc: 'Indexing, `push`/`pop`, and iteration' },
      { file: '04-objects-basics.html', desc: 'Properties, methods, and reference behavior' },
    ],
  },
  {
    folder: '03-functions-and-dom',
    title: '03. Functions & DOM',
    target: 'Wiring user actions and forms to dynamic page updates.',
    lessons: [
      { file: '01-functions-and-scope.html', desc: 'Declarations, arrow functions, and block scope' },
      { file: '02-dom-selectors-and-text.html', desc: '`querySelector`, `textContent`, and class toggles' },
      { file: '03-events-and-forms.html', desc: '`addEventListener`, input handling, and `preventDefault`' },
    ],
  },
  {
    folder: '04-modern-js-and-async',
    title: '04. Modern JS & Async',
    target: 'Clean data transforms, Promises, and network requests.',
    lessons: [
      { file: '01-array-methods-and-destructuring.html', desc: '`map`, `filter`, `reduce`, spread, and destructuring' },
      { file: '02-fetch-and-promises.html', desc: 'JSON responses and Promise chains' },
      { file: '03-async-await-and-errors.html', desc: '`async`/`await` and `try`/`catch`' },
    ],
  },
  {
    folder: '05-capstone',
    title: '05. Capstone',
    target: 'Shipping a persistent, interactive mini-app.',
    lessons: [
      { file: '01-todo-and-storage.html', desc: 'State-driven UI, `localStorage`, and basic validation' },
    ],
  },
];

function extractGoal(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const match = content.match(/Goal:\s*(.+)/i);
    return match ? match[1].replace(/-->.*$/, '').trim() : null;
  } catch {
    return null;
  }
}

function listFilesRecursive(dirPath, ignoreNames = new Set(['.git', 'node_modules'])) {
  const results = [];
  const entries = fs
    .readdirSync(dirPath, { withFileTypes: true })
    .filter((entry) => !ignoreNames.has(entry.name))
    .sort((a, b) => {
      if (a.isDirectory() && !b.isDirectory()) return -1;
      if (!a.isDirectory() && b.isDirectory()) return 1;
      return a.name.localeCompare(b.name);
    });

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push({
        name: entry.name,
        isDir: true,
        children: listFilesRecursive(fullPath, ignoreNames),
      });
    } else {
      results.push({ name: entry.name, isDir: false, children: [] });
    }
  }
  return results;
}

function renderTreeLines(nodes, prefix = '') {
  const lines = [];
  nodes.forEach((node, idx) => {
    const isLast = idx === nodes.length - 1;
    const connector = isLast ? '└── ' : '├── ';
    const label = node.isDir ? `${node.name}/` : node.name;
    lines.push(`${prefix}${connector}${label}`);
    if (node.isDir && node.children.length > 0) {
      const nextPrefix = prefix + (isLast ? '    ' : '│   ');
      lines.push(...renderTreeLines(node.children, nextPrefix));
    }
  });
  return lines;
}

function buildTree() {
  const tree = listFilesRecursive(ROOT);
  const lines = ['learning-javascript/', ...renderTreeLines(tree)];
  return '```text\n' + lines.join('\n') + '\n```';
}

function buildPlanSection() {
  let totalPlanned = 0;
  let totalCompleted = 0;
  const sections = [];

  for (const milestone of PLAN) {
    const folderPath = path.join(ROOT, milestone.folder);
    const existingFiles = fs.existsSync(folderPath)
      ? fs.readdirSync(folderPath).filter((f) => f.endsWith('.html')).sort()
      : [];

    const plannedSet = new Set(milestone.lessons.map((l) => l.file));
    const lines = [`### ${milestone.title}`, `> Target: ${milestone.target}`, ''];

    for (const lesson of milestone.lessons) {
      totalPlanned++;
      const exists = existingFiles.includes(lesson.file);
      const relPath = `${milestone.folder}/${lesson.file}`;
      if (exists) {
        totalCompleted++;
        const customGoal = extractGoal(path.join(folderPath, lesson.file));
        const desc = customGoal || lesson.desc;
        lines.push(`- [x] [\`${relPath}\`](${relPath}) — ${desc}`);
      } else {
        lines.push(`- [ ] \`${relPath}\` — ${lesson.desc}`);
      }
    }

    const extraFiles = existingFiles.filter((f) => !plannedSet.has(f));
    for (const file of extraFiles) {
      totalPlanned++;
      totalCompleted++;
      const relPath = `${milestone.folder}/${file}`;
      const customGoal = extractGoal(path.join(folderPath, file));
      const desc = customGoal || 'Extra practice lesson';
      lines.push(`- [x] [\`${relPath}\`](${relPath}) — ${desc}`);
    }

    sections.push(lines.join('\n'));
  }

  const pct = totalPlanned === 0 ? 0 : Math.round((totalCompleted / totalPlanned) * 100);
  const header = `**Progress:** ${totalCompleted} / ${totalPlanned} lessons completed (**${pct}%**)`;
  return `${header}\n\n${sections.join('\n\n')}`;
}

function replaceBlock(content, marker, replacement) {
  const start = `<!-- ${marker}:START -->`;
  const end = `<!-- ${marker}:END -->`;
  const regex = new RegExp(`${start}[\\s\\S]*?${end}`, 'm');
  if (!regex.test(content)) {
    throw new Error(`Missing markers: ${start} / ${end} in README.md`);
  }
  return content.replace(regex, `${start}\n${replacement}\n${end}`);
}

let readme = fs.readFileSync(README_PATH, 'utf8');
readme = replaceBlock(readme, 'TREE', buildTree());
readme = replaceBlock(readme, 'PLAN', buildPlanSection());
fs.writeFileSync(README_PATH, readme, 'utf8');
console.log('README.md updated successfully.');
