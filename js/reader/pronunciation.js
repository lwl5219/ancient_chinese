  function lookup(ch) {
    if (!state.dict) return { pending: true };
    return state.dict[ch] || null;
  }

  function normalizePy(py) {
    return String(py || "").replace(/\u0261/g, "g").replace(/\u014b/g, "ng").replace(/\s+/g, " ").trim();
  }

  function syllables(py) {
    const n = normalizePy(py);
    if (!n) return [];
    const re = /(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüaeiou]+(?:ng|n|r)?/gi;
    const out = [];
    n.split(/[\s·]+/).filter(Boolean).forEach(function (piece) {
      const found = piece.match(re) || [];
      if (found.length && found.join("") === piece) out.push.apply(out, found);
      else out.push(piece);
    });
    return out;
  }

  function charPinyin(ch) {
    if (state.view === "piece" && state.piece && state.piece.readings) {
      return normalizePy(state.piece.readings[ch]);
    }
    const info = lookup(ch);
    if (!info || info.pending) return "";
    return normalizePy(info.py);
  }

  function readingOf(tok) {
    const chars = Array.from(tok.t);
    const curated = syllables(tok.py);
    if (curated.length === chars.length) {
      const source = tok.level === "sentence" ? "sentence" : tok.level === "title" ? "title" : "dict";
      return { parts: curated, source: source, text: curated.join(" ") };
    }
    if (chars.length === 1 && curated.length) {
      const text = curated.join(" ");
      const source = tok.level === "sentence" ? "sentence" : tok.level === "title" ? "title" : "dict";
      return { parts: [text], source: source, text: text };
    }
    if (curated.length && tok.level === "sentence") {
      const parts = chars.map(function (ch, i) { return curated[i] || charPinyin(ch); });
      return { parts: parts, source: "sentence", text: parts.filter(Boolean).join(" ") };
    }
    const parts = chars.map(charPinyin);
    return { parts: parts, source: parts.some(Boolean) ? "dict" : "", text: parts.filter(Boolean).join(" ") };
  }

  function samePy(a, b) {
    return normalizePy(a).toLowerCase() === normalizePy(b).toLowerCase();
  }

  function shownChars(tok) {
    const trad = Array.from(tok.t);
    const simp = Array.from(tok.s || tok.t);
    if (state.progress.font === "t" || simp.length !== trad.length) return trad;
    return simp;
  }
