'use strict';

module.exports = {
  slug: 'sql-formatter',
  intro: 'The sqlparse package gives you a formatter for the shell, and the same thing as a library.',
  commands: [
    {
      shell: 'bash',
      needs: ['sqlparse'],
      code: String.raw`sqlformat --reindent --keywords upper --outfile pretty.sql query.sql`,
      note: 'Installing sqlparse gives you the sqlformat command. With a recent sqlparse, --in-place rewrites the file itself.',
    },
    {
      shell: 'python',
      needs: ['sqlparse'],
      code: String.raw`from pathlib import Path
import sqlparse

query = Path("query.sql").read_text(encoding="utf-8")
small = sqlparse.format(query, strip_comments=True, strip_whitespace=True)
Path("query.min.sql").write_text(small, encoding="utf-8")`,
      note: 'Puts the query on one line, with the comments taken out first.',
    },
  ],
  gotcha: 'Joining the lines yourself, with tr or a find and replace, is dangerous when the query has -- comments. Everything after the first one becomes part of the comment, so a query can run without its WHERE clause and give no error.',
};
