/*! 城脉千年 · 城廓时序图 atlas.js
 * 交互范式参考「江山时序」(DeanChensj/jiangshan-map)，自行重实现；非其源码分叉。
 */
(function () {
  "use strict";

  var root = document.getElementById("atlas");
  if (!root) return;

  var DATA_URL = "./data/atlas.json";
  var state = {
    data: null,
    era: 0,
    place: null,
    xray: false,
    playing: false,
    timer: null,
    person: null
  };

  var els = {
    svg: document.getElementById("atlasMap"),
    walls: document.getElementById("atlasWalls"),
    ghost: document.getElementById("atlasGhost"),
    harbors: document.getElementById("atlasHarbors"),
    harborPath: document.getElementById("atlasHarborPath"),
    places: document.getElementById("atlasPlaces"),
    modern: document.getElementById("atlasModern"),
    personArc: document.getElementById("atlasPersonArc"),
    scrub: document.getElementById("atlasScrub"),
    cur: document.getElementById("atlasCur"),
    title: document.getElementById("atlasTitle"),
    blurb: document.getElementById("atlasBlurb"),
    trackFill: document.getElementById("atlasTrackFill"),
    card: document.getElementById("atlasCard"),
    cardBody: document.getElementById("atlasCardBody"),
    cardClose: document.getElementById("atlasCardClose"),
    xrayBtn: document.getElementById("atlasXray"),
    playBtn: document.getElementById("atlasPlay"),
    prevBtn: document.getElementById("atlasPrev"),
    nextBtn: document.getElementById("atlasNext"),
    ticks: document.getElementById("atlasTicks"),
    personSel: document.getElementById("atlasPerson")
  };

  function qs() {
    try {
      return new URLSearchParams(window.location.search);
    } catch (e) {
      return { get: function () { return null; } };
    }
  }

  function writeUrl() {
    try {
      var u = new URL(window.location.href);
      var e = state.data.eras[state.era];
      u.searchParams.set("era", e.key);
      u.searchParams.set("year", String(e.year));
      if (state.place) u.searchParams.set("place", state.place);
      else u.searchParams.delete("place");
      if (state.xray) u.searchParams.set("xray", "1");
      else u.searchParams.delete("xray");
      history.replaceState(null, "", u.pathname + u.search + "#atlas");
    } catch (err) { /* ignore */ }
  }

  function findEraIndex(data, q) {
    var year = q.get("year");
    var era = q.get("era");
    var i, e;
    if (era) {
      for (i = 0; i < data.eras.length; i++) {
        e = data.eras[i];
        if (e.key === era || String(e.id) === era) return i;
      }
    }
    if (year != null && year !== "") {
      var y = parseInt(year, 10);
      if (!isNaN(y)) {
        var best = 0, bestd = Infinity;
        for (i = 0; i < data.eras.length; i++) {
          var d = Math.abs(data.eras[i].year - y);
          if (d < bestd) { bestd = d; best = i; }
        }
        return best;
      }
    }
    return 0;
  }

  function buildTicks(data) {
    if (!els.ticks) return;
    els.ticks.innerHTML = data.eras.map(function (e, i) {
      return '<button type="button" class="atlas-tick" data-i="' + i + '" title="' +
        e.dynasty + " · " + e.yearLabel + '">' + e.dynasty + "</button>";
    }).join("");
    els.ticks.addEventListener("click", function (ev) {
      var b = ev.target.closest(".atlas-tick");
      if (!b) return;
      setEra(parseInt(b.getAttribute("data-i"), 10), true);
    });
  }

  function buildWalls(data) {
    if (!els.walls) return;
    els.walls.innerHTML = data.walls.map(function (w) {
      var dash = w.dash ? ' stroke-dasharray="' + w.dash + '"' : "";
      var fill = w.id === 0 ? ' fill="rgba(168,48,42,.12)"' : ' fill="none"';
      return '<ellipse class="atlas-wall" data-w="' + w.id + '" cx="' + w.cx + '" cy="' + w.cy +
        '" rx="' + w.rx + '" ry="' + w.ry + '" stroke="' + w.color + '"' + fill + dash + "/>";
    }).join("");
  }

  function buildHarbors(data) {
    if (!els.harbors) return;
    els.harbors.innerHTML = data.harbors.map(function (h) {
      return '<g class="atlas-hb" data-h="' + h.id + '">' +
        '<circle cx="' + h.x + '" cy="' + h.y + '" r="4"/>' +
        '<text x="' + (h.x - 36) + '" y="' + (h.y + 22) + '">' + h.label + "</text></g>";
    }).join("");
    if (els.harborPath && data.harbors.length) {
      var d = data.harbors.map(function (h, i) {
        return (i ? "L" : "M") + h.x + "," + h.y;
      }).join(" ");
      els.harborPath.setAttribute("d", d);
    }
  }

  function buildModern(data) {
    if (!els.modern || !data.modern) return;
    var a = data.modern.anchors || [];
    els.modern.innerHTML =
      '<text x="24" y="36" class="atlas-modern-tag">' + data.modern.label + "</text>" +
      a.map(function (p) {
        return '<g class="atlas-anchor">' +
          '<circle cx="' + p.x + '" cy="' + p.y + '" r="7"/>' +
          '<circle cx="' + p.x + '" cy="' + p.y + '" r="12" class="atlas-anchor-ring"/>' +
          '<text x="' + (p.x + 14) + '" y="' + (p.y + 4) + '">' + p.label + "</text></g>";
      }).join("") +
      (data.modern.districtHint
        ? '<text x="24" y="560" class="atlas-modern-hint">' + data.modern.districtHint + "</text>"
        : "");
  }

  function buildPlaces(data) {
    if (!els.places) return;
    els.places.innerHTML = data.places.map(function (p) {
      return '<g class="atlas-place" data-place="' + p.id + '" tabindex="0" role="button" aria-label="' + p.name + '">' +
        '<circle class="atlas-place-hit" cx="' + p.x + '" cy="' + p.y + '" r="14"/>' +
        '<circle class="atlas-place-dot" cx="' + p.x + '" cy="' + p.y + '" r="5.5"/>' +
        '<text class="atlas-place-lbl" x="' + (p.x + 10) + '" y="' + (p.y - 10) + '">' + p.name.split("／")[0] + "</text></g>";
    }).join("");
    els.places.addEventListener("click", function (ev) {
      var g = ev.target.closest(".atlas-place");
      if (!g) return;
      openPlace(g.getAttribute("data-place"));
    });
    els.places.addEventListener("keydown", function (ev) {
      if (ev.key !== "Enter" && ev.key !== " ") return;
      var g = ev.target.closest(".atlas-place");
      if (!g) return;
      ev.preventDefault();
      openPlace(g.getAttribute("data-place"));
    });
  }

  function buildPersonSelect(data) {
    if (!els.personSel || !data.people || !data.people.length) {
      if (els.personSel) els.personSel.style.display = "none";
      return;
    }
    els.personSel.innerHTML =
      '<option value="">人物路线（可选）</option>' +
      data.people.map(function (p) {
        return '<option value="' + p.id + '">' + p.name + "</option>";
      }).join("");
    els.personSel.addEventListener("change", function () {
      state.person = els.personSel.value || null;
      renderPerson();
    });
  }

  function setEra(i, fromUser) {
    var data = state.data;
    if (!data) return;
    i = Math.max(0, Math.min(data.eras.length - 1, i));
    state.era = i;
    var e = data.eras[i];
    var wall = e.wall;
    var prev = wall > 0 ? wall - 1 : null;

    if (els.walls) {
      els.walls.querySelectorAll(".atlas-wall").forEach(function (el) {
        var w = parseInt(el.getAttribute("data-w"), 10);
        el.classList.toggle("on", w <= wall);
        el.classList.toggle("current", w === wall);
      });
    }

    if (els.ghost) {
      if (prev == null) {
        els.ghost.innerHTML = "";
      } else {
        var pw = data.walls[prev];
        els.ghost.innerHTML =
          '<ellipse cx="' + pw.cx + '" cy="' + pw.cy + '" rx="' + pw.rx + '" ry="' + pw.ry +
          '" fill="none" stroke="#a8302a" stroke-width="2.4" stroke-dasharray="5 4" opacity=".72"/>' +
          '<text x="' + (pw.cx + pw.rx + 8) + '" y="' + (pw.cy - pw.ry) +
          '" class="atlas-ghost-lbl">前相 · ' + pw.label + "</text>";
      }
    }

    if (els.harbors) {
      els.harbors.querySelectorAll(".atlas-hb").forEach(function (el) {
        var h = parseInt(el.getAttribute("data-h"), 10);
        el.classList.toggle("on", h <= e.harborMax);
      });
    }
    if (els.harborPath) {
      els.harborPath.classList.toggle("on", e.harborMax >= 5);
    }

    if (els.places) {
      els.places.querySelectorAll(".atlas-place").forEach(function (el) {
        var id = el.getAttribute("data-place");
        var pl = data.places.find(function (p) { return p.id === id; });
        var visible = !pl || pl.fromEra <= i;
        el.classList.toggle("dim", !visible);
        el.classList.toggle("active", state.place === id);
      });
    }

    if (els.cur) {
      els.cur.textContent = e.dynasty + " · " + e.yearLabel + " 年";
    }
    if (els.title) els.title.textContent = e.title;
    if (els.blurb) els.blurb.textContent = e.blurb;
    if (els.scrub) els.scrub.value = String(i);
    if (els.trackFill) {
      els.trackFill.style.width = ((i + 1) / data.eras.length * 100) + "%";
    }
    if (els.ticks) {
      els.ticks.querySelectorAll(".atlas-tick").forEach(function (t, ti) {
        t.classList.toggle("on", ti === i);
        t.classList.toggle("passed", ti < i);
      });
    }

    if (state.place) {
      refreshCard();
    }
    renderPerson();
    if (fromUser) writeUrl();
  }

  function openPlace(id) {
    var pl = state.data.places.find(function (p) { return p.id === id; });
    if (!pl) return;
    state.place = id;
    if (pl.fromEra > state.era) setEra(pl.fromEra, false);
    refreshCard();
    if (els.places) {
      els.places.querySelectorAll(".atlas-place").forEach(function (el) {
        el.classList.toggle("active", el.getAttribute("data-place") === id);
      });
    }
    writeUrl();
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function placeMetaHtml(pl) {
    var bits = [];
    if (pl.address) bits.push('<div class="atlas-meta-row"><span class="am-k">地址</span><span class="am-v">' + esc(pl.address) + "</span></div>");
    if (pl.wgs84 && pl.wgs84.length === 2) {
      bits.push('<div class="atlas-meta-row"><span class="am-k">WGS84</span><span class="am-v">' +
        Number(pl.wgs84[1]).toFixed(5) + "°N, " + Number(pl.wgs84[0]).toFixed(5) + "°E</span></div>");
    }
    if (pl.coordPrecision) {
      var precLabel = {
        site: "遗址／建筑点",
        area: "街区级范围",
        "representative-mouth": "代表渠口（多口之一）",
        "schematic-callout": "远距示意 callout（非旧城同比例）"
      };
      bits.push('<div class="atlas-meta-row"><span class="am-k">精度</span><span class="am-v">' +
        esc(precLabel[pl.coordPrecision] || pl.coordPrecision) + "</span></div>");
    }
    if (pl.verified) {
      bits.push('<div class="atlas-meta-row"><span class="am-k">核验</span><span class="am-v">' + esc(pl.verified) + "（Asia/Shanghai）</span></div>");
    }
    var src = (pl.sources || []).map(function (s) {
      var t = esc(s.title || s.url || "来源");
      var link = s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + t + "</a>" : t;
      var note = s.note ? '<span class="am-src-note"> — ' + esc(s.note) + "</span>" : "";
      return "<li>" + link + note + "</li>";
    }).join("");
    if (src) bits.push('<div class="atlas-sources"><span class="am-k">出处</span><ul>' + src + "</ul></div>");
    return bits.length ? '<div class="atlas-place-meta">' + bits.join("") + "</div>" : "";
  }

  function refreshCard() {
    if (!els.card || !els.cardBody || !state.place) {
      if (els.card) els.card.hidden = true;
      return;
    }
    var pl = state.data.places.find(function (p) { return p.id === state.place; });
    if (!pl) { els.card.hidden = true; return; }
    els.card.hidden = false;
    var rows = (pl.genealogy || []).map(function (g) {
      var era = state.data.eras[g.era] || {};
      var jump = ' data-jump="' + g.era + '"';
      return '<button type="button" class="atlas-gene"' + jump + ">" +
        '<span class="ag-yr">' + esc(era.yearLabel || "") + " · " + esc(era.dynasty || "") + "</span>" +
        '<span class="ag-name">' + esc(g.name) + "</span>" +
        '<span class="ag-role">' + esc(g.role) + "</span>" +
        '<span class="ag-note">' + esc(g.note) + "</span></button>";
    }).join("");
    els.cardBody.innerHTML =
      "<h4>" + esc(pl.name) + "</h4>" +
      '<p class="atlas-card-hint">点地溯源 · 点击某一时代可跳转时间轴</p>' +
      placeMetaHtml(pl) +
      '<div class="atlas-gene-list">' + rows + "</div>";
    els.cardBody.querySelectorAll(".atlas-gene").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var j = parseInt(btn.getAttribute("data-jump"), 10);
        if (!isNaN(j)) setEra(j, true);
      });
    });
  }

  function closeCard() {
    state.place = null;
    if (els.card) els.card.hidden = true;
    if (els.places) {
      els.places.querySelectorAll(".atlas-place").forEach(function (el) {
        el.classList.remove("active");
      });
    }
    writeUrl();
  }

  function setXray(on) {
    state.xray = !!on;
    if (els.modern) els.modern.classList.toggle("on", state.xray);
    if (els.xrayBtn) {
      els.xrayBtn.classList.toggle("on", state.xray);
      els.xrayBtn.setAttribute("aria-pressed", state.xray ? "true" : "false");
      els.xrayBtn.textContent = state.xray ? "古今透视 · 开" : "古今透视";
    }
    writeUrl();
  }

  function renderPerson() {
    if (!els.personArc) return;
    if (!state.person || !state.data) {
      els.personArc.innerHTML = "";
      return;
    }
    var pe = state.data.people.find(function (p) { return p.id === state.person; });
    if (!pe) { els.personArc.innerHTML = ""; return; }
    var pts = [];
    pe.stops.forEach(function (s) {
      if (s.era > state.era) return;
      var pl = state.data.places.find(function (p) { return p.id === s.place; });
      if (pl) pts.push({ x: pl.x, y: pl.y, label: s.label });
    });
    if (pts.length < 1) { els.personArc.innerHTML = ""; return; }
    var path = "";
    if (pts.length >= 2) {
      var a = pts[0], b = pts[pts.length - 1];
      var mx = (a.x + b.x) / 2;
      var my = Math.min(a.y, b.y) - 40;
      path = '<path d="M' + a.x + "," + a.y + " Q" + mx + "," + my + " " + b.x + "," + b.y +
        '" fill="none" stroke="#a8791b" stroke-width="1.6" stroke-dasharray="4 3" opacity=".85"/>';
    }
    els.personArc.innerHTML = path + pts.map(function (p, i) {
      return '<g><circle cx="' + p.x + '" cy="' + p.y + '" r="4" fill="#a8791b"/>' +
        '<text x="' + p.x + '" y="' + (p.y - 14) + '" text-anchor="middle" class="atlas-person-lbl">' +
        (i + 1) + ". " + p.label + "</text></g>";
    }).join("");
  }

  function playToggle() {
    if (state.playing) {
      clearInterval(state.timer);
      state.timer = null;
      state.playing = false;
      if (els.playBtn) els.playBtn.textContent = "▶ 播放";
      return;
    }
    state.playing = true;
    if (els.playBtn) els.playBtn.textContent = "❚❚ 暂停";
    state.timer = setInterval(function () {
      var next = state.era + 1;
      if (next >= state.data.eras.length) {
        playToggle();
        return;
      }
      setEra(next, true);
    }, 2200);
  }

  function bindControls() {
    if (els.scrub) {
      els.scrub.setAttribute("max", String(state.data.eras.length - 1));
      els.scrub.addEventListener("input", function () {
        setEra(parseInt(els.scrub.value, 10) || 0, true);
      });
    }
    if (els.prevBtn) els.prevBtn.addEventListener("click", function () { setEra(state.era - 1, true); });
    if (els.nextBtn) els.nextBtn.addEventListener("click", function () { setEra(state.era + 1, true); });
    if (els.playBtn) els.playBtn.addEventListener("click", playToggle);
    if (els.xrayBtn) els.xrayBtn.addEventListener("click", function () { setXray(!state.xray); });
    if (els.cardClose) els.cardClose.addEventListener("click", closeCard);
  }

  function boot(data) {
    state.data = data;
    buildTicks(data);
    buildWalls(data);
    buildHarbors(data);
    buildModern(data);
    buildPlaces(data);
    buildPersonSelect(data);
    bindControls();

    var q = qs();
    var hasDeep = !!(q.get("year") || q.get("era") || q.get("place") || q.get("xray"));
    var ei = findEraIndex(data, q);
    setEra(ei, false);
    if (q.get("xray") === "1") setXray(true);
    var place = q.get("place");
    if (place) openPlace(place);
    else if (hasDeep) writeUrl();
  }

  fetch(DATA_URL, { credentials: "same-origin" })
    .then(function (r) {
      if (!r.ok) throw new Error("atlas.json " + r.status);
      return r.json();
    })
    .then(boot)
    .catch(function (err) {
      if (els.blurb) {
        els.blurb.textContent = "时序数据未能加载（" + (err && err.message ? err.message : "error") + "）。请确认 ./data/atlas.json 可访问。";
      }
      console.warn("[atlas]", err);
    });
})();
