  function gradeOf(id) {
    const pieces = state.grades && state.grades.pieces;
    return pieces ? pieces[id] : null;
  }

  function gradeLabel(entry) {
    if (!entry) return "";
    const grade = entry.grade || "";
    const vol = entry.volume || "";
    if (/^[一二三四五六七八九]$/.test(grade)) return entry.stage + grade + "年级" + vol;
    if (grade) return entry.stage + grade + vol;
    return entry.stage;
  }

  function gradeMatches(id) {
    if (!state.gradeFilter) return true;
    const entry = gradeOf(id);
    if (!entry) return false;
    if (entry.stage === state.gradeFilter) return true;
    return (entry.also || []).some(function (item) { return item.stage === state.gradeFilter; });
  }

  function famousMatches(id) {
    if (!state.famousOnly) return true;
    return !!(state.famousIndex && state.famousIndex[id]);
  }

  function appendGradeTag(parent, id) {
    const entry = gradeOf(id);
    if (!entry) return;
    const tag = document.createElement("span");
    tag.className = "grade-tag";
    tag.textContent = gradeLabel(entry);
    parent.appendChild(tag);
  }

  function appendGradeHits(wrap, articles, linkFor) {
    const hits = articles.filter(function (art) { return gradeMatches(art.id) && famousMatches(art.id); });
    const box = document.createElement("div");
    box.className = "piece-list";
    if (!hits.length) {
      const empty = document.createElement("p");
      empty.className = "catalog-empty";
      empty.textContent = state.famousOnly && !state.gradeFilter
        ? "没有标成名篇的篇目。"
        : "没有标上「" + (state.gradeFilter || "名篇") + "」的篇目。";
      box.appendChild(empty);
    }
    hits.forEach(function (art) { box.appendChild(linkFor(art)); });
    wrap.appendChild(box);
  }

  function appendCatalogTools(wrap, kind) {
    const bar = document.createElement("div");
    bar.className = "catalog-tools";
    if (kind === "tang" || kind === "ci" || kind === "ke") {
      const mode = document.createElement("div");
      mode.className = "tool-seg";
      [["work", "按作品"], ["author", "按作者"]].forEach(function (item) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = item[1];
        btn.classList.toggle("on", state.listMode === item[0]);
        btn.addEventListener("click", function () {
          state.listMode = item[0];
          renderCollection(kind);
        });
        mode.appendChild(btn);
      });
      bar.appendChild(mode);
    }
    const grades = document.createElement("div");
    grades.className = "grade-seg";
    [["", "全部"], ["小学", "小学"], ["初中", "初中"], ["高中", "高中"]].forEach(function (item) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = item[1];
      btn.disabled = !!item[0] && !state.grades;
      btn.classList.toggle("on", state.gradeFilter === item[0]);
      btn.addEventListener("click", function () {
        state.gradeFilter = item[0];
        if (kind === "tang" || kind === "ci" || kind === "ke") renderCollection(kind);
        else if (kind === "gwgz") showBook();
        else if (kind === "zztj") showZztj();
        else if (kind === "shiji") showShiji();
        else if (kind === "rjch") showRenjian();
        else if (kind === "daode" || kind === "lunyu") showClassic(kind);
      });
      grades.appendChild(btn);
    });
    bar.appendChild(grades);
    const famousBtn = document.createElement("button");
    famousBtn.type = "button";
    famousBtn.className = "famous-toggle";
    famousBtn.disabled = !state.famousIndex;
    famousBtn.textContent = "名篇";
    famousBtn.classList.toggle("on", !!state.famousOnly);
    famousBtn.addEventListener("click", function () {
      state.famousOnly = !state.famousOnly;
      if (kind === "tang" || kind === "ci" || kind === "ke") renderCollection(kind);
      else if (kind === "gwgz") showBook();
      else if (kind === "zztj") showZztj();
      else if (kind === "shiji") showShiji();
      else if (kind === "rjch") showRenjian();
      else if (kind === "daode" || kind === "lunyu") showClassic(kind);
    });
    bar.appendChild(famousBtn);
    wrap.appendChild(bar);
  }
