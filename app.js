// ── Tabs ──────────────────────────────────────────────────────────────────────
document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById("tab-" + tab.dataset.tab).classList.add("active");
  });
});

// ── Minimize / expand ─────────────────────────────────────────────────────────
let minimized = false;
const content = document.getElementById("content");

document.getElementById("btn-minimize").addEventListener("click", () => {
  minimized = !minimized;
  if (minimized) {
    content.style.display = "none";
    window.nook.minimize();
  } else {
    content.style.display = "flex";
    window.nook.expand();
  }
});

// ── Toast ─────────────────────────────────────────────────────────────────────
function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2400);
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function fmtSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / 1048576).toFixed(1) + " MB";
}
function fileIcon(name) {
  const ext = (name.split(".").pop() || "").toLowerCase();
  const map = { pdf:"📄", png:"🖼️", jpg:"🖼️", jpeg:"🖼️", gif:"🖼️", mp3:"🎵", mp4:"🎬", mov:"🎬", zip:"🗜️", doc:"📝", docx:"📝" };
  return map[ext] || "📎";
}

// ── Spotify controls ──────────────────────────────────────────────────────────
document.getElementById("ctrl-prev").addEventListener("click", () => window.nook.spotifyCmd("prev"));
document.getElementById("ctrl-next").addEventListener("click", () => window.nook.spotifyCmd("next"));
document.getElementById("ctrl-play").addEventListener("click", async () => {
  await window.nook.spotifyCmd("toggle");
  updateNowPlaying();
});

async function updateNowPlaying() {
  const [t, a] = await Promise.all([
    window.nook.spotifyCmd("track"),
    window.nook.spotifyCmd("artist"),
  ]);
  document.getElementById("np-track").textContent  = t.ok  ? t.result  : "—";
  document.getElementById("np-artist").textContent = a.ok  ? a.result  : "Not playing";
}

updateNowPlaying();
setInterval(updateNowPlaying, 5000);

// ── Files → Downloads (uses real file path) ───────────────────────────────────
const dropZone  = document.getElementById("drop-zone");
const fileInput = document.getElementById("file-input");
const fileList  = document.getElementById("file-list");

dropZone.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", () => handleFiles(Array.from(fileInput.files)));

dropZone.addEventListener("dragover", e => { e.preventDefault(); dropZone.classList.add("hovering"); });
dropZone.addEventListener("dragleave", () => dropZone.classList.remove("hovering"));
dropZone.addEventListener("drop", e => {
  e.preventDefault();
  dropZone.classList.remove("hovering");
  handleFiles(Array.from(e.dataTransfer.files));
});

async function handleFiles(files) {
  for (const file of files) {
    const srcPath = window.nook.getFilePath(file);
    if (!srcPath) { toast("Can't read path"); continue; }
    await window.nook.saveToDownloads(srcPath, file.name);
    const item = document.createElement("div");
    item.className = "file-item";
    item.innerHTML = `
      <span class="fi-icon">${fileIcon(file.name)}</span>
      <span class="fi-name" title="${file.name}">${file.name}</span>
      <span class="fi-size">${fmtSize(file.size)}</span>
      <span class="fi-action">✓</span>
    `;
    fileList.prepend(item);
    toast(`Saved: ${file.name}`);
  }
}

// ── AirDrop (uses real file path) ─────────────────────────────────────────────
const airdropZone  = document.getElementById("airdrop-zone");
const airdropInput = document.getElementById("airdrop-input");
const airdropList  = document.getElementById("airdrop-list");
const airdropBtn   = document.getElementById("airdrop-btn");

let airdropFiles = [];

airdropZone.addEventListener("click", () => airdropInput.click());
airdropInput.addEventListener("change", () => addAirdropFiles(Array.from(airdropInput.files)));

airdropZone.addEventListener("dragover", e => { e.preventDefault(); airdropZone.classList.add("hovering"); });
airdropZone.addEventListener("dragleave", () => airdropZone.classList.remove("hovering"));
airdropZone.addEventListener("drop", e => {
  e.preventDefault();
  airdropZone.classList.remove("hovering");
  addAirdropFiles(Array.from(e.dataTransfer.files));
});

function addAirdropFiles(files) {
  airdropFiles = [...airdropFiles, ...files];
  renderAirdropList();
}

function renderAirdropList() {
  airdropList.innerHTML = "";
  airdropFiles.forEach((file, i) => {
    const item = document.createElement("div");
    item.className = "file-item";
    item.innerHTML = `
      <span class="fi-icon">${fileIcon(file.name)}</span>
      <span class="fi-name" title="${file.name}">${file.name}</span>
      <span class="fi-size">${fmtSize(file.size)}</span>
      <span class="fi-remove" data-i="${i}">✕</span>
    `;
    item.querySelector(".fi-remove").addEventListener("click", () => {
      airdropFiles.splice(i, 1);
      renderAirdropList();
    });
    airdropList.appendChild(item);
  });
  airdropBtn.disabled = airdropFiles.length === 0;
}

airdropBtn.addEventListener("click", async () => {
  if (!airdropFiles.length) return;
  for (const file of airdropFiles) {
    const srcPath = window.nook.getFilePath(file);
    if (!srcPath) { toast("Can't read path"); continue; }
    await window.nook.airdropFile(srcPath);
  }
  toast("AirDrop sheet opened");
});
