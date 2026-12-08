#!/usr/bin/env node
/**
 * Local-only admin for the resume and photo gallery.
 *
 *   npm run admin  →  http://127.0.0.1:4321
 *
 * It listens on the loopback interface only, so nothing outside this
 * computer can reach it, and it is never part of the deployed site.
 * Uploads are written into the project:
 *   public/resume/resume.pdf
 *   public/gallery/<photo>
 *   src/content/gallery.json   (order + captions)
 * Rebuild and deploy afterwards to publish them.
 */
import http from "node:http";
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const RESUME_FILE = path.join(PUBLIC_DIR, "resume", "resume.pdf");
const GALLERY_DIR = path.join(PUBLIC_DIR, "gallery");
const GALLERY_JSON = path.join(ROOT, "src", "content", "gallery.json");

const HOST = "127.0.0.1";
const PORT = Number(process.env.ADMIN_PORT) || 4321;
const MAX_BYTES = 30 * 1024 * 1024;
const ALLOWED_HOSTS = new Set([`${HOST}:${PORT}`, `localhost:${PORT}`]);

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// ---------- helpers ----------

function sniffImage(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return "png";
  if (buf.subarray(0, 4).toString("latin1") === "RIFF" && buf.subarray(8, 12).toString("latin1") === "WEBP")
    return "webp";
  return null;
}

const isPdf = (buf) => buf.subarray(0, 5).toString("latin1") === "%PDF-";

const slugify = (name) =>
  name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "photo";

async function readGallery() {
  try {
    const list = JSON.parse(await fs.readFile(GALLERY_JSON, "utf8"));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

async function writeGallery(list) {
  await fs.mkdir(path.dirname(GALLERY_JSON), { recursive: true });
  await fs.writeFile(GALLERY_JSON, JSON.stringify(list, null, 2) + "\n");
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BYTES) {
        reject(new HttpError(413, "File is larger than 30 MB"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function readJson(req) {
  try {
    return JSON.parse((await readBody(req)).toString("utf8"));
  } catch {
    throw new HttpError(400, "Invalid JSON");
  }
}

function send(res, status, body, type = "application/json; charset=utf-8") {
  res.writeHead(status, {
    "Content-Type": type,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(type.startsWith("application/json") ? JSON.stringify(body) : body);
}

/** Resolve a gallery file name safely (no path traversal). */
function galleryPath(file) {
  const name = path.basename(String(file || ""));
  if (!name || name !== file) throw new HttpError(400, "Bad file name");
  return path.join(GALLERY_DIR, name);
}

async function state() {
  let resume = null;
  if (existsSync(RESUME_FILE)) {
    const stat = await fs.stat(RESUME_FILE);
    resume = { size: stat.size, updated: stat.mtime.toISOString() };
  }
  return { resume, gallery: await readGallery() };
}

// ---------- routes ----------

async function handle(req, res) {
  // Only answer requests addressed to this machine (blocks DNS rebinding).
  if (!ALLOWED_HOSTS.has(req.headers.host ?? "")) throw new HttpError(403, "Forbidden");

  const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
  const { pathname } = url;

  // State-changing requests must carry a custom header. Browsers will not send
  // it cross-site without a CORS preflight, which this server never approves.
  if (req.method !== "GET" && req.headers["x-admin"] !== "1") {
    throw new HttpError(403, "Missing admin header");
  }

  if (req.method === "GET" && pathname === "/") return send(res, 200, PAGE, "text/html; charset=utf-8");
  if (req.method === "GET" && pathname === "/api/state") return send(res, 200, await state());

  // Previews for the admin page
  if (req.method === "GET" && pathname === "/preview/resume.pdf") {
    if (!existsSync(RESUME_FILE)) throw new HttpError(404, "No resume");
    return send(res, 200, await fs.readFile(RESUME_FILE), "application/pdf");
  }
  if (req.method === "GET" && pathname.startsWith("/preview/gallery/")) {
    const file = galleryPath(decodeURIComponent(pathname.slice("/preview/gallery/".length)));
    if (!existsSync(file)) throw new HttpError(404, "Not found");
    const ext = path.extname(file).slice(1);
    const type = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" }[ext] ?? "application/octet-stream";
    return send(res, 200, await fs.readFile(file), type);
  }

  // Resume
  if (req.method === "POST" && pathname === "/api/resume") {
    const body = await readBody(req);
    if (!isPdf(body)) throw new HttpError(415, "Resume must be a PDF");
    await fs.mkdir(path.dirname(RESUME_FILE), { recursive: true });
    await fs.writeFile(RESUME_FILE, body);
    return send(res, 200, await state());
  }
  if (req.method === "DELETE" && pathname === "/api/resume") {
    await fs.rm(RESUME_FILE, { force: true });
    return send(res, 200, await state());
  }

  // Gallery
  if (req.method === "POST" && pathname === "/api/gallery") {
    const body = await readBody(req);
    const ext = sniffImage(body);
    if (!ext) throw new HttpError(415, "Photos must be JPG, PNG or WebP");
    const original = decodeURIComponent(String(req.headers["x-filename"] ?? "photo"));
    const caption = decodeURIComponent(String(req.headers["x-caption"] ?? "")).slice(0, 200);
    const file = `${slugify(original)}-${Date.now().toString(36)}.${ext}`;
    await fs.mkdir(GALLERY_DIR, { recursive: true });
    await fs.writeFile(path.join(GALLERY_DIR, file), body);
    const list = await readGallery();
    list.unshift({ file, caption });
    await writeGallery(list);
    return send(res, 200, await state());
  }
  if (req.method === "POST" && pathname === "/api/gallery/caption") {
    const { file, caption } = await readJson(req);
    const list = await readGallery();
    const item = list.find((entry) => entry.file === file);
    if (!item) throw new HttpError(404, "Photo not found");
    item.caption = String(caption ?? "").slice(0, 200);
    await writeGallery(list);
    return send(res, 200, await state());
  }
  if (req.method === "POST" && pathname === "/api/gallery/move") {
    const { file, direction } = await readJson(req);
    const list = await readGallery();
    const from = list.findIndex((entry) => entry.file === file);
    const to = from + (direction === "up" ? -1 : 1);
    if (from === -1) throw new HttpError(404, "Photo not found");
    if (to >= 0 && to < list.length) {
      [list[from], list[to]] = [list[to], list[from]];
      await writeGallery(list);
    }
    return send(res, 200, await state());
  }
  if (req.method === "DELETE" && pathname === "/api/gallery") {
    const file = url.searchParams.get("file") ?? "";
    const target = galleryPath(file);
    const list = await readGallery();
    if (!list.some((entry) => entry.file === file)) throw new HttpError(404, "Photo not found");
    await writeGallery(list.filter((entry) => entry.file !== file));
    await fs.rm(target, { force: true });
    return send(res, 200, await state());
  }

  throw new HttpError(404, "Not found");
}

const server = http.createServer((req, res) => {
  handle(req, res).catch((error) => {
    const status = error instanceof HttpError ? error.status : 500;
    if (status === 500) console.error(error);
    if (!res.headersSent) send(res, status, { error: error.message });
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Portfolio admin running at http://${HOST}:${PORT}  (this computer only)`);
  console.log("Press Ctrl+C to stop.");
});

// ---------- admin page ----------

const PAGE = /* html */ `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" />
<title>Portfolio admin</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #e5e5e5; color: #111; font: 15px/1.45 "Helvetica Neue", Arial, sans-serif; }
  main { max-width: 64rem; margin: 0 auto; padding: 1.5rem; }
  section { background: #f6ede1; padding: 1.25rem 1.5rem 1.5rem; margin-bottom: 0.75rem; }
  section.blue { background: #b7c8c8; }
  header { display: grid; grid-template-columns: 1fr 4fr; gap: 1.5rem; border-top: 1px solid rgb(0 0 0 / .35); border-bottom: 1px solid rgb(0 0 0 / .35); padding: .6rem 0; margin-bottom: 1rem; }
  .label { font-size: 12px; font-weight: 600; }
  h1, h2 { margin: 0; font-weight: 500; letter-spacing: -0.02em; }
  h1 { font-size: 1.4rem; } h2 { font-size: 1.3rem; }
  p { margin: .25rem 0 1rem; }
  .muted { color: rgb(0 0 0 / .6); }
  .row { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; }
  button, .btn { border: 1px solid #111; background: transparent; padding: .45rem .9rem; font: inherit; font-size: 13px; cursor: pointer; color: inherit; text-decoration: none; }
  button:hover, .btn:hover { background: #111; color: #fff; }
  button.solid { background: #111; color: #fff; }
  button:disabled { opacity: .5; cursor: progress; }
  input[type=text] { border: 1px solid rgb(0 0 0 / .35); background: rgb(255 255 255 / .6); padding: .45rem .6rem; font: inherit; font-size: 13px; min-width: 0; flex: 1; }
  input[type=file] { font-size: 13px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr)); gap: .75rem; margin-top: 1rem; }
  .card { background: rgb(255 255 255 / .55); padding: .5rem; display: flex; flex-direction: column; gap: .5rem; }
  .card img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; display: block; background: #ddd; }
  .card .row button { padding: .3rem .55rem; }
  #status { position: fixed; bottom: 1rem; right: 1rem; background: #111; color: #fff; padding: .5rem .9rem; font-size: 13px; display: none; }
  #status.error { background: #a11; }
  iframe { width: 100%; height: 22rem; border: 1px solid rgb(0 0 0 / .35); background: #fff; margin-top: 1rem; }
</style>
</head>
<body>
<main>
  <header><span class="label">LINING AO</span><h1>Portfolio admin <span class="muted" style="font-size:.85rem">(local only)</span></h1></header>

  <section class="blue">
    <header><span class="label">4.0</span><h2>Resume</h2></header>
    <p id="resume-status" class="muted">Loading…</p>
    <div class="row">
      <input id="resume-file" type="file" accept="application/pdf" />
      <button id="resume-upload" class="solid">Upload PDF</button>
      <button id="resume-delete">Remove</button>
    </div>
    <iframe id="resume-preview" title="Resume preview" hidden></iframe>
  </section>

  <section>
    <header><span class="label">3.0</span><h2>Gallery</h2></header>
    <p class="muted">JPG, PNG or WebP, up to 30 MB each. New photos are added to the top.</p>
    <div class="row">
      <input id="photo-files" type="file" accept="image/jpeg,image/png,image/webp" multiple />
      <input id="photo-caption" type="text" placeholder="Caption (optional, applies to this upload)" />
      <button id="photo-upload" class="solid">Upload</button>
    </div>
    <div id="gallery" class="grid"></div>
  </section>

  <p class="muted">Changes are saved into the project. Run <code>npm run deploy</code> to publish them.</p>
</main>
<div id="status"></div>
<script>
  const $ = (id) => document.getElementById(id);
  const statusEl = $("status");
  let hideTimer;
  function flash(message, isError) {
    statusEl.textContent = message;
    statusEl.className = isError ? "error" : "";
    statusEl.style.display = "block";
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => (statusEl.style.display = "none"), 3000);
  }

  async function api(method, url, body, headers = {}) {
    const res = await fetch(url, { method, body, headers: { "x-admin": "1", ...headers } });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || res.statusText);
    return data;
  }

  async function busy(button, task, done) {
    button.disabled = true;
    try { render(await task()); flash(done); }
    catch (error) { flash(error.message, true); }
    finally { button.disabled = false; }
  }

  function render(state) {
    const r = state.resume;
    $("resume-status").textContent = r
      ? "Current resume: " + (r.size / 1024).toFixed(0) + " KB, updated " + new Date(r.updated).toLocaleString()
      : "No resume uploaded yet. The public page shows \\"coming soon\\".";
    $("resume-delete").disabled = !r;
    const preview = $("resume-preview");
    preview.hidden = !r;
    if (r) preview.src = "/preview/resume.pdf?v=" + encodeURIComponent(r.updated);

    const grid = $("gallery");
    grid.replaceChildren();
    if (!state.gallery.length) {
      const empty = document.createElement("p");
      empty.className = "muted";
      empty.textContent = "No photos yet.";
      grid.append(empty);
    }
    state.gallery.forEach((item, index) => {
      const card = document.createElement("div");
      card.className = "card";

      const img = document.createElement("img");
      img.src = "/preview/gallery/" + encodeURIComponent(item.file);
      img.alt = item.caption || item.file;
      img.loading = "lazy";

      const caption = document.createElement("input");
      caption.type = "text";
      caption.value = item.caption || "";
      caption.placeholder = "Caption";
      caption.addEventListener("change", () =>
        busy(caption, () => api("POST", "/api/gallery/caption",
          JSON.stringify({ file: item.file, caption: caption.value }),
          { "content-type": "application/json" }), "Caption saved"));

      const row = document.createElement("div");
      row.className = "row";
      const move = (label, direction, disabled) => {
        const b = document.createElement("button");
        b.textContent = label;
        b.disabled = disabled;
        b.addEventListener("click", () => busy(b, () => api("POST", "/api/gallery/move",
          JSON.stringify({ file: item.file, direction }),
          { "content-type": "application/json" }), "Moved"));
        return b;
      };
      const del = document.createElement("button");
      del.textContent = "Delete";
      del.addEventListener("click", () => {
        if (!confirm("Delete this photo?")) return;
        busy(del, () => api("DELETE", "/api/gallery?file=" + encodeURIComponent(item.file)), "Deleted");
      });
      row.append(move("↑", "up", index === 0), move("↓", "down", index === state.gallery.length - 1), del);

      card.append(img, caption, row);
      grid.append(card);
    });
  }

  $("resume-upload").addEventListener("click", (event) => {
    const file = $("resume-file").files[0];
    if (!file) return flash("Choose a PDF first", true);
    busy(event.currentTarget, () => api("POST", "/api/resume", file, { "content-type": "application/pdf" }), "Resume uploaded");
    $("resume-file").value = "";
  });

  $("resume-delete").addEventListener("click", (event) => {
    if (!confirm("Remove the resume?")) return;
    busy(event.currentTarget, () => api("DELETE", "/api/resume"), "Resume removed");
  });

  $("photo-upload").addEventListener("click", async (event) => {
    const files = [...$("photo-files").files];
    if (!files.length) return flash("Choose at least one photo", true);
    const caption = $("photo-caption").value;
    const button = event.currentTarget;
    button.disabled = true;
    try {
      let state;
      // Upload oldest-selected last so the first selected ends up on top
      for (const file of files.reverse()) {
        state = await api("POST", "/api/gallery", file, {
          "content-type": file.type || "application/octet-stream",
          "x-filename": encodeURIComponent(file.name),
          "x-caption": encodeURIComponent(caption),
        });
      }
      render(state);
      flash(files.length === 1 ? "Photo uploaded" : files.length + " photos uploaded");
      $("photo-files").value = "";
      $("photo-caption").value = "";
    } catch (error) {
      flash(error.message, true);
    } finally {
      button.disabled = false;
    }
  });

  api("GET", "/api/state").then(render).catch((error) => flash(error.message, true));
</script>
</body>
</html>`;
