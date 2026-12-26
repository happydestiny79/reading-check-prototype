const { JSDOM } = require("jsdom");
const http = require("http");
const fs = require("fs");
const path = require("path");

let server;

async function startServer() {
  server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
    const filePath = path.join(__dirname, urlPath === "/" ? "index.html" : urlPath);
    if (!filePath.startsWith(__dirname)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      const types = {
        ".html": "text/html; charset=utf-8",
        ".js": "text/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".json": "application/json"
      };
      res.writeHead(200, { "Content-Type": types[ext] || "application/octet-stream" });
      res.end(data);
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${server.address().port}/`;
}

async function load(url) {
  const dom = await JSDOM.fromURL(url, {
    runScripts: "dangerously",
    resources: "usable",
    pretendToBeVisual: true,
  });
  await new Promise((resolve) => {
    if (dom.window.document.readyState === "complete") resolve();
    else dom.window.addEventListener("load", resolve, { once: true });
  });
  return dom;
}

function actionEl(dom, action, extra = {}) {
  return [...dom.window.document.querySelectorAll("[data-action]")].find((el) => {
    if (el.dataset.action !== action) return false;
    return Object.entries(extra).every(([k, v]) => el.dataset[k] === String(v));
  });
}

function click(dom, action, extra = {}) {
  const el = actionEl(dom, action, extra);
  if (!el) throw new Error("Missing action: " + action + " " + JSON.stringify(extra));
  el.click();
}

function assert(cond, msg) {
  if (!cond) throw new Error("ASSERT FAILED: " + msg);
  console.log("ok - " + msg);
}

(async () => {
  const base = await startServer();

  // 1. Start screen renders and warns.
  {
    const dom = await load(base);
    const text = dom.window.document.body.textContent;
    assert(text.includes("not a diagnostic tool"), "start screen warns it is not diagnostic");
    assert(text.includes("Grades 3–4"), "start screen offers grade band A");
    assert(text.includes("Grades 5–8"), "start screen offers grade band B");
    dom.window.close();
  }

  // 2. Demo reports: pass vs fail.
  {
    const pass = await load(base + "?demo=pass");
    const passText = pass.window.document.querySelector('.report').textContent;
    assert(passText.includes("did not show a clear weakness"), "pass demo shows track report");
    assert(passText.includes("92 words correct"), "pass demo shows fluency");
    pass.window.close();
  }
  {
    const fail = await load(base + "?demo=fail");
    const failText = fail.window.document.querySelector('.report').textContent;
    assert(failText.includes("more noticeable"), "fail demo shows noticeable report");
    assert(failText.includes("qualified evaluation promptly"), "fail report recommends prompt evaluation");
    fail.window.close();
  }

  // 3. Full happy path through all parts, all correct.
  {
    const dom = await load(base);
    const d = dom.window;
    const doc = d.document;

    d.document.querySelector("#consent").checked = true;
    click(dom, "start");

    // Part 1: 3 items
    for (let i = 0; i < 3; i++) click(dom, "p1", { i, v: [0, 2, 0][i] });
    // Part 2: 8 items, all correct
    for (let i = 0; i < 8; i++) click(dom, "p2", { i, v: 1 });
    // Part 3: 6 items, all correct
    for (let i = 0; i < 6; i++) click(dom, "p3", { i, v: 1 });

    // Fluency: start, stop early, enter values, submit
    click(dom, "fluStart");
    click(dom, "fluStop");
    doc.getElementById("wcpm").value = "85";
    doc.getElementById("miscues").value = "2";
    click(dom, "fluDone");

    // Part 5: 6 items, all correct
    const words = ["fridge", "home", "flew", "knife", "road", "laugh"];
    for (let i = 0; i < 6; i++) {
      const input = doc.getElementById("spellInput");
      if (!input) throw new Error("Missing spell input at item " + i);
      input.value = words[i];
      click(dom, "spellCheck", { i });
      click(dom, "spellNext");
    }

    const resultText = doc.body.textContent;
    assert(resultText.includes("What we saw"), "result summary appears");
    assert(resultText.includes("3 of 3"), "result shows sound score");
    assert(resultText.includes("4 of 4"), "result shows real word score");
    assert(resultText.includes("Nonsense words: 4 of 4"), "result shows nonsense score");
    assert(resultText.includes("6 of 6"), "result shows common word and spelling scores");

    click(dom, "report");
    const reportText = doc.querySelector('.report').textContent;
    assert(reportText.includes("What this may mean"), "full report appears");
    assert(reportText.includes("did not show a clear weakness"), "full report shows track state");
    assert(reportText.includes("Copyable school paragraph"), "report includes school paragraph");
    assert(reportText.includes("Print / save as PDF"), "report includes print action");

    dom.window.close();
  }

  // 4. Incomplete flow should be inconclusive.
  {
    const dom = await load(base);
    const d = dom.window;
    const doc = d.document;
    d.document.querySelector("#consent").checked = true;
    click(dom, "start");
    click(dom, "p1", { i: 0 });
    click(dom, "p1", { i: 1 });
    // skip to result by quitting? Instead, just verify result logic via demo of missing data
    dom.window.close();
  }


  // 5. Form B full path.
  {
    const dom = await load(base);
    const d = dom.window;
    const doc = d.document;
    click(dom, "band", { v: "B" });
    doc.querySelector("#consent").checked = true;
    click(dom, "start");
    for (let i = 0; i < 3; i++) click(dom, "p1", { i, v: i === 1 ? 2 : 0 });
    for (let i = 0; i < 8; i++) click(dom, "p2", { i, v: 1 });
    for (let i = 0; i < 6; i++) click(dom, "p3", { i, v: 1 });
    click(dom, "fluStart");
    click(dom, "fluStop");
    doc.getElementById("wcpm").value = "95";
    doc.getElementById("miscues").value = "1";
    click(dom, "fluDone");
    const bWords = ["receive", "separate", "necessary", "beautiful", "definitely", "pronounce"];
    for (let i = 0; i < 6; i++) {
      doc.getElementById("spellInput").value = bWords[i];
      click(dom, "spellCheck", { i });
      click(dom, "spellNext");
    }
    click(dom, "report");
    const text = doc.querySelector('.report').textContent;
    assert(text.includes("5–8"), "Form B report shows grade band");
    assert(text.includes("did not show a clear weakness"), "Form B all-correct shows track state");
    dom.window.close();
  }

  // 6. Practice flow and waitlist.
  {
    const dom = await load(base);
    const d = dom.window;
    const doc = d.document;
    doc.querySelector("#consent").checked = true;
    click(dom, "start");
    for (let i = 0; i < 3; i++) click(dom, "p1", { i, v: [0, 2, 0][i] });
    for (let i = 0; i < 8; i++) click(dom, "p2", { i, v: 1 });
    for (let i = 0; i < 6; i++) click(dom, "p3", { i, v: 1 });
    click(dom, "fluStart");
    click(dom, "fluStop");
    doc.getElementById("wcpm").value = "80";
    doc.getElementById("miscues").value = "0";
    click(dom, "fluDone");
    const words = ["fridge", "home", "flew", "knife", "road", "laugh"];
    for (let i = 0; i < 6; i++) {
      const inp = doc.getElementById("spellInput");
      inp.value = words[i];
      click(dom, "spellCheck", { i });
      click(dom, "spellNext");
    }
    click(dom, "report");
    click(dom, "practice");
    click(dom, "pPractice", { v: "splash" });
    click(dom, "pPractice2");
    click(dom, "pPractice3", { v: "tsunami" });
    doc.getElementById("practiceLast").value = "toddler";
    click(dom, "pPractice4");
    assert(doc.body.textContent.includes("Sample complete"), "practice sample completes");
    doc.getElementById("email").value = "parent@example.com";
    click(dom, "joinWaitlist2");
    assert(doc.body.textContent.includes("You are on the list"), "waitlist confirmation appears");
    dom.window.close();
  }


  // 7. Moderate and inconclusive demo reports.
  {
    const mod = await load(base + "?demo=moderate");
    const t = mod.window.document.querySelector('.report').textContent;
    assert(t.includes("points to"), "moderate report shows a pattern");
    assert(!t.includes("not enough consistent information"), "moderate is not inconclusive");
    mod.window.close();
  }
  {
    const inc = await load(base + "?demo=inconclusive");
    const t2 = inc.window.document.querySelector('.report').textContent;
    assert(t2.includes("not enough consistent information"), "inconclusive report shows missing data");
    inc.window.close();
  }


  // 8. Consent survives a grade-band change.
  {
    const dom = await load(base);
    const d = dom.window;
    const doc = d.document;
    doc.querySelector("#consent").checked = true;
    click(dom, "band", { v: "B" });
    click(dom, "start");
    const card = doc.querySelector(".card").textContent;
    assert(card.includes("What word?"), "consent persists across band change");
    dom.window.close();
  }

  console.log("\nALL TESTS PASSED");
  server.close();
})().catch((err) => {
  console.error("TEST ERROR:", err.message);
  console.error(err.stack);
  process.exit(1);
});
