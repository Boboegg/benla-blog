"use strict";

const section = document.body.dataset.page;
const items = catalog.filter(item => section === "search" || item.kind === section);
const form = document.querySelector(".filters");
const { q, topic, year } = form.elements;
const results = document.querySelector("#results");
const pager = document.querySelector(".pagination");
const statusLine = document.querySelector(".status");
const pageSize = 12;
if (section === "podcasts") {
  year.setAttribute("aria-label", "Podcast 上架年份");
  year.options[0].textContent = "所有上架年份";
}

topic.options[0].textContent = {
  articles: "所有文章主題", podcasts: "所有節目", search: "所有主題與節目"
}[section];
const labels = new Map(items.map(item => [item.category, item.label]));
for (const [key, label] of labels) topic.add(new Option(label, key));
const years = new Set(items.map(item => item.date.slice(0, 4)));
for (const value of years) year.add(new Option(value + " 年", value));
if (section === "search") q.focus({preventScroll: true});

function tidy(text) {
  return text.normalize("NFKC").toLowerCase().replaceAll("臺", "台").replace(/\s+/g, "");
}

const indexText = typeof articleText === "undefined" ? {} : articleText;
const searchKeys = new Map(items.map(item => [item, tidy([
  item.title, item.label, item.summary, item.source, item.date, indexText[item.url]
].join(" "))]));

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function result(item) {
  const row = element("article", "", "result");
  const meta = element("div", "", "result-info");
  const date = element("time", item.date.replaceAll("-", ".") + (item.kind === "podcasts" ? " 上架" : ""));
  date.dateTime = item.date;
  meta.append(date, element("span", item.label));
  const info = element("div");
  const title = element("h2");
  const articleLink = element("a", item.title, "listen");
  articleLink.href = item.url;
  title.append(articleLink);
  info.append(title);
  if (item.summary) info.append(element("p", item.summary));
  const sources = element("div", "", "sources");
  const action = item.kind === "articles" ? "閱讀全文 →" : item.source + " ↗";
  const primary = element("a", action);
  primary.href = item.url;
  primary.setAttribute("aria-label", action + " ｜ " + item.title);
  sources.append(primary);
  if (item.apple) {
    const apple = element("a", "Apple Podcasts ↗");
    apple.href = item.apple;
    apple.setAttribute("aria-label", "Apple Podcasts ｜ " + item.title);
    sources.append(apple);
  }
  if (item.stream) {
    const controls = element("div", "", "cover-control");
    const art = element("img");
    art.src = item.category + ".webp";
    art.alt = "";
    const play = element("button", "", "play");
    play.type = "button";
    play.dataset.stream = item.stream;
    play.setAttribute("aria-label", "播放 " + item.title);
    controls.append(art, play);
    row.append(controls);
  }
  row.append(meta, info, sources);
  return row;
}

function pageLink(page, label) {
  const link = element("a", label);
  const url = new URL(location.href);
  if (page === 1) url.searchParams.delete("page");
  else url.searchParams.set("page", page);
  link.href = url.href;
  return link;
}

function render() {
  const words = q.value.trim().split(/\s+/).map(tidy);
  const matches = items.filter(item => {
    if (topic.value && item.category !== topic.value) return false;
    if (year.value && !item.date.startsWith(year.value)) return false;
    const searchable = searchKeys.get(item);
    return words.every(word => searchable.includes(word));
  });
  const totalPages = Math.ceil(matches.length / pageSize);
  const requested = parseInt(new URLSearchParams(location.search).get("page"), 10);
  const current = Math.max(1, Math.min(totalPages, requested || 1));
  const first = (current - 1) * pageSize;
  const visible = matches.slice(first, first + pageSize);
  results.replaceChildren(...visible.map(result));
  results.dispatchEvent(new Event("resultsrendered"));
  let message = "共 " + matches.length.toLocaleString("zh-TW") + " 筆";
  if (totalPages > 1) {
    message += "，顯示第 " + (first + 1) + "–" + (first + visible.length) + " 筆";
  }
  statusLine.textContent = matches.length ? message : "找不到符合的內容，請換個關鍵字或清除篩選。";
  pager.replaceChildren();
  if (totalPages > 1) {
    if (current > 1) pager.append(pageLink(current - 1, "← 上一頁"));
    pager.append(element("span", "第 " + current + " / " + totalPages + " 頁"));
    if (current < totalPages) pager.append(pageLink(current + 1, "下一頁 →"));
  }
}

function apply() {
  const url = new URL(location.href);
  url.search = "";
  for (const control of [q, topic, year]) {
    if (control.value.trim()) url.searchParams.set(control.name, control.value.trim());
  }
  history.replaceState(null, "", url.href);
  render();
}

function loadFilters() {
  const params = new URLSearchParams(location.search);
  q.value = (params.get("q") || "").slice(0, q.maxLength);
  topic.value = labels.has(params.get("topic")) ? params.get("topic") : "";
  year.value = years.has(params.get("year")) ? params.get("year") : "";
  render();
}

form.addEventListener("submit", event => {
  event.preventDefault();
  apply();
});
form.addEventListener("reset", event => {
  event.preventDefault();
  q.value = topic.value = year.value = "";
  apply();
  q.focus();
});
q.addEventListener("input", event => {
  if (!event.isComposing) apply();
});
q.addEventListener("compositionend", apply);
topic.addEventListener("change", apply);
year.addEventListener("change", apply);
window.addEventListener("pageshow", loadFilters);
loadFilters();
