  function showLoadError(retry) {
    const box = document.createElement("div");
    box.className = "empty";
    box.setAttribute("role", "alert");
    const message = document.createElement("p");
    message.textContent = "页面数据暂时无法载入，请检查网络后重试。";
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "重新载入";
    button.addEventListener("click", retry);
    box.appendChild(message);
    box.appendChild(button);
    const refresh = document.createElement("button");
    refresh.type = "button";
    refresh.textContent = "刷新页面";
    refresh.addEventListener("click", function () { location.reload(); });
    box.appendChild(refresh);
    main.replaceChildren(box);
  }

  function readRoute(hash) {
    const match = hash.match(/^#\/read\/(.+)$/);
    return match && ARTICLE_ID.test(match[1]) ? match : null;
  }

  async function route() {
    if (!state.catalog) return;
    const hash = location.hash;
    let token = loadToken;
    try {
      const catalog = hash.match(/^#\/(gwgz|zztj|shiji|rjch|daode|lunyu)(?:\/\d{1,2})?$/);
      if (catalog) {
        stopReading();
        token = ++loadToken;
        state.view = "loading";
        skeleton("正在载入目录");
        const key = catalog[1] === "rjch" ? "renjian" : catalog[1];
        await Promise.all([key === "gwgz" ? null : loadData(key), loadFilters()]);
        if (token !== loadToken || hash !== location.hash) return;
      }
      const pending = dispatchRoute();
      token = loadToken;
      await pending;
    } catch (err) {
      if (token === loadToken && hash === location.hash) showLoadError(route);
      console.error(err);
      return;
    }
    if (token === loadToken && hash === location.hash) trackPageview(hash);
  }

  function dispatchRoute() {
    stopReading();
    const hash = location.hash || "#/";
    const read = readRoute(hash);
    const vol = hash.match(/^#\/gwgz\/(\d{1,2})$/);
    const zjuan = hash.match(/^#\/zztj\/(\d{1,2})$/);
    const authorPage = hash.match(/^#\/(tang|ci|ke)\/author\/(.+)$/);
    const piece = hash.match(/^#\/(tang|ci|ke)\/([a-z0-9-]+)$/);
    if (read) return showArticle(read[1]);
    else if (vol) return showVolume(Number(vol[1]));
    else if (zjuan) return showZztjJuan(Number(zjuan[1]));
    else if (hash === "#/gwgz") showBook();
    else if (hash === "#/zztj") showZztj();
    else if (hash === "#/shiji") showShiji();
    else if (hash === "#/rjch") showRenjian();
    else if (hash === "#/daode") return showClassic("daode");
    else if (hash === "#/lunyu") return showClassic("lunyu");
    else if (authorPage) return showAuthor(authorPage[1], decodeURIComponent(authorPage[2]));
    else if (piece) return showPiece(piece[1], piece[2]);
    else if (hash === "#/tang" || hash === "#/ci" || hash === "#/ke") return showCollection(hash.slice(2));
    else if (window.gwgzAccount && window.gwgzAccount.route(hash)) {
      const extra = document.getElementById("crumb");
      if (extra) extra.replaceChildren();
      const top = document.querySelector(".top");
      if (top) top.classList.remove("has-back");
      return;
    }
    else showHub();
  }
