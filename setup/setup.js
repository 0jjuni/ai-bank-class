(function () {
  var STORE_KEY = "ai-bank-class-setup";
  var PAGE_URL = "https://0jjuni.github.io/ai-bank-class/setup/";
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) {}
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(saved)); } catch (e) {}
  }

  // 알림
  var toastEl = document.getElementById("toast");
  var toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-on"); }, 2000);
  }

  // 복사
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) {}
    ta.remove();
    return ok;
  }
  function copyText(text, btn, msg) {
    var done = function () {
      if (btn) {
        if (!btn.dataset.label) btn.dataset.label = btn.innerHTML;
        btn.textContent = "복사됨";
        btn.classList.add("is-copied");
        setTimeout(function () { btn.innerHTML = btn.dataset.label; btn.classList.remove("is-copied"); }, 1400);
      }
      toast(msg || "복사했습니다. 앱 입력창에 붙여 넣으세요.");
    };
    var fail = function () { toast("복사하지 못했습니다. 글자를 길게 눌러 직접 복사해 주세요."); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text) ? done() : fail(); });
    } else if (fallbackCopy(text)) {
      done();
    } else {
      fail();
    }
  }

  var sampleEl = document.getElementById("sample-text");
  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-copy-prev-text], [data-copy], [data-copy-sample]");
    if (!btn) return;
    if (btn.hasAttribute("data-copy")) {
      copyText(btn.getAttribute("data-copy"), btn);
    } else if (btn.hasAttribute("data-copy-sample")) {
      copyText("이 글에서 AI 티 나는 부분만 고쳐 줘.\n\n" + sampleEl.textContent.trim(), null,
        "요청과 연습용 글을 함께 복사했습니다.");
    } else {
      copyText(btn.previousElementSibling.textContent.trim(), btn);
    }
  });

  // PC로 보내기: 휴대폰 공유 창(카톡, 메일 등). 공유가 안 되는 브라우저는 주소 복사
  var sendBtn = document.getElementById("send-pc");
  sendBtn.addEventListener("click", function () {
    if (navigator.share) {
      navigator.share({ title: "AI 앱에 스킬 붙이기", url: PAGE_URL }).catch(function () {});
    } else {
      copyText(PAGE_URL, null, "주소를 복사했습니다. PC로 보내 두세요.");
    }
  });

  // 페이지 안 이동. Windows에서 애니메이션 효과를 꺼 두면 CSS smooth 스크롤이 꺼지므로 직접 돌린다
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var glideFrame = null;
  function gap() { return document.querySelector(".topbar").offsetHeight + 12; }
  function glideTo(el) {
    var start = window.pageYOffset;
    var end = Math.max(0, el.getBoundingClientRect().top + start - gap());
    var dist = end - start;
    if (Math.abs(dist) < 2) return;
    if (reduce) { window.scrollTo(0, end); return; }
    var duration = Math.min(700, 320 + Math.abs(dist) * 0.25);
    var t0 = null;
    if (glideFrame) cancelAnimationFrame(glideFrame);
    function step(now) {
      if (t0 === null) t0 = now;
      var p = Math.min(1, (now - t0) / duration);
      var eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      window.scrollTo(0, start + dist * eased);
      glideFrame = p < 1 ? requestAnimationFrame(step) : null;
    }
    glideFrame = requestAnimationFrame(step);
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute("href").length < 2) return;
    var target = document.getElementById(a.getAttribute("href").slice(1));
    if (!target) return;
    e.preventDefault();
    glideTo(target);
    history.replaceState(null, "", a.getAttribute("href"));
  });

  // 1단계: 지금 쓰는 AI → 설치할 앱
  var answerBtns = Array.prototype.slice.call(document.querySelectorAll(".answer"));
  var pickedEl = document.getElementById("picked");
  var pickedText = document.getElementById("picked-text");
  var freeNote = document.getElementById("free-note");
  var APP_NAME = { codex: "Codex", claude: "Claude" };

  function applyPick(app, why) {
    if (app) document.body.dataset.app = app;
    else delete document.body.dataset.app;
    answerBtns.forEach(function (b) {
      var on = !!app && b.dataset.pick === app && (b.dataset.why || "") === (why || "");
      b.setAttribute("aria-checked", String(on));
    });
    pickedEl.hidden = !app;
    if (app) {
      pickedText.textContent = APP_NAME[app] + "로 시작합니다. 2단계에 " + APP_NAME[app] + " 설치 방법만 남겨 두었습니다.";
      freeNote.hidden = why !== "free";
    }
  }
  answerBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      saved.app = b.dataset.pick;
      saved.why = b.dataset.why || "";
      save();
      applyPick(saved.app, saved.why);
    });
  });
  // 2단계 안의 "다른 앱으로 바꾸기"
  Array.prototype.forEach.call(document.querySelectorAll(".switch"), function (b) {
    b.addEventListener("click", function () {
      saved.app = b.dataset.pick;
      saved.why = b.dataset.pick === "codex" ? "paid" : "";
      save();
      applyPick(saved.app, saved.why);
      glideTo(document.getElementById("s2"));
    });
  });
  if (saved.app === "codex" || saved.app === "claude") applyPick(saved.app, saved.why || "");
  else applyPick("", "");

  // 지금 보고 있는 단계 (상단바 글자 + 진행 막대)
  var whereEl = document.getElementById("where");
  var barEl = document.getElementById("bar-fill");
  var stepEls = Array.prototype.slice.call(document.querySelectorAll("[data-step]"));
  var ticking = false;
  function updateWhere() {
    ticking = false;
    var line = gap() + window.innerHeight * 0.25;
    var current = null;
    stepEls.forEach(function (el) {
      if (el.getBoundingClientRect().top <= line) current = el;
    });
    whereEl.textContent = current ? current.dataset.label : "시작";
    var n = current ? Number(current.dataset.step) : 0;
    barEl.style.width = Math.min(100, n / 4 * 100) + "%";
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(updateWhere); }
  }, { passive: true });
  updateWhere();

  // 영상에 나온 스킬 목록
  var skills = window.CLASS_SKILLS || [];
  var listEl = document.getElementById("skill-list");
  var filtersEl = document.getElementById("filters");

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function promptFor(skill) {
    return "이 GitHub 링크의 스킬을 설치하고, 사용 방법을 알려줘.\n" + skill.repo;
  }
  function card(skill) {
    return '<li class="skill">' +
      '<div class="skill-top"><h3>' + esc(skill.name) + '</h3><span class="tag">' + esc(skill.use) + '</span></div>' +
      '<p>' + esc(skill.summary) + '</p>' +
      '<div class="skill-actions">' +
        '<button class="btn btn-primary" type="button" data-copy="' + esc(promptFor(skill)) + '">설치 요청 복사</button>' +
        '<button class="btn btn-ghost" type="button" data-intro="' + esc(skill.id) + '">어떻게 쓰나</button>' +
      '</div>' +
    '</li>';
  }

  var uses = ["전체"].concat(skills.map(function (s) { return s.use; })
    .filter(function (u, i, a) { return a.indexOf(u) === i; }));
  var current = "전체";
  function render() {
    var shown = skills.filter(function (s) { return current === "전체" || s.use === current; });
    listEl.innerHTML = shown.map(card).join("");
    Array.prototype.forEach.call(filtersEl.children, function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.use === current));
    });
  }
  filtersEl.innerHTML = uses.map(function (u) {
    return '<button class="chip" type="button" data-use="' + esc(u) + '" aria-pressed="false">' + esc(u) + '</button>';
  }).join("");
  filtersEl.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-use]");
    if (!b) return;
    current = b.dataset.use;
    render();
  });
  render();

  // 스킬 소개
  var introEl = document.getElementById("intro");
  var introBody = document.getElementById("intro-body");
  var lastOpener = null;
  function list(items) {
    return '<ul>' + items.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ul>';
  }
  function openIntro(skill, opener) {
    var it = skill.intro;
    var prompts = it.prompts.map(function (p) {
      return '<div class="req"><p class="req-text">' + esc(p) + '</p>' +
        '<button class="copy" type="button" data-copy-prev-text>복사</button></div>';
    }).join("");
    introBody.innerHTML =
      '<div class="intro-head">' +
        '<div><span class="tag">' + esc(skill.use) + '</span><h2 id="intro-title">' + esc(skill.name) + '</h2></div>' +
        '<button class="intro-close" type="button" data-close aria-label="닫기"><i class="ph ph-x" aria-hidden="true"></i></button>' +
      '</div>' +
      '<h3>어떤 스킬인가요</h3><p>' + esc(it.what) + '</p>' +
      '<h3>이럴 때 씁니다</h3>' + list(it.when) +
      '<h3>설치한 뒤 이렇게 부탁해 보세요</h3>' + prompts +
      '<h3>알아 둘 것</h3>' + list(it.notes) +
      '<div class="intro-foot">' +
        '<button class="btn btn-primary" type="button" data-copy="' + esc(promptFor(skill)) + '">설치 요청 복사</button>' +
        '<a class="repo" href="' + esc(skill.repo) + '" target="_blank" rel="noopener">GitHub에서 원문 보기</a>' +
      '</div>';
    lastOpener = opener;
    if (introEl.showModal) introEl.showModal(); else introEl.setAttribute("open", "");
    introBody.scrollTop = 0;
  }
  function closeIntro() {
    if (introEl.close) introEl.close(); else introEl.removeAttribute("open");
  }
  listEl.addEventListener("click", function (e) {
    var b = e.target.closest("[data-intro]");
    if (!b) return;
    var skill = skills.filter(function (s) { return s.id === b.dataset.intro; })[0];
    if (skill) openIntro(skill, b);
  });
  introEl.addEventListener("click", function (e) {
    if (e.target === introEl || e.target.closest("[data-close]")) closeIntro();
  });
  introEl.addEventListener("close", function () {
    if (lastOpener) lastOpener.focus();
  });
})();
