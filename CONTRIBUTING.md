# Contributing to `learning-javascript`

Thanks for helping make this repository clearer for beginners! Whether you spotted a typo, got stuck on an exercise, or want to share a bonus practice file, contributions are welcome.

## Ways to Contribute

### 1. Ask a question or report a typo
- Open an issue using the **Lesson Question or Solution** template.
- Include the lesson path (for example, `01-foundations/01-script-tags-and-console.html`) and any DevTools Console error you saw.
- For quick typo fixes, you can also click the pencil icon on any file directly in GitHub and open a pull request.

### 2. Share a bonus practice file
- Place your file inside the matching milestone folder (`01-foundations/`, `02-control-and-data/`, `03-functions-and-dom/`, `04-modern-js-and-async/`, or `05-capstone/`).
- Use zero-padded `kebab-case` filenames (for example, `01-foundations/04-console-challenges.html`).
- Keep the file self-contained (HTML + `<script>` in one file) so anyone can open it directly in a browser with no build step.
- Add a top comment with a `Goal:` line so the automated GitHub Action adds your description to `README.md`:

```html
<!--
  Lesson: 04 - Console Challenges
  Goal: Practice console.table() and string formatting with three mini-exercises.
-->
```

## Pull Request Checklist

- [ ] Filename uses lowercase `kebab-case` with a zero-padded numeric prefix.
- [ ] File opens in a browser with no unexpected Console errors.
- [ ] Includes a short `Goal:` comment at the top of the HTML file.
- [ ] Do not manually edit the auto-generated sections inside `<!-- TREE:START -->` or `<!-- PLAN:START -->` in `README.md` — GitHub Actions updates them on pushes/merges to `main`.

## Commit Message Style

Keep commits short and scoped to the folder:

```text
fix(01): correct typo in 01-script-tags-and-console.html
feat(01): add 04-console-challenges.html
```
