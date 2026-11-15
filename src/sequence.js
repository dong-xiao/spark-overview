/* Compact sequence renderer for the Spark partner deck.
   Draws actor lanes, grouped steps, numbered calls, returns and
   external-event notes into an SVG. Declarative; no dependencies. */

(function () {
  const NS = "http://www.w3.org/2000/svg";

  function el(name, attrs) {
    const node = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs || {})) node.setAttribute(k, v);
    return node;
  }

  function text(node, value, attrs) {
    const t = el("text", attrs || {});
    t.textContent = value;
    node.appendChild(t);
    return t;
  }

  function fit(t, maxWidth, minSize) {
    let size = parseFloat(t.getAttribute("font-size"));
    while (t.getBBox().width > maxWidth && size > minSize) {
      size -= 0.25;
      t.setAttribute("font-size", size.toFixed(2));
    }
  }

  function badge(parent, x, y, n, color) {
    parent.appendChild(el("circle", { cx: x, cy: y, r: 7.6, fill: color }));
    text(parent, String(n), {
      x, y: y + 2.7, "text-anchor": "middle",
      "font-size": 7.4, "font-weight": 800, fill: "#ffffff",
    });
  }

  function label(parent, x, y, value, maxWidth) {
    const t = text(parent, value, {
      x, y, "text-anchor": "middle",
      "font-size": 9.9, fill: "#334155", "font-weight": 500,
    });
    fit(t, maxWidth, 8.2);
    const box = t.getBBox();
    parent.insertBefore(
      el("rect", {
        x: box.x - 4, y: box.y - 1.4,
        width: box.width + 8, height: box.height + 2.8,
        rx: 3, fill: "#ffffff", "fill-opacity": 0.94,
      }),
      t
    );
  }

  window.renderSequence = function (svg, cfg) {
    const W = cfg.width || 1488;
    const actorW = cfg.actorW || 172;
    const actorH = 54;
    const headerY = 8;
    const top = 82;
    const rowH = cfg.rowH || 29;
    const bandH = 18;
    const groupGap = 10;
    const actors = {};
    cfg.actors.forEach((a) => (actors[a.id] = a));

    let height = top;
    cfg.groups.forEach((g) => (height += bandH + g.rows.length * rowH + groupGap));
    height += 10;

    svg.setAttribute("width", W);
    svg.setAttribute("height", height);
    svg.setAttribute("viewBox", `0 0 ${W} ${height}`);
    svg.style.height = height + "px";
    svg.innerHTML = "";

    const defs = el("defs");
    defs.innerHTML =
      '<marker id="seq-arrow" viewBox="0 0 10 10" refX="9" refY="5" ' +
      'markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
      '<path d="M 0 0 L 10 5 L 0 10 z" fill="#94a3b8"/></marker>';
    svg.appendChild(defs);

    // lifelines, then actor boxes
    cfg.actors.forEach((a) => {
      svg.appendChild(
        el("line", {
          x1: a.x, y1: top - 6, x2: a.x, y2: height - 8,
          stroke: "#d5dee9", "stroke-width": 1, "stroke-dasharray": "4 5",
        })
      );
    });
    cfg.actors.forEach((a) => {
      svg.appendChild(
        el("rect", {
          x: a.x - actorW / 2, y: headerY, width: actorW, height: actorH,
          rx: 11, fill: "#ffffff", stroke: a.color, "stroke-width": 1.4,
        })
      );
      svg.appendChild(
        el("rect", {
          x: a.x - actorW / 2, y: headerY, width: actorW, height: 4,
          rx: 2, fill: a.color,
        })
      );
      const t1 = text(svg, a.label, {
        x: a.x, y: headerY + 26, "text-anchor": "middle",
        "font-size": 11.5, "font-weight": 750, fill: "#0f172a",
      });
      fit(t1, actorW - 14, 9.4);
      const t2 = text(svg, a.sub, {
        x: a.x, y: headerY + 41, "text-anchor": "middle",
        "font-size": 8.6, fill: "#64748b",
      });
      fit(t2, actorW - 12, 7.6);
    });

    let cursor = top;
    let stepNo = 0;

    cfg.groups.forEach((group) => {
      // section band
      svg.appendChild(
        el("rect", {
          x: 26, y: cursor, width: W - 52, height: bandH, rx: 4,
          fill: "#eef2f8",
        })
      );
      text(svg, group.title, {
        x: 38, y: cursor + 13, "font-size": 9.6, "font-weight": 800,
        fill: "#5b6b82", "letter-spacing": ".07em",
      });
      if (group.hint) {
        const hint = text(svg, group.hint, {
          x: W - 38, y: cursor + 13, "text-anchor": "end",
          "font-size": 8.8, "font-style": "italic", fill: "#8b99ad",
        });
        fit(hint, W - 500, 7.8);
      }

      let y = cursor + bandH;
      group.rows.forEach((row) => {
        y += rowH;
        const a1 = actors[row.from];
        const a2 = actors[row.to];

        if (row.note) {
          const x1 = Math.min(a1.x, a2.x) - 66;
          const x2 = Math.max(a1.x, a2.x) + 66;
          svg.appendChild(
            el("rect", {
              x: x1, y: y - rowH / 2 + 3, width: x2 - x1, height: rowH - 6,
              rx: 5, fill: "#fffbeb", stroke: "#fde68a", "stroke-width": 1,
            })
          );
          const note = text(svg, row.label, {
            x: (x1 + x2) / 2, y: y + 3.2, "text-anchor": "middle",
            "font-size": 9.7, "font-weight": 600, fill: "#92400e",
          });
          fit(note, x2 - x1 - 24, 8.2);
          return;
        }

        stepNo += 1;

        if (a1 === a2) {
          const next = cfg.actors.find((a) => a.x > a1.x);
          const prev = [...cfg.actors].reverse().find((a) => a.x < a1.x);
          const toLeft = !next;
          const maxW = toLeft
            ? (prev ? a1.x - prev.x - 58 : 210)
            : next.x - a1.x - 58;
          svg.appendChild(
            el("path", {
              d: toLeft
                ? `M ${a1.x} ${y - 9} h -28 v 18 h 28`
                : `M ${a1.x} ${y - 9} h 28 v 18 h -28`,
              fill: "none", stroke: "#94a3b8", "stroke-width": 1.3,
              "marker-end": "url(#seq-arrow)",
            })
          );
          badge(svg, a1.x + (toLeft ? -12 : 12), y - 9, stepNo, a1.color);
          const t = text(svg, row.label, {
            x: a1.x + (toLeft ? -40 : 40), y: y + 3,
            "text-anchor": toLeft ? "end" : "start",
            "font-size": 9.9, fill: "#334155", "font-weight": 500,
          });
          fit(t, maxW, 8.2);
          return;
        }

        const dir = a2.x > a1.x ? 1 : -1;
        svg.appendChild(
          el("line", {
            x1: a1.x + dir * 9, y1: y, x2: a2.x - dir * 9, y2: y,
            stroke: row.dashed ? "#a9b6c7" : "#94a3b8",
            "stroke-width": row.dashed ? 1.2 : 1.45,
            "stroke-dasharray": row.dashed ? "4 4" : "none",
            "marker-end": "url(#seq-arrow)",
          })
        );
        badge(svg, a1.x + dir * 19, y, stepNo, a1.color);
        label(
          svg,
          (a1.x + a2.x) / 2,
          y - 7,
          row.label,
          Math.abs(a2.x - a1.x) - 44
        );
      });

      cursor += bandH + group.rows.length * rowH + groupGap;
    });
  };
})();
