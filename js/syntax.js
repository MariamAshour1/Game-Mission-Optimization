/* =========================================================
   LIGHTWEIGHT, SAFE PYTHON SYNTAX HIGHLIGHTER
   Single-pass tokenizer so spans never collide or double-escape.
   ========================================================= */

(function () {
  const KEYWORDS = new Set([
    'def', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not',
    'and', 'or', 'is', 'None', 'True', 'False', 'try', 'except', 'raise',
    'import', 'from', 'as', 'break', 'continue', 'lambda', 'pass', 'assert',
  ]);

  const BUILTINS = new Set([
    'len', 'range', 'sum', 'max', 'min', 'sorted', 'set', 'int', 'float',
    'str', 'print', 'ValueError', 'AssertionError', 'list', 'dict',
  ]);

  function escapeHtml(s) {
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // Token regex: comments | triple-quoted strings | f/strings | numbers | identifiers
  const TOKEN_RE = /(#.*$)|("""[\s\S]*?"""|'''[\s\S]*?''')|(f?"(?:\\.|[^"\\])*"|f?'(?:\\.|[^'\\])*')|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_][A-Za-z0-9_]*)\b/gm;

  function highlightLine(line, prevWord) {
    let out = '';
    let lastIndex = 0;
    TOKEN_RE.lastIndex = 0;
    let m;

    while ((m = TOKEN_RE.exec(line)) !== null) {
      if (m.index > lastIndex) {
        out += escapeHtml(line.slice(lastIndex, m.index));
      }
      const [full, cmt, triStr, str, num, ident] = m;
      if (cmt) {
        out += `<span class="tok-cmt">${escapeHtml(cmt)}</span>`;
      } else if (triStr || str) {
        out += `<span class="tok-str">${escapeHtml(triStr || str)}</span>`;
      } else if (num) {
        out += `<span class="tok-num">${escapeHtml(num)}</span>`;
      } else if (ident) {
        if (KEYWORDS.has(ident)) {
          out += `<span class="tok-kw">${ident}</span>`;
          prevWord = ident;
        } else if (prevWord === 'def') {
          out += `<span class="tok-fn">${ident}</span>`;
          prevWord = '';
        } else if (BUILTINS.has(ident)) {
          out += `<span class="tok-bi">${ident}</span>`;
          prevWord = '';
        } else {
          out += escapeHtml(ident);
          prevWord = '';
        }
      }
      lastIndex = TOKEN_RE.lastIndex;
    }

    if (lastIndex < line.length) {
      out += escapeHtml(line.slice(lastIndex));
    }
    return out;
  }

  function renderHighlightedTable(source) {
    const lines = source.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n');
    const rows = lines.map((line, i) => {
      return `<tr><td class="ln">${i + 1}</td><td class="src">${highlightLine(line, '') || ' '}</td></tr>`;
    });
    return `<table class="code-table"><tbody>${rows.join('')}</tbody></table>`;
  }

  window.renderHighlightedPython = renderHighlightedTable;
})();
