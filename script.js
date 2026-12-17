// ---------- РАСПИСАНИЕ (даты открытия частей) ----------
const SCHEDULE = {
  vika: {
    1: '2026-12-27',
    2: '2026-12-28',
    3: '2026-12-29',
    4: '2026-12-30',
    5: '2026-12-31',
  },
  dima: {
    1: '2026-12-27',
    2: '2026-12-28',
    3: '2026-12-29',
    4: '2026-12-30',
    5: '2026-12-31',
  }
};

// ---------- ХРАНИЛИЩЕ ----------
const STORAGE_KEY = 'arg_podarok_progress_v1';

function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveProgress(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

let progress = loadProgress();

// ---------- ПЕРЕКЛЮЧАТЕЛЬ ДЕЛ ----------
document.querySelectorAll('.case-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.case-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.case-pane').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');

    const caseId = btn.dataset.case;
    const pane = document.getElementById('case-' + caseId);
    pane.classList.add('active');
    document.body.dataset.theme = pane.dataset.theme;

    // запомнить активное дело
    progress.activeCase = caseId;
    saveProgress(progress);
  });
});

// ---------- ЛОГИКА ЧАСТЕЙ ----------
document.querySelectorAll('.case-pane').forEach(casePane => {
  const caseId = casePane.id.replace('case-', '');
  const tabs = casePane.querySelectorAll('.part-tab');
  const panes = casePane.querySelectorAll('.part-pane');
  const finalBox = casePane.querySelector('.final');

  // ---- восстановить решённые части из хранилища ----
  panes.forEach(pane => {
    const partNum = pane.dataset.part;
    if (progress[caseId]?.solved?.[partNum]) {
      pane.dataset.solved = 'true';
      pane.querySelector('.status').textContent = 'открыто';
      pane.querySelector('.status').classList.add('ok');
      const input = pane.querySelector('input');
      const btn = pane.querySelector('button');
      if (input) { input.disabled = true; input.value = progress[caseId].codes?.[partNum] || ''; }
      if (btn) btn.disabled = true;
      pane.querySelector('.msg').textContent = pane.dataset.ok || '✓ Верно.';
      pane.querySelector('.msg').className = 'msg ok';
    }
  });

  // дата наступила?
  function isDateOpen(partNum) {
    const dateStr = SCHEDULE[caseId]?.[partNum];
    if (!dateStr) return true;
    const openDate = new Date(dateStr + 'T00:00:00');
    return new Date() >= openDate;
  }

  // предыдущая часть решена?
  function isPrevSolved(partNum) {
    if (Number(partNum) === 1) return true;
    const prev = casePane.querySelector(`.part-pane[data-part="${Number(partNum) - 1}"]`);
    return prev?.dataset.solved === 'true';
  }

  function isOpen(partNum) {
    return isDateOpen(partNum) && isPrevSolved(partNum);
  }

  function formatDate(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  }

  function applySchedule() {
    tabs.forEach(tab => {
      const partNum = tab.dataset.part;
      const dateStr = SCHEDULE[caseId]?.[partNum];
      const dateEl = tab.querySelector('.lock-date');
      const pane = casePane.querySelector(`.part-pane[data-part="${partNum}"]`);

      if (pane?.dataset.solved === 'true') {
        tab.classList.remove('locked');
        tab.classList.add('done');
        if (dateEl) dateEl.textContent = '';
        return;
      }

      if (!isOpen(partNum)) {
        tab.classList.add('locked');
        if (!isDateOpen(partNum)) {
          if (dateEl) dateEl.textContent = 'с ' + formatDate(dateStr);
        } else if (!isPrevSolved(partNum)) {
          if (dateEl) dateEl.textContent = 'сначала часть ' + (Number(partNum) - 1);
        }
      } else {
        tab.classList.remove('locked');
        if (dateEl) dateEl.textContent = '';
      }
    });
  }

  // ---- переключение вкладок ----
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      if (tab.classList.contains('locked')) return;
      const partNum = tab.dataset.part;

      tabs.forEach(t => t.classList.remove('active'));
      panes.forEach(p => p.classList.remove('active'));

      tab.classList.add('active');
      casePane.querySelector(`.part-pane[data-part="${partNum}"]`).classList.add('active');

      // запомнить активную вкладку
      progress.activeTab = progress.activeTab || {};
      progress.activeTab[caseId] = partNum;
      saveProgress(progress);
    });
  });

  // ---- проверка кодов ----
  panes.forEach(pane => {
    const input = pane.querySelector('input');
    const btn = pane.querySelector('button');
    const msg = pane.querySelector('.msg');
    const status = pane.querySelector('.status');
    const partNum = pane.dataset.part;

    btn.addEventListener('click', () => {
      if (!isOpen(partNum)) {
        if (!isDateOpen(partNum)) {
          msg.textContent = '⏳ Часть ещё не открыта по времени.';
        } else {
          msg.textContent = '🔒 Сначала заверши предыдущую часть.';
        }
        msg.className = 'msg bad';
        return;
      }

      const code = input.value.trim().toUpperCase();
      const expected = pane.dataset.code.toUpperCase();

      if (code === expected) {
        pane.dataset.solved = 'true';
        status.textContent = 'открыто';
        status.classList.add('ok');

        msg.textContent = pane.dataset.ok || '✓ Верно. Следующая часть разблокирована.';
        msg.className = 'msg ok';

        input.disabled = true;
        btn.disabled = true;

        // сохранить решённую часть
        progress[caseId] = progress[caseId] || {};
        progress[caseId].solved = progress[caseId].solved || {};
        progress[caseId].solved[partNum] = true;
        progress[caseId].codes = progress[caseId].codes || {};
        progress[caseId].codes[partNum] = input.value.trim();
        saveProgress(progress);

        const currentTab = casePane.querySelector(`.part-tab[data-part="${partNum}"]`);
        currentTab.classList.add('done');
        currentTab.classList.remove('locked');

        applySchedule();

        const allSolved = [...panes].every(p => p.dataset.solved === 'true');
        if (allSolved) finalBox.classList.add('show');
      } else {
        msg.textContent = pane.dataset.bad || '✗ Неверный код. Попробуй ещё.';
        msg.className = 'msg bad';
      }
    });

    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') btn.click();
    });
  });

  // ---- показать финал, если всё решено ----
  const allSolved = [...panes].every(p => p.dataset.solved === 'true');
  if (allSolved) finalBox.classList.add('show');

  // ---- восстановить активную вкладку ----
  const savedTab = progress.activeTab?.[caseId];
  if (savedTab) {
    const tab = casePane.querySelector(`.part-tab[data-part="${savedTab}"]`);
    if (tab && !tab.classList.contains('locked')) {
      tabs.forEach(t => t.classList.remove('active'));
      panes.forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      casePane.querySelector(`.part-pane[data-part="${savedTab}"]`).classList.add('active');
    }
  }

  applySchedule();
  setInterval(applySchedule, 60000);
});

// ---------- ВОССТАНОВИТЬ АКТИВНОЕ ДЕЛО ----------
if (progress.activeCase) {
  const btn = document.querySelector(`.case-btn[data-case="${progress.activeCase}"]`);
  if (btn) btn.click();
} else {
  document.body.dataset.theme = 'cyan';
}

// ---------- КНОПКА СБРОСА (добавь в HTML, если нужно) ----------
const resetBtn = document.getElementById('reset-progress');
if (resetBtn) {
  resetBtn.addEventListener('click', () => {
    if (confirm('Сбросить весь прогресс? Это действие нельзя отменить.')) {
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
    }
  });
}