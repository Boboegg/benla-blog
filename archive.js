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

const blog = section === "articles";
const sort = document.querySelector(".sort");
const showcase = document.querySelector(".showcase");
const topicList = document.querySelector(".topic-list");
const topicButtons = new Map();
const icons = ["media", "reading", "life", "sound"];

function symbol(key) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  const use = document.createElementNS(ns, "use");
  use.setAttribute("href", "#symbol-" + (key || "all"));
  svg.setAttribute("aria-hidden", "true");
  svg.append(use);
  return svg;
}

function excerpt(item, limit) {
  const body = (indexText[item.url] || item.summary || "").split("\n")
    .map(s => s.trim()).filter(s => s && s !== item.title && !/^(?:圖|照片|攝影|文)[／/:：]|^https?:\/\//.test(s))
    .join(" ").replace(/https?:\/\/[^\s]+/g, "").replace(/\s+/g, " ").trim();
  if (body.length <= limit) return body;
  const start = body.slice(0, limit);
  const stop = Math.max(...["。", "！", "？", "」"].map(s => start.lastIndexOf(s)));
  return stop >= limit * .52 ? start.slice(0, stop + 1) : start.replace(/[，、；：\s]+$/u, "") + "…";
}

function imageFor(item, priority) {
  const img = element("img");
  img.alt = "";
  img.loading = priority ? "eager" : "lazy";
  if (priority) img.fetchPriority = "high";
  img.src = item.photo;
  return img;
}

function blogEntry(item) {
  const row = element("article", "", "post");
  const link = element("a", "", "post-link");
  link.href = item.url;
  link.setAttribute("aria-label", item.title);
  const frame = element("div", "", "post-frame");
  if (item.photo) {
    frame.append(imageFor(item, false));
  } else {
    frame.classList.add("drawing", "art-" + item.category);
    frame.append(symbol(item.category));
  }
  const copy = element("div", "", "post-copy");
  const meta = element("div", "", "post-meta");
  const date = element("time", item.date.replaceAll("-", "."));
  date.dateTime = item.date;
  meta.append(element("span", item.label), date);
  const summary = excerpt(item, 88);
  copy.append(meta, element("h3", item.title));
  if (summary) copy.append(element("p", summary));
  const read = element("span", "閱讀全文", "read-more");
  read.append(element("span", "⟶"));
  copy.append(read);
  link.append(frame, copy);
  row.append(link);
  return row;
}

if (blog) {
  for (const key of ["", ...icons, ...[...labels.keys()].filter(k => !icons.includes(k))]) {
    if (key && !labels.has(key)) continue;
    const action = element("button");
    action.type = "button";
    const count = key ? items.filter(i => i.category === key).length : items.length;
    action.append(symbol(key), element("span", labels.get(key) || "全部文章"), element("small", String(count)));
    action.addEventListener("click", () => {
      topic.value = key;
      apply();
      if (results.getBoundingClientRect().top < 0) form.scrollIntoView({block: "start"});
    });
    topicList.append(action);
    topicButtons.set(key, action);
  }
  const slides = showcase.querySelector(".slides");
  const picks = showcase.dataset.picks.split(" ").map(url => items.find(item => item.url === url))
    .filter(item => item?.photo);
  let currentSlide = 0;
  function showSlide(i) {
    currentSlide = (i + picks.length) % picks.length;
    const item = picks[currentSlide];
    const link = element("a", "", "slide");
    link.href = item.url;
    link.setAttribute("aria-label", "精選文章 ｜ " + item.title);
    const copy = element("div", "", "slide-copy");
    copy.append(element("h2", item.title), element("p", item.teaser || excerpt(item, 57)));
    link.append(imageFor(item, true), element("span", "精選文章", "ribbon"), copy);
    slides.replaceChildren(link);
    showcase.querySelector(".slide-count").textContent = (currentSlide + 1) + " / " + picks.length;
  }
  if (picks.length) showSlide(0);
  showcase.querySelector(".slide-tools").hidden = picks.length < 2;
  showcase.querySelectorAll("button").forEach((button, i) => {
    button.addEventListener("click", () => showSlide(currentSlide + (i ? 1 : -1)));
  });
  sort.addEventListener("change", apply);
}

function result(item) {
  if (blog) return blogEntry(item);
  const row = element("article", "", "result");
  const meta = element("div", "", "result-info");
  const date = element("time", item.date.replaceAll("-", ".") + (item.kind === "podcasts" ? " 上架" : ""));
  date.dateTime = item.date;
  meta.append(date, element("span", item.label));
  const info = element("div");
  const title = element("h2");
  const articleLink = element(item.stream ? "button" : "a", item.title, "listen");
  if (item.stream) {
    articleLink.type = "button";
    articleLink.addEventListener("click", () => row.querySelector(".play").click());
  } else if (item.kind === "articles") {
    articleLink.href = item.url;
  }
  title.append(articleLink);
  info.append(title);
  if (item.summary) info.append(element("p", item.summary));
  const sources = element("div", "", "sources");
  const action = item.kind === "articles" ? "閱讀全文 →" : "本集連結 →";
  const primary = element("a", action);
  primary.href = item.url;
  primary.setAttribute("aria-label", action + " ｜ " + item.title);
  sources.append(primary);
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
  if (blog && sort.value === "old") matches.reverse();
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
  if (blog) {
    const filtered = Boolean(q.value.trim() || topic.value || year.value);
    const oldest = sort.value === "old";
    showcase.hidden = filtered || oldest || current !== 1 || !showcase.querySelector(".slide");
    form.querySelector('[type="reset"]').hidden = !filtered && !oldest;
    for (const [key, button] of topicButtons) button.setAttribute("aria-pressed", String(key === topic.value));
    document.querySelector(".feed-head h2").textContent = q.value.trim() ? "搜尋結果" :
      labels.get(topic.value) || (year.value ? year.value + " 年" : (oldest || current !== 1 ? "所有文章" : "最新文章"));
    statusLine.textContent = "共 " + matches.length + " 篇";
    if (!matches.length) {
      const reset = element("button", "查看全部文章");
      reset.type = "button";
      reset.addEventListener("click", () => form.reset());
      const empty = element("div", "", "empty-blog");
      empty.append(element("p", "找不到符合的文章，請換個關鍵字或放寬篩選條件。"), reset);
      results.append(empty);
    }
  }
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
  if (blog && sort.value === "old") url.searchParams.set("sort", "old");
  history.replaceState(null, "", url.href);
  render();
}

function loadFilters() {
  const params = new URLSearchParams(location.search);
  q.value = (params.get("q") || "").slice(0, q.maxLength);
  topic.value = labels.has(params.get("topic")) ? params.get("topic") : "";
  year.value = years.has(params.get("year")) ? params.get("year") : "";
  if (blog) sort.value = params.get("sort") === "old" ? "old" : "new";
  render();
}

form.addEventListener("submit", event => {
  event.preventDefault();
  apply();
});
form.addEventListener("reset", event => {
  event.preventDefault();
  q.value = topic.value = year.value = "";
  if (blog) sort.value = "new";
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
