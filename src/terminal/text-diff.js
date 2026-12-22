'use strict';

module.exports = {
  slug: 'text-diff',
  intro: 'diff shows which lines changed. If you have git, it can show which words changed, and the files do not need to be in a repository.',
  commands: [
    {
      shell: 'bash',
      needs: [],
      code: String.raw`diff -u draft.txt final.txt`,
      note: 'Lines starting with - are from the first file and lines starting with + are from the second. Add -i to ignore case or -b to ignore changes in spacing.',
    },
    {
      shell: 'bash',
      needs: ['git'],
      code: String.raw`git diff --no-index --word-diff draft.txt final.txt`,
      note: 'Marks [-removed-] and {+added+} words inside the line. This is the one to use for prose.',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`import difflib
from pathlib import Path

old = Path("draft.txt").read_text(encoding="utf-8").splitlines()
new = Path("final.txt").read_text(encoding="utf-8").splitlines()
page = difflib.HtmlDiff(wrapcolumn=70).make_file(old, new, "draft.txt", "final.txt")
Path("changes.html").write_text(page, encoding="utf-8")`,
      note: 'Makes a side-by-side web page with the changes colored in, handy for sending to someone who does not use a terminal.',
    },
  ],
  gotcha: 'If one file was saved on Windows and the other was not, diff can report every single line as changed while the text looks identical. The difference is the invisible line ending. Add --strip-trailing-cr to ignore it.',
};
