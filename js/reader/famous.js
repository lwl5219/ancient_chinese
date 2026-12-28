  function famousLines() {
    if (state.view === "piece" && state.piece) return state.piece.famousLines || [];
    return (state.famous && state.famous.lines) || [];
  }

  function simplifiedHan(tokens) {
    return (tokens || []).map(function (tok) {
      if (tok.punct) return "";
      return tok.s || tok.t || "";
    }).join("");
  }

  function matchFamous(pieceId, tokens) {
    const lines = famousLines();
    const han = simplifiedHan(tokens);
    if (!han || han.length < 2) return null;
    let best = null;
    let bestScore = -1;
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (line.pieces && line.pieces.indexOf(pieceId) < 0) continue;
      const quote = String(line.quote || "").replace(/[^\u4e00-\u9fff]/g, "");
      if (quote.length < 3) continue;
      const inside = han.indexOf(quote) >= 0;
      const covers = han.length >= 4 && quote.indexOf(han) >= 0;
      if (!inside && !covers) continue;
      const textHan = String(line.text || "").replace(/[^\u4e00-\u9fff]/g, "");
      let score = quote.length;
      if ((line.comments || []).length) score += 40;
      if (textHan && han.indexOf(textHan) >= 0) score += 4000 + textHan.length;
      else if (textHan && textHan.indexOf(han) >= 0) score += 2000 + han.length;
      if (score > bestScore) {
        best = line;
        bestScore = score;
      }
    }
    return best;
  }

  function appendMarked(parent, tokens, pieceId, translation) {
    const spans = clauseRows(tokens).map(function (row) {
      const span = document.createElement("span");
      span.className = "orig-sent";
      appendTokens(span, row);
      parent.appendChild(span);
      return span;
    });
    decorateFamous(spans, pieceId, translation);
  }

  function combineFamous(hits) {
    if (hits.length === 1) return hits[0];
    const texts = [];
    const verns = [];
    const notes = [];
    const comments = [];
    const seen = {};
    hits.forEach(function (hit) {
      const text = String(hit.text || hit.quote || "").trim();
      if (text && texts.indexOf(text) < 0) texts.push(text);
      const vern = String(hit.vernacular || "").trim();
      if (vern && verns.indexOf(vern) < 0) verns.push(vern);
      const note = String(hit.appreciate || "").trim();
      if (note && notes.indexOf(note) < 0) notes.push(note);
      (hit.comments || []).forEach(function (item) {
        const key = (item.author || "") + "\n" + (item.text || "");
        if (seen[key]) return;
        seen[key] = 1;
        comments.push(item);
      });
    });
    const merged = {};
    const last = hits[hits.length - 1];
    Object.keys(last).forEach(function (key) { merged[key] = last[key]; });
    merged.text = texts.join("");
    merged.quote = merged.text;
    if (verns.length) merged.vernacular = verns.join("");
    if (notes.length) merged.appreciate = notes.join("\n");
    if (comments.length) merged.comments = comments;
    return merged;
  }

  function addFamousButton(anchor, entry, translation) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "famous-mark";
    btn.setAttribute("aria-label", "打开名句赏析");
    btn.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      openLineCard(entry, translation || "");
    });
    const line = anchor.closest && anchor.closest(".verse-line");
    const text = line && line.querySelector(".verse-text");
    if (line && text && anchorIsLast(anchor, text)) {
      btn.classList.add("at-end");
      btn._anchor = anchor;
      line.appendChild(btn);
      return;
    }
    if (anchor.parentNode) anchor.after(btn);
    else anchor.appendChild(btn);
  }

  function anchorIsLast(anchor, text) {
    const zis = text.querySelectorAll(".zi");
    if (!zis.length) return true;
    const last = zis[zis.length - 1];
    if (anchor === last) return true;
    return !!(anchor.compareDocumentPosition(last) & Node.DOCUMENT_POSITION_PRECEDING);
  }

  function onlyHanText(str) {
    return String(str || "").replace(/[^\u4e00-\u9fff]/g, "");
  }

  function collectInline(root) {
    const nodes = [];
    function walk(el) {
      Array.from(el.children).forEach(function (child) {
        if (!child.classList) return;
        if (child.classList.contains("py-ruby") || child.classList.contains("famous-mark")) return;
        if (child.classList.contains("zi")) {
          nodes.push({ kind: "zi", el: child, ch: child.dataset.han || "" });
          return;
        }
        if (child.classList.contains("punct")) {
          nodes.push({ kind: "punct", el: child });
          return;
        }
        if (child.children.length) walk(child);
      });
    }
    walk(root);
    return nodes;
  }

  function isFlowParent(el) {
    return !!(el && el.classList && (el.classList.contains("word") || el.classList.contains("keep")));
  }

  function dropEmpty(el) {
    while (el && isFlowParent(el) && el.childNodes.length === 0) {
      const parent = el.parentNode;
      el.remove();
      el = parent;
    }
  }

  function liftPhrase(phrase) {
    while (isFlowParent(phrase.parentElement)) {
      const parent = phrase.parentElement;
      const grand = parent.parentNode;
      const afterNodes = [];
      let sibling = phrase.nextSibling;
      while (sibling) {
        afterNodes.push(sibling);
        sibling = sibling.nextSibling;
      }
      const before = phrase.previousSibling;
      if (!before) grand.insertBefore(phrase, parent);
      else grand.insertBefore(phrase, parent.nextSibling);
      if (afterNodes.length) {
        const after = document.createElement("span");
        after.className = parent.className;
        afterNodes.forEach(function (node) { after.appendChild(node); });
        phrase.after(after);
      }
      if (!parent.childNodes.length) parent.remove();
    }
  }

  function wrapQuote(zis, q0, q1, entry, translation) {
    const els = [];
    for (let i = q0; i < q1; i += 1) {
      if (zis[i] && zis[i].el) els.push(zis[i].el);
    }
    if (!els.length) return;
    const phrase = document.createElement("span");
    phrase.className = "famous-phrase";
    const pack = { hit: entry, translation: translation || "" };
    phrase._famous = pack;
    els[0].parentNode.insertBefore(phrase, els[0]);
    const leftovers = [];
    els.forEach(function (el) {
      leftovers.push(el.parentNode);
      el._famous = pack;
      phrase.appendChild(el);
    });
    leftovers.forEach(dropEmpty);
    liftPhrase(phrase);
  }

  function anchorAfterHan(nodes, zis, hanEnd) {
    if (hanEnd <= 0 || !zis[hanEnd - 1]) return null;
    const lastZi = zis[hanEnd - 1].el;
    let anchor = lastZi;
    let seen = false;
    for (let i = 0; i < nodes.length; i += 1) {
      if (!seen) {
        if (nodes[i].el === lastZi) seen = true;
        continue;
      }
      if (nodes[i].kind !== "punct") break;
      anchor = nodes[i].el;
    }
    return anchor;
  }

  function decorateFamous(roots, pieceId, translation) {
    const nodes = [];
    roots.forEach(function (root) {
      collectInline(root).forEach(function (node) { nodes.push(node); });
    });
    const zis = nodes.filter(function (node) { return node.kind === "zi" && node.ch; });
    const hay = zis.map(function (node) { return node.ch; }).join("");
    if (hay.length < 3) return;
    const lines = famousLines();
    const found = [];
    lines.forEach(function (line) {
      if (line.pieces && line.pieces.indexOf(pieceId) < 0) return;
      const quote = onlyHanText(line.quote);
      if (quote.length < 3 || hay.indexOf(quote) < 0) return;
      const text = onlyHanText(line.text || line.quote);
      let from = 0;
      while (from <= hay.length - quote.length) {
        const at = hay.indexOf(quote, from);
        if (at < 0) break;
        let t0 = at;
        let t1 = at + quote.length;
        if (text && text.indexOf(quote) >= 0) {
          const start = at - text.indexOf(quote);
          if (start >= 0 && hay.slice(start, start + text.length) === text) {
            t0 = start;
            t1 = start + text.length;
          }
        }
        found.push({ line: line, q0: at, q1: at + quote.length, t0: t0, t1: t1 });
        from = at + Math.max(quote.length, 1);
      }
    });
    if (!found.length) return;
    found.sort(function (a, b) {
      return a.q0 - b.q0 || (b.t1 - b.t0) - (a.t1 - a.t0);
    });
    const kept = [];
    found.forEach(function (hit) {
      const prev = kept[kept.length - 1];
      if (prev && hit.q0 < prev.q1) return;
      kept.push(hit);
    });
    const groups = [];
    kept.forEach(function (hit) {
      const prev = groups[groups.length - 1];
      if (prev && hit.t0 <= prev.t1) {
        prev.t1 = Math.max(prev.t1, hit.t1);
        prev.parts.push(hit);
      } else {
        groups.push({ t0: hit.t0, t1: hit.t1, parts: [hit] });
      }
    });
    groups.forEach(function (group) {
      const entry = combineFamous(group.parts.map(function (part) { return part.line; }));
      group.parts.forEach(function (part) {
        wrapQuote(zis, part.q0, part.q1, entry, translation);
      });
      const anchor = anchorAfterHan(nodes, zis, group.t1);
      if (anchor) addFamousButton(anchor, entry, translation);
    });
  }

  function closeFamous() {
    const sheet = document.getElementById("famous-sheet");
    if (!sheet || sheet.hidden) return;
    sheet.hidden = true;
    sheet.innerHTML = "";
  }

  function lineSection(label, text, badge) {
    const sec = document.createElement("section");
    sec.className = "line-sec";
    const lab = document.createElement("p");
    lab.className = "pop-label";
    lab.appendChild(document.createTextNode(label));
    if (badge) {
      const tag = document.createElement("span");
      tag.className = "site-note";
      tag.textContent = badge;
      lab.appendChild(tag);
    }
    const p = document.createElement("p");
    p.className = label === "原句" ? "orig-line" : "line-body";
    p.textContent = text;
    sec.appendChild(lab);
    sec.appendChild(p);
    return sec;
  }

  function openLineCard(entry, translation) {
    closePopup();
    const sheet = document.getElementById("famous-sheet");
    sheet.innerHTML = "";
    const head = document.createElement("header");
    const h2 = document.createElement("h2");
    h2.id = "famous-title";
    h2.textContent = "名句";
    const close = document.createElement("button");
    close.type = "button";
    close.className = "text-link";
    close.textContent = "关闭";
    close.addEventListener("click", function () {
      closeFamous();
      if (popup.hidden) scrim.hidden = true;
    });
    head.appendChild(h2);
    head.appendChild(close);
    sheet.appendChild(head);
    sheet.appendChild(lineSection("原句", entry.text || entry.quote || ""));
    const vernacular = (entry.vernacular || translation || "").trim();
    if (vernacular) sheet.appendChild(lineSection("白话", vernacular));
    const appreciate = (entry.appreciate || "").trim();
    if (appreciate) sheet.appendChild(lineSection("赏析", appreciate, "本站赏析"));
    const comments = entry.comments || [];
    if (comments.length) {
      const sec = document.createElement("section");
      sec.className = "line-sec";
      const lab = document.createElement("p");
      lab.className = "pop-label";
      lab.textContent = "名家点评";
      sec.appendChild(lab);
      comments.forEach(function (item) {
        const block = document.createElement("div");
        block.className = "comment";
        const b = document.createElement("b");
        b.textContent = [item.author, item.source].filter(Boolean).join(" · ");
        block.appendChild(b);
        const p = document.createElement("p");
        p.textContent = item.text || "";
        block.appendChild(p);
        if (item.url) appendSourceReference(block, "出处", item.url);
        sec.appendChild(block);
      });
      sheet.appendChild(sec);
    }
    sheet.hidden = false;
    scrim.hidden = false;
  }
