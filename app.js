/**
 * 今天吃什麼？Daily Food Wheel - 智慧食物決策轉盤
 * 115-1 商業設計系 自然科學與人工智慧 期末專題
 * 第 19 組：陳巧芮、紀語芊、蔡沛恩、鄭家嫈
 */

// ==================== 1. 分類定義（菜單資料統一由雲端資料庫 /api/foods 提供） ====================
const PRESET_CATEGORIES = [
  { id: 'lunch', name: '🍱 中午下課吃什麼 (午餐)', shortName: '下課午餐', desc: '12點下課別再互問，轉盤一秒決定！' },
  { id: 'dinner', name: '🍲 下班下課犒賞 (晚餐)', shortName: '晚餐犒賞', desc: '整天辛苦了，好好吃頓豐富的' },
  { id: 'dessert', name: '🍰 姐妹揪團下午茶 (甜點)', shortName: '下午茶手搖', desc: '糖分給予身心最高療癒' },
  { id: 'noodles', name: '🍜 吸溜麵食特輯', shortName: '麵食精選', desc: '吸溜吸溜，濃郁湯頭與彈牙麵條' },
  { id: 'breakfast', name: '🌅 晨光早八元氣 (早餐)', shortName: '早八早餐', desc: '早起的第一份美好儀式' },
  { id: 'late_night', name: '🌙 深夜放縱隨選 (宵夜)', shortName: '罪惡宵夜', desc: '深夜放縱，罪惡又快樂' }
];

// API 端點（雲端共用菜單存於 Neon Postgres，僅個人偏好與本機抽籤紀錄使用 localStorage）
const FOODS_API_URL = '/api/foods';

function createEmptyFoodData() {
  const empty = {};
  PRESET_CATEGORIES.forEach((cat) => {
    empty[cat.id] = [];
  });
  return empty;
}

function escapeHtml(text) {
  return String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// 輪盤精選清新柔和配色表
const WHEEL_PALETTE = [
  '#FF7E67', '#FFA45B', '#FFD166', '#06D6A0', 
  '#118AB2', '#7209B7', '#F72585', '#4CC9F0',
  '#48CAE4', '#52B788', '#FB8500', '#8338EC'
];

// ==================== 2. 全域狀態管理 (State Management) ====================
class FoodWheelApp {
  constructor() {
    this.currentCategory = 'lunch';
    this.foodData = createEmptyFoodData();
    this.cloudReady = false;
    this.cloudLoading = true;
    this.cloudError = '';
    this.isMutating = false;
    this.history = this.loadHistory();
    this.soundEnabled = localStorage.getItem('food_wheel_sound') !== 'false';
    this.spinSpeed = 'normal'; // fast (3s), normal (5s), slow (8s)

    // 轉盤動畫狀態
    this.canvas = document.getElementById('wheelCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.currentAngle = 0; // 當前轉盤旋轉角度（弧度）
    this.isSpinning = false;
    this.lastTickedBoundary = null;

    // 音頻合成器
    this.audioCtx = null;

    // 初始化應用
    this.initElements();
    this.bindEvents();
    this.renderCategoryNav();
    this.renderCurrentList();
    this.renderWheel();
    this.updateSoundUI();
    this.updateHistoryBadge();
    this.setCloudStatus('loading', '雲端資料庫連線中…');

    // 從雲端資料庫讀取共用菜單（絕不退回 localStorage 冒充共用成功）
    this.loadFoodDataFromCloud();
  }

  setCloudStatus(state, text) {
    if (!this.cloudStatusBadge || !this.cloudStatusDot || !this.cloudStatusText) return;
    this.cloudStatusText.textContent = text;
    this.cloudStatusBadge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-medium text-[11px] border';
    this.cloudStatusDot.className = 'w-1.5 h-1.5 rounded-full';

    if (state === 'connected') {
      this.cloudStatusBadge.classList.add('bg-emerald-50', 'text-emerald-700', 'border-emerald-200');
      this.cloudStatusDot.classList.add('bg-emerald-500');
    } else if (state === 'error') {
      this.cloudStatusBadge.classList.add('bg-red-50', 'text-red-700', 'border-red-200');
      this.cloudStatusDot.classList.add('bg-red-500');
    } else {
      this.cloudStatusBadge.classList.add('bg-amber-50', 'text-amber-700', 'border-amber-200');
      this.cloudStatusDot.classList.add('bg-amber-500', 'animate-pulse');
    }
  }

  showCloudError(message) {
    this.cloudError = message;
    if (this.cloudErrorBanner && this.cloudErrorText) {
      this.cloudErrorText.textContent = message;
      this.cloudErrorBanner.classList.remove('hidden');
    }
  }

  clearCloudError() {
    this.cloudError = '';
    if (this.cloudErrorBanner) {
      this.cloudErrorBanner.classList.add('hidden');
    }
  }

  showCrudFeedback(type, message) {
    if (!this.crudFeedbackBox) return;
    this.crudFeedbackBox.textContent = message;
    this.crudFeedbackBox.className = 'rounded-xl px-3.5 py-2.5 text-xs font-medium border';
    if (type === 'success') {
      this.crudFeedbackBox.classList.add('bg-emerald-50', 'text-emerald-800', 'border-emerald-200');
    } else if (type === 'error') {
      this.crudFeedbackBox.classList.add('bg-red-50', 'text-red-800', 'border-red-200');
    } else {
      this.crudFeedbackBox.classList.add('bg-amber-50', 'text-amber-800', 'border-amber-200');
    }
  }

  hideCrudFeedback() {
    if (!this.crudFeedbackBox) return;
    this.crudFeedbackBox.classList.add('hidden');
  }

  async requestFoodsApi(url, options = {}) {
    let response;
    try {
      response = await fetch(url, {
        cache: 'no-store',
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {})
        }
      });
    } catch {
      throw new Error('網路或伺服器無法連線，請確認網路狀態後再試一次。');
    }

    let payload = {};
    try {
      payload = await response.json();
    } catch {
      // 若為本機 file:// 或非 JSON 回應
    }

    if (!response.ok) {
      const serverMsg = payload && payload.error ? payload.error : `雲端 API 回應錯誤（HTTP ${response.status}）。`;
      throw new Error(serverMsg);
    }
    return payload;
  }

  async loadFoodDataFromCloud({ silent = false } = {}) {
    this.cloudLoading = true;
    if (!silent) {
      this.setCloudStatus('loading', '雲端資料庫同步中…');
    }
    try {
      const data = await this.requestFoodsApi(FOODS_API_URL, { method: 'GET' });
      if (!data || !data.itemsByCategory || typeof data.itemsByCategory !== 'object') {
        throw new Error('雲端資料庫回傳格式不正確。');
      }
      const nextData = createEmptyFoodData();
      PRESET_CATEGORIES.forEach((cat) => {
        nextData[cat.id] = Array.isArray(data.itemsByCategory[cat.id])
          ? data.itemsByCategory[cat.id]
          : [];
      });
      this.foodData = nextData;
      this.cloudReady = true;
      this.clearCloudError();
      this.setCloudStatus('connected', '雲端資料庫已連線 (Neon)');
      if (!this.crudModal.classList.contains('pointer-events-none')) {
        this.renderCrudItems(this.crudCategoryFilter.value || this.currentCategory);
      }
    } catch (err) {
      this.cloudReady = false;
      const msg = err && err.message ? err.message : '無法讀取雲端菜單資料。';
      this.setCloudStatus('error', '雲端資料庫連線失敗');
      this.showCloudError(msg);
      if (!this.crudModal.classList.contains('pointer-events-none')) {
        this.showCrudFeedback('error', `⚠️ ${msg}`);
      }
    } finally {
      this.cloudLoading = false;
      this.renderCategoryNav();
      this.renderCurrentList();
      this.renderWheel();
      if (!this.crudModal.classList.contains('pointer-events-none')) {
        this.renderCrudItems(this.crudCategoryFilter.value || this.currentCategory);
      }
    }
  }

  loadHistory() {
    try {
      const saved = localStorage.getItem('food_wheel_history');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('載入歷史失敗', e);
    }
    return [];
  }

  saveHistory() {
    try {
      localStorage.setItem('food_wheel_history', JSON.stringify(this.history));
      this.updateHistoryBadge();
    } catch (e) {
      console.error('儲存歷史紀錄失敗', e);
    }
  }

  // ==================== 3. 音頻合成系統 (Web Audio API) ====================
  initAudio() {
    if (!this.audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.audioCtx = new AudioContext();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  playTickSound() {
    if (!this.soundEnabled || !this.audioCtx) return;
    try {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(800 + Math.random() * 200, this.audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, this.audioCtx.currentTime + 0.035);

      gain.gain.setValueAtTime(0.12, this.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.035);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start();
      osc.stop(this.audioCtx.currentTime + 0.035);
    } catch (err) {
      // 忽略音效微小例外
    }
  }

  playWinSound() {
    if (!this.soundEnabled || !this.audioCtx) return;
    try {
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime + idx * 0.1);

        gain.gain.setValueAtTime(0, this.audioCtx.currentTime + idx * 0.1);
        gain.gain.linearRampToValueAtTime(0.15, this.audioCtx.currentTime + idx * 0.1 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + idx * 0.1 + 0.4);

        osc.connect(gain);
        gain.connect(this.audioCtx.destination);

        osc.start(this.audioCtx.currentTime + idx * 0.1);
        osc.stop(this.audioCtx.currentTime + idx * 0.1 + 0.45);
      });
    } catch (err) {
      // 忽略音效例外
    }
  }

  // ==================== 4. DOM 元素與綁定 ====================
  initElements() {
    this.categoryNav = document.getElementById('categoryNav');
    this.currentCategoryTitle = document.getElementById('currentCategoryTitle');
    this.categorySubBadge = document.getElementById('categorySubBadge');
    this.activeCountSummary = document.getElementById('activeCountSummary');
    this.currentItemsList = document.getElementById('currentItemsList');
    this.spinBtn = document.getElementById('spinBtn');
    this.soundToggleBtn = document.getElementById('soundToggleBtn');
    this.soundIcon = document.getElementById('soundIcon');

    // 彈窗與抽屜元素
    this.winnerModal = document.getElementById('winnerModal');
    this.winnerModalCard = document.getElementById('winnerModalCard');
    this.crudModal = document.getElementById('crudModal');
    this.crudDrawerCard = document.getElementById('crudDrawerCard');
    this.historyModal = document.getElementById('historyModal');
    this.historyModalCard = document.getElementById('historyModalCard');

    // CRUD 相關元素
    this.manageDataBtn = document.getElementById('manageDataBtn');
    this.closeCrudModalBtn = document.getElementById('closeCrudModalBtn');
    this.doneCrudBtn = document.getElementById('doneCrudBtn');
    this.newFoodCategory = document.getElementById('newFoodCategory');
    this.crudCategoryFilter = document.getElementById('crudCategoryFilter');
    this.addFoodForm = document.getElementById('addFoodForm');
    this.crudItemsList = document.getElementById('crudItemsList');
    this.resetAllToDefaultBtn = document.getElementById('resetAllToDefaultBtn');
    this.totalItemsCountLabel = document.getElementById('totalItemsCountLabel');

    // 快捷按鈕
    this.quickAddBtn = document.getElementById('quickAddBtn');
    this.toggleAllBtn = document.getElementById('toggleAllBtn');
    this.resetCategoryBtn = document.getElementById('resetCategoryBtn');
    this.historyModalBtn = document.getElementById('historyModalBtn');
    this.closeHistoryModalBtn = document.getElementById('closeHistoryModalBtn');
    this.closeHistoryBottomBtn = document.getElementById('closeHistoryBottomBtn');
    this.clearHistoryBtn = document.getElementById('clearHistoryBtn');

    // 雲端同步與狀態提示元素
    this.cloudErrorBanner = document.getElementById('cloudErrorBanner');
    this.cloudErrorText = document.getElementById('cloudErrorText');
    this.retryCloudBtn = document.getElementById('retryCloudBtn');
    this.syncCloudBtn = document.getElementById('syncCloudBtn');
    this.cloudStatusBadge = document.getElementById('cloudStatusBadge');
    this.cloudStatusDot = document.getElementById('cloudStatusDot');
    this.cloudStatusText = document.getElementById('cloudStatusText');
    this.crudFeedbackBox = document.getElementById('crudFeedbackBox');
  }

  bindEvents() {
    // 點擊開始旋轉
    this.spinBtn.addEventListener('click', () => {
      this.initAudio();
      this.spinWheel();
    });

    // 速度選擇
    document.querySelectorAll('.speed-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.speed-btn').forEach(b => b.classList.remove('active-speed'));
        e.currentTarget.classList.add('active-speed');
        this.spinSpeed = e.currentTarget.getAttribute('data-speed');
      });
    });

    // 音效切換
    this.soundToggleBtn.addEventListener('click', () => {
      this.initAudio();
      this.soundEnabled = !this.soundEnabled;
      localStorage.setItem('food_wheel_sound', this.soundEnabled);
      this.updateSoundUI();
    });

    // 開關 CRUD 管理抽屜
    this.manageDataBtn.addEventListener('click', () => this.openCrudDrawer());
    this.quickAddBtn.addEventListener('click', () => this.openCrudDrawer());
    this.closeCrudModalBtn.addEventListener('click', () => this.closeCrudDrawer());
    this.doneCrudBtn.addEventListener('click', () => this.closeCrudDrawer());
    this.crudModal.addEventListener('click', (e) => {
      if (e.target === this.crudModal) this.closeCrudDrawer();
    });

    // CRUD 分類過濾切換
    this.crudCategoryFilter.addEventListener('change', (e) => {
      this.renderCrudItems(e.target.value);
    });

    // 表單新增食物 (Create)
    this.addFoodForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleAddFood();
    });

    // 恢復所有預設值（雲端）
    this.resetAllToDefaultBtn.addEventListener('click', () => {
      if (confirm('確定要將雲端資料庫內所有分類的食物菜單重設為原廠精選預設值嗎？所有裝置同步會被重設。')) {
        this.handleResetAll();
      }
    });

    // 當前類別全選/全取消（雲端）
    this.toggleAllBtn.addEventListener('click', () => {
      this.handleToggleAllInCategory();
    });

    // 重設當前分類預設值（雲端）
    this.resetCategoryBtn.addEventListener('click', () => {
      if (confirm(`確定要將雲端【${this.getCurrentCategoryObj().name}】重設為預設項目嗎？`)) {
        this.handleResetCategory();
      }
    });

    // 手動重新同步雲端
    this.retryCloudBtn.addEventListener('click', () => this.loadFoodDataFromCloud());
    this.syncCloudBtn.addEventListener('click', () => this.loadFoodDataFromCloud());

    // 中獎彈窗按鈕
    document.getElementById('closeWinnerModalBtn').addEventListener('click', () => this.closeWinnerModal());
    document.getElementById('spinAgainBtn').addEventListener('click', () => {
      this.closeWinnerModal();
      setTimeout(() => this.spinWheel(), 300);
    });
    document.getElementById('acceptWinnerBtn').addEventListener('click', () => {
      this.closeWinnerModal();
    });
    document.getElementById('copyShareBtn').addEventListener('click', () => {
      if (!this.currentWinner) return;
      const cat = this.getCurrentCategoryObj();
      const text = `🎡 今天吃什麼？命運轉盤幫我們決定了！\n✨ 今日首選：【${this.currentWinner.name}】${this.currentWinner.icon || '🍽️'}\n📍 時段分類：${cat.name}\n💬 12點下課別再互問了，馬上出發吃美食囉！`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          const textSpan = document.getElementById('copyShareText');
          const original = textSpan.textContent;
          textSpan.textContent = '✅ 已複製！快去貼到 LINE 群組揪團！';
          setTimeout(() => { textSpan.textContent = original; }, 2500);
        }).catch(() => {
          alert(`已選出美食：【${this.currentWinner.name}】！快揪大家去吃！`);
        });
      } else {
        alert(`已選出美食：【${this.currentWinner.name}】！快揪大家去吃！`);
      }
    });
    this.winnerModal.addEventListener('click', (e) => {
      if (e.target === this.winnerModal) this.closeWinnerModal();
    });

    // 歷史紀錄彈窗
    this.historyModalBtn.addEventListener('click', () => this.openHistoryModal());
    this.closeHistoryModalBtn.addEventListener('click', () => this.closeHistoryModal());
    this.closeHistoryBottomBtn.addEventListener('click', () => this.closeHistoryModal());
    this.clearHistoryBtn.addEventListener('click', () => {
      if (confirm('確定清空所有歷史抽籤紀錄嗎？')) {
        this.history = [];
        this.saveHistory();
        this.renderHistoryList();
      }
    });
    this.historyModal.addEventListener('click', (e) => {
      if (e.target === this.historyModal) this.closeHistoryModal();
    });

    // 視窗縮放重繪
    window.addEventListener('resize', () => this.renderWheel());
  }

  // ==================== 5. 畫面渲染邏輯 ====================
  getCurrentCategoryObj() {
    return PRESET_CATEGORIES.find(c => c.id === this.currentCategory) || PRESET_CATEGORIES[0];
  }

  getActiveItems() {
    const list = this.foodData[this.currentCategory] || [];
    return list.filter(item => item.active);
  }

  renderCategoryNav() {
    this.categoryNav.innerHTML = '';
    PRESET_CATEGORIES.forEach(cat => {
      const count = (this.foodData[cat.id] || []).filter(i => i.active).length;
      const btn = document.createElement('button');
      const isActive = cat.id === this.currentCategory;
      btn.className = `category-pill snap-start whitespace-nowrap px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 ${
        isActive ? 'active' : 'inactive'
      }`;
      btn.innerHTML = `
        <span>${escapeHtml(cat.name)}</span>
        <span class="text-[10px] px-1.5 py-0.5 rounded-full ${isActive ? 'bg-stone-800 text-stone-200' : 'bg-stone-100 text-stone-500'}">${count}</span>
      `;
      btn.addEventListener('click', () => {
        if (this.isSpinning) return;
        this.currentCategory = cat.id;
        this.renderCategoryNav();
        this.renderCurrentList();
        this.renderWheel();
      });
      this.categoryNav.appendChild(btn);
    });

    // 同步更新管理抽屜中的下拉選單（保留目前選擇的分類，避免新增／編輯後跳回）
    const prevNewCategory = this.newFoodCategory.value || this.currentCategory;
    const prevFilterCategory = this.crudCategoryFilter.value || this.currentCategory;
    this.newFoodCategory.innerHTML = '';
    this.crudCategoryFilter.innerHTML = '';
    PRESET_CATEGORIES.forEach(cat => {
      const opt1 = new Option(cat.name, cat.id, false, cat.id === prevNewCategory);
      const opt2 = new Option(`📁 ${cat.name}`, cat.id, false, cat.id === prevFilterCategory);
      this.newFoodCategory.add(opt1);
      this.crudCategoryFilter.add(opt2);
    });
  }

  renderCurrentList() {
    const cat = this.getCurrentCategoryObj();
    this.currentCategoryTitle.textContent = cat.name;
    this.categorySubBadge.textContent = cat.shortName;

    const allItems = this.foodData[this.currentCategory] || [];
    const activeItems = allItems.filter(i => i.active);
    this.activeCountSummary.textContent = `候選項目：${activeItems.length} / ${allItems.length} 項`;

    this.currentItemsList.innerHTML = '';

    if (this.cloudLoading && !this.cloudReady) {
      this.currentItemsList.innerHTML = `
        <div class="py-8 text-center text-stone-400 text-xs">
          正在從雲端資料庫讀取最新菜單…
        </div>
      `;
      return;
    }

    if (!this.cloudReady) {
      this.currentItemsList.innerHTML = `
        <div class="py-8 text-center text-red-600 text-xs leading-relaxed">
          ⚠️ 無法載入雲端菜單，請檢查上方錯誤訊息並點「重試連線」。
        </div>
      `;
      return;
    }

    if (allItems.length === 0) {
      this.currentItemsList.innerHTML = `
        <div class="py-8 text-center text-stone-400 text-xs">
          此類別尚無食物，請點擊上方「新增項目」建立美食選項！
        </div>
      `;
      return;
    }

    allItems.forEach((item) => {
      const div = document.createElement('div');
      div.className = 'food-item-row flex items-center justify-between py-2 px-2.5 rounded-xl transition cursor-pointer select-none';
      const safeName = escapeHtml(item.name);
      const safeIcon = escapeHtml(item.icon || '🍽️');
      const safeTag = item.tags && item.tags.length ? escapeHtml(item.tags[0]) : '';

      div.innerHTML = `
        <div class="flex items-center gap-2.5 min-w-0">
          <input type="checkbox" ${item.active ? 'checked' : ''} class="w-4 h-4 rounded text-brand-500 focus:ring-brand-400 border-stone-300">
          <span class="text-base">${safeIcon}</span>
          <div class="truncate">
            <span class="text-xs font-semibold ${item.active ? 'text-stone-800' : 'text-stone-400 line-through'}">${safeName}</span>
            ${safeTag ? `<span class="hidden sm:inline-block text-[10px] text-stone-400 ml-1.5 bg-stone-50 px-1.5 py-0.2 rounded border border-stone-100">${safeTag}</span>` : ''}
          </div>
        </div>
        <div class="flex items-center gap-1">
          <button data-action="edit" class="text-stone-300 hover:text-stone-700 text-xs p-1" title="修改此項目">✏️</button>
        </div>
      `;

      // 點擊勾選或列切換狀態（寫入雲端資料庫）
      const checkbox = div.querySelector('input[type="checkbox"]');
      div.addEventListener('click', (e) => {
        if (e.target.closest('button[data-action="edit"]')) return;
        e.preventDefault();
        this.handleToggleItem(item, checkbox);
      });

      // 快速編輯
      const editBtn = div.querySelector('button[data-action="edit"]');
      editBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.openCrudDrawer();
        this.crudCategoryFilter.value = this.currentCategory;
        this.renderCrudItems(this.currentCategory);
      });

      this.currentItemsList.appendChild(div);
    });
  }

  // ==================== 6. Canvas 轉盤繪製核心 ====================
  renderWheel() {
    const width = this.canvas.width;
    const height = this.canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = width / 2 - 20;

    this.ctx.clearRect(0, 0, width, height);

    const items = this.getActiveItems();
    const count = items.length;

    if (count === 0) {
      // 繪製空轉盤／載入中／錯誤提示
      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
      this.ctx.fillStyle = this.cloudReady || this.cloudLoading ? '#F5F5F4' : '#FEF2F2';
      this.ctx.fill();
      this.ctx.strokeStyle = this.cloudReady || this.cloudLoading ? '#D6D3D1' : '#FCA5A5';
      this.ctx.lineWidth = 10;
      this.ctx.stroke();

      this.ctx.fillStyle = this.cloudReady || this.cloudLoading ? '#78716C' : '#B91C1C';
      this.ctx.font = 'bold 30px "Noto Sans TC", sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      const emptyMessage = this.cloudLoading && !this.cloudReady
        ? '雲端菜單載入中…'
        : !this.cloudReady
          ? '雲端資料庫未連線 ⚠️'
          : '請至少勾選一項美食 🍽️';
      this.ctx.fillText(emptyMessage, centerX, centerY);
      this.ctx.restore();
      return;
    }

    const sliceAngle = (2 * Math.PI) / count;

    this.ctx.save();
    this.ctx.translate(centerX, centerY);
    this.ctx.rotate(this.currentAngle);

    // 繪製扇形
    for (let i = 0; i < count; i++) {
      const startAngle = i * sliceAngle;
      const endAngle = startAngle + sliceAngle;

      this.ctx.beginPath();
      this.ctx.moveTo(0, 0);
      this.ctx.arc(0, 0, radius, startAngle, endAngle);
      this.ctx.closePath();

      // 色彩填充
      this.ctx.fillStyle = WHEEL_PALETTE[i % WHEEL_PALETTE.length];
      this.ctx.fill();

      // 分隔線
      this.ctx.strokeStyle = '#FFFFFF';
      this.ctx.lineWidth = 4;
      this.ctx.stroke();

      // 繪製文字與圖示
      this.ctx.save();
      this.ctx.rotate(startAngle + sliceAngle / 2);
      this.ctx.textAlign = 'right';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillStyle = '#FFFFFF';

      const item = items[i];
      const nameCharacters = Array.from(item.name || '');
      const name = nameCharacters.length > 10
        ? `${nameCharacters.slice(0, 10).join('')}…`
        : nameCharacters.join('');
      const label = `${item.icon || '🍽️'} ${name}`;
      const textRadius = radius - 35;
      const innerTextRadius = Math.max(130, radius * 0.3);
      const maxTextWidth = textRadius - innerTextRadius;
      let fontSize = Math.max(14, 30 - Math.max(0, count - 8) * 1.25);

      this.ctx.font = `bold ${fontSize}px "Noto Sans TC", Outfit, sans-serif`;
      while (fontSize > 12 && this.ctx.measureText(label).width > maxTextWidth) {
        fontSize -= 1;
        this.ctx.font = `bold ${fontSize}px "Noto Sans TC", Outfit, sans-serif`;
      }
      this.ctx.shadowColor = 'rgba(0,0,0,0.35)';
      this.ctx.shadowBlur = 6;
      this.ctx.fillText(label, textRadius, 0);
      this.ctx.restore();
    }

    // 繪製最外層裝飾金邊環
    this.ctx.beginPath();
    this.ctx.arc(0, 0, radius, 0, 2 * Math.PI);
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    this.ctx.lineWidth = 14;
    this.ctx.stroke();

    // 繪製外圈鉚釘點綴點
    const pinCount = Math.max(count * 2, 16);
    for (let p = 0; p < pinCount; p++) {
      const pinAngle = (p * 2 * Math.PI) / pinCount;
      const px = (radius - 7) * Math.cos(pinAngle);
      const py = (radius - 7) * Math.sin(pinAngle);
      this.ctx.beginPath();
      this.ctx.arc(px, py, 4, 0, 2 * Math.PI);
      this.ctx.fillStyle = '#FFFFFF';
      this.ctx.fill();
    }

    this.ctx.restore();
  }

  // ==================== 7. 轉盤旋轉物理運算 ====================
  spinWheel() {
    if (this.isSpinning) return;

    const items = this.getActiveItems();
    if (!this.cloudReady) {
      alert('目前尚未成功連線至雲端資料庫，請先確認網路或點擊頁尾「重新同步」。');
      return;
    }
    if (items.length < 1) {
      alert('請先在清單中勾選至少 1 個想吃的候選項目喔！');
      return;
    }

    if (items.length === 1) {
      // 只有一個直接中獎
      this.onSpinComplete(items[0]);
      return;
    }

    this.isSpinning = true;
    this.spinBtn.disabled = true;
    this.spinBtn.classList.add('opacity-80', 'scale-95');

    // 速度配置 (時長與旋轉圈數)
    let duration = 5000;
    let minRotations = 7;
    if (this.spinSpeed === 'fast') {
      duration = 3200;
      minRotations = 5;
    } else if (this.spinSpeed === 'slow') {
      duration = 8000;
      minRotations = 10;
    }

    // 隨機選定中獎項目
    const count = items.length;
    const sliceAngle = (2 * Math.PI) / count;
    const winningIndex = Math.floor(Math.random() * count);
    const winningItem = items[winningIndex];

    // 指針固定在正上方 (角度為 3 * PI / 2 即 -PI / 2)
    // 轉盤停止時，中獎扇形的正中間需要對準正上方
    const sliceCenterAngle = winningIndex * sliceAngle + sliceAngle / 2;
    const targetPointerAngle = (3 * Math.PI) / 2; // 正上方
    
    // 計算目標總旋轉弧度
    const currentModulo = this.currentAngle % (2 * Math.PI);
    let deltaAngle = (targetPointerAngle - sliceCenterAngle - currentModulo) % (2 * Math.PI);
    if (deltaAngle < 0) deltaAngle += 2 * Math.PI;

    const totalRotation = this.currentAngle + minRotations * 2 * Math.PI + deltaAngle;
    const startAngle = this.currentAngle;
    const startTime = performance.now();
    const pointerAngle = (3 * Math.PI) / 2;
    this.lastTickedBoundary = Math.floor((startAngle - pointerAngle) / sliceAngle);

    // 物理緩動曲線 (Cubic Easing Out)
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3.2);

    const animate = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOutCubic(progress);

      this.currentAngle = startAngle + (totalRotation - startAngle) * easedProgress;

      // 檢查指針劃過扇形，發出喀噠 Tick 音效
      const currentBoundary = Math.floor((this.currentAngle - pointerAngle) / sliceAngle);
      while (this.lastTickedBoundary < currentBoundary) {
        this.playTickSound();
        this.lastTickedBoundary++;
      }

      this.renderWheel();

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        this.isSpinning = false;
        this.spinBtn.disabled = false;
        this.spinBtn.classList.remove('opacity-80', 'scale-95');
        this.onSpinComplete(winningItem);
      }
    };

    requestAnimationFrame(animate);
  }

  onSpinComplete(winner) {
    this.playWinSound();

    // 慶祝彩帶特效
    if (typeof confetti === 'function') {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
      setTimeout(() => {
        confetti({
          particleCount: 50,
          angle: 60,
          spread: 55,
          origin: { x: 0 }
        });
        confetti({
          particleCount: 50,
          angle: 120,
          spread: 55,
          origin: { x: 1 }
        });
      }, 200);
    }

    // 紀錄進歷史
    const historyItem = {
      id: Date.now(),
      name: winner.name,
      icon: winner.icon || '🍽️',
      category: this.getCurrentCategoryObj().name,
      time: new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }),
      date: new Date().toLocaleDateString('zh-TW', { month: 'numeric', day: 'numeric' })
    };
    this.history.unshift(historyItem);
    if (this.history.length > 50) this.history.pop();
    this.saveHistory();

    // 顯示中獎 Modal
    this.openWinnerModal(winner);
  }

  // ==================== 8. 中獎彈窗與地圖 ====================
  openWinnerModal(winner) {
    this.currentWinner = winner;
    const cat = this.getCurrentCategoryObj();
    document.getElementById('winnerIcon').textContent = winner.icon || '🎉';
    document.getElementById('winnerName').textContent = winner.name;
    document.getElementById('winnerCategoryBadge').textContent = `${cat.name} 出爐`;

    const tagsContainer = document.getElementById('winnerTags');
    tagsContainer.innerHTML = '';
    const tags = winner.tags || ['人氣首選', '絕不踩雷'];
    tags.forEach(t => {
      const span = document.createElement('span');
      span.className = 'text-[11px] bg-stone-100 text-stone-600 px-2 py-0.5 rounded-md font-medium';
      span.textContent = `✨ ${t}`;
      tagsContainer.appendChild(span);
    });

    // 產生 Google 地圖尋找附近美食連結
    const mapQuery = encodeURIComponent(`${winner.name} near me`);
    const mapUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;
    const mapBtn = document.getElementById('winnerMapBtn');
    mapBtn.href = mapUrl;

    this.winnerModal.classList.remove('opacity-0', 'pointer-events-none');
    this.winnerModalCard.classList.remove('scale-95');
    this.winnerModalCard.classList.add('scale-100');
  }

  closeWinnerModal() {
    this.winnerModalCard.classList.remove('scale-100');
    this.winnerModalCard.classList.add('scale-95');
    this.winnerModal.classList.add('opacity-0', 'pointer-events-none');
  }

  // ==================== 9. CRUD 資料管理中心（雲端共用資料庫） ====================
  openCrudDrawer() {
    this.crudModal.classList.remove('opacity-0', 'pointer-events-none');
    this.crudDrawerCard.classList.remove('translate-x-full');
    this.crudCategoryFilter.value = this.currentCategory;
    if (!this.cloudReady && this.cloudError) {
      this.showCrudFeedback('error', `⚠️ ${this.cloudError}`);
    } else {
      this.hideCrudFeedback();
    }
    this.renderCrudItems(this.currentCategory);
  }

  closeCrudDrawer() {
    this.crudDrawerCard.classList.add('translate-x-full');
    this.crudModal.classList.add('opacity-0', 'pointer-events-none');
    this.renderCategoryNav();
    this.renderCurrentList();
    this.renderWheel();
  }

  async runCloudMutation(taskFn, successMessage) {
    if (this.isMutating) return false;
    this.isMutating = true;
    this.setCloudStatus('loading', '同步寫入雲端中…');
    try {
      await taskFn();
      this.cloudReady = true;
      this.clearCloudError();
      this.setCloudStatus('connected', '雲端資料庫已連線 (Neon)');
      if (successMessage) {
        this.showCrudFeedback('success', `✅ ${successMessage}`);
      }
      this.renderCategoryNav();
      this.renderCurrentList();
      this.renderWheel();
      this.renderCrudItems(this.crudCategoryFilter.value || this.currentCategory);
      return true;
    } catch (err) {
      const msg = err && err.message ? err.message : '雲端寫入失敗，未變更任何資料。';
      this.setCloudStatus('error', '雲端寫入失敗');
      this.showCloudError(msg);
      this.showCrudFeedback('error', `⚠️ ${msg}（資料未儲存至本機，請稍後重試）`);
      this.renderCurrentList();
      this.renderWheel();
      return false;
    } finally {
      this.isMutating = false;
    }
  }

  async handleAddFood() {
    const catId = this.newFoodCategory.value;
    const nameInput = document.getElementById('newFoodName');
    const iconInput = document.getElementById('newFoodIcon');
    const tagsInput = document.getElementById('newFoodTags');
    const submitBtn = this.addFoodForm.querySelector('button[type="submit"]');

    const name = nameInput.value.trim();
    if (!name) return;

    const icon = iconInput.value.trim() || '🍽️';
    const tags = tagsInput.value.trim()
      ? tagsInput.value.split(/[,，]/).map(t => t.trim()).filter(Boolean)
      : ['自訂美食'];

    if (submitBtn) submitBtn.disabled = true;
    const ok = await this.runCloudMutation(async () => {
      const data = await this.requestFoodsApi(FOODS_API_URL, {
        method: 'POST',
        body: JSON.stringify({ categoryId: catId, name, icon, tags })
      });
      if (!data.item) throw new Error('伺服器未回傳新增的資料。');
      if (!this.foodData[catId]) this.foodData[catId] = [];
      this.foodData[catId].push(data.item);
      this.crudCategoryFilter.value = catId;
    }, `已將「${name}」儲存至雲端資料庫！`);
    if (submitBtn) submitBtn.disabled = false;

    if (ok) {
      nameInput.value = '';
      iconInput.value = '';
      tagsInput.value = '';
    }
  }

  async handleToggleItem(item, checkbox) {
    const nextActive = !item.active;
    checkbox.disabled = true;
    await this.runCloudMutation(async () => {
      const data = await this.requestFoodsApi(FOODS_API_URL, {
        method: 'PATCH',
        body: JSON.stringify({ id: item.id, active: nextActive })
      });
      if (!data.item) throw new Error('伺服器未回傳更新後的資料。');
      item.active = data.item.active;
    }, null);
    checkbox.disabled = false;
    checkbox.checked = item.active;
  }

  async handleToggleAllInCategory() {
    const items = this.foodData[this.currentCategory] || [];
    if (items.length === 0) return;
    const nextActive = !items.some(i => i.active);
    await this.runCloudMutation(async () => {
      const data = await this.requestFoodsApi(FOODS_API_URL, {
        method: 'POST',
        body: JSON.stringify({
          action: 'toggle-category',
          categoryId: this.currentCategory,
          active: nextActive
        })
      });
      if (!data.itemsByCategory) throw new Error('伺服器未回傳更新後的分類資料。');
      this.foodData = data.itemsByCategory;
    }, nextActive ? '已全選並同步至雲端。' : '已全部取消並同步至雲端。');
  }

  async handleResetCategory() {
    const catId = this.currentCategory;
    await this.runCloudMutation(async () => {
      const data = await this.requestFoodsApi(FOODS_API_URL, {
        method: 'POST',
        body: JSON.stringify({ action: 'reset-category', categoryId: catId })
      });
      if (!data.itemsByCategory) throw new Error('伺服器未回傳重設後的資料。');
      this.foodData = data.itemsByCategory;
    }, `已將【${this.getCurrentCategoryObj().name}】重設為預設值並同步雲端。`);
  }

  async handleResetAll() {
    await this.runCloudMutation(async () => {
      const data = await this.requestFoodsApi(FOODS_API_URL, {
        method: 'POST',
        body: JSON.stringify({ action: 'reset-all' })
      });
      if (!data.itemsByCategory) throw new Error('伺服器未回傳重設後的資料。');
      this.foodData = data.itemsByCategory;
    }, '已將全部雲端菜單重設為預設值。');
  }

  renderCrudItems(catId) {
    const items = this.foodData[catId] || [];
    this.crudItemsList.innerHTML = '';

    // 計算總數
    let totalCount = 0;
    Object.values(this.foodData).forEach(arr => totalCount += arr.length);
    this.totalItemsCountLabel.textContent = this.cloudReady
      ? `此分類 ${items.length} 項 (雲端共 ${totalCount} 項)`
      : this.cloudLoading ? '載入雲端資料中…' : '雲端未連線';

    if (!this.cloudReady) {
      this.crudItemsList.innerHTML = `
        <div class="p-6 text-center text-red-600 text-xs border border-dashed border-red-200 bg-red-50/50 rounded-xl leading-relaxed">
          ${this.cloudLoading ? '正在連線至雲端資料庫…' : '⚠️ 目前無法讀取雲端資料，請先確認資料庫設定或點擊頁尾「重新同步」。'}
        </div>
      `;
      return;
    }

    if (items.length === 0) {
      this.crudItemsList.innerHTML = `
        <div class="p-6 text-center text-stone-400 text-xs border border-dashed border-stone-200 rounded-xl">
          此分類目前沒有菜色項目，可使用上方表單進行新增 (Create)。
        </div>
      `;
      return;
    }

    items.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'bg-white p-3 rounded-xl border border-stone-200/80 shadow-sm flex items-center justify-between gap-3 text-xs';
      const safeName = escapeHtml(item.name);
      const safeIcon = escapeHtml(item.icon || '🍽️');
      const safeTags = escapeHtml((item.tags || []).join(' · '));

      card.innerHTML = `
        <div class="flex items-center gap-2.5 min-w-0 flex-1">
          <span class="text-lg flex-shrink-0 cursor-pointer" title="更換圖示" data-action="change-icon">${safeIcon}</span>
          <div class="min-w-0 flex-1">
            <div class="font-bold text-stone-900 truncate item-name-display">${safeName}</div>
            <div class="text-[10px] text-stone-400 truncate">${safeTags}</div>
          </div>
        </div>
        <div class="flex items-center gap-1.5 flex-shrink-0">
          <button data-action="edit" class="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 transition" title="編輯名稱與標籤">
            ✏️
          </button>
          <button data-action="delete" class="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition" title="刪除此項目">
            🗑️
          </button>
        </div>
      `;

      // 編輯功能 (Update - 寫入雲端)
      card.querySelector('button[data-action="edit"]').addEventListener('click', async () => {
        const newName = prompt('請輸入新的美食名稱：', item.name);
        if (newName === null || newName.trim() === '') return;
        const newTagsRaw = prompt('請輸入標籤（以逗號分隔）：', (item.tags || []).join(', '));
        const body = { id: item.id, name: newName.trim() };
        if (newTagsRaw !== null) {
          body.tags = newTagsRaw.split(/[,，]/).map(t => t.trim()).filter(Boolean);
        }
        await this.runCloudMutation(async () => {
          const data = await this.requestFoodsApi(FOODS_API_URL, {
            method: 'PATCH',
            body: JSON.stringify(body)
          });
          if (!data.item) throw new Error('伺服器未回傳更新後的資料。');
          Object.assign(item, data.item);
        }, `已更新「${body.name}」並同步至雲端資料庫！`);
      });

      // 刪除功能 (Delete - 從雲端刪除)
      card.querySelector('button[data-action="delete"]').addEventListener('click', async () => {
        if (!confirm(`確定要從雲端資料庫刪除「${item.name}」嗎？`)) return;
        await this.runCloudMutation(async () => {
          await this.requestFoodsApi(`${FOODS_API_URL}?id=${encodeURIComponent(item.id)}`, {
            method: 'DELETE'
          });
          const list = this.foodData[catId] || [];
          const idx = list.findIndex(x => x.id === item.id);
          if (idx !== -1) list.splice(idx, 1);
        }, `已從雲端刪除「${item.name}」。`);
      });

      // 快速換 Emoji (Update - 寫入雲端)
      card.querySelector('[data-action="change-icon"]').addEventListener('click', async () => {
        const newEmoji = prompt('請輸入代表此美食的 Emoji：', item.icon || '🍽️');
        if (newEmoji === null || newEmoji.trim() === '') return;
        await this.runCloudMutation(async () => {
          const data = await this.requestFoodsApi(FOODS_API_URL, {
            method: 'PATCH',
            body: JSON.stringify({ id: item.id, icon: newEmoji.trim() })
          });
          if (!data.item) throw new Error('伺服器未回傳更新後的資料。');
          Object.assign(item, data.item);
        }, `已更換「${item.name}」圖示並同步至雲端。`);
      });

      this.crudItemsList.appendChild(card);
    });
  }

  // ==================== 10. 抽籤歷史紀錄 ====================
  openHistoryModal() {
    this.renderHistoryList();
    this.historyModal.classList.remove('opacity-0', 'pointer-events-none');
    this.historyModalCard.classList.remove('scale-95');
    this.historyModalCard.classList.add('scale-100');
  }

  closeHistoryModal() {
    this.historyModalCard.classList.remove('scale-100');
    this.historyModalCard.classList.add('scale-95');
    this.historyModal.classList.add('opacity-0', 'pointer-events-none');
  }

  renderHistoryList() {
    const list = document.getElementById('historyListContainer');
    list.innerHTML = '';

    if (this.history.length === 0) {
      list.innerHTML = `
        <div class="py-10 text-center text-stone-400">
          尚未有任何抽籤紀錄，快去轉一次轉盤吧！
        </div>
      `;
      return;
    }

    this.history.forEach(item => {
      const row = document.createElement('div');
      row.className = 'flex items-center justify-between p-2.5 rounded-xl bg-stone-50 border border-stone-100';
      row.innerHTML = `
        <div class="flex items-center gap-2">
          <span class="text-base">${escapeHtml(item.icon)}</span>
          <div>
            <div class="font-bold text-stone-800">${escapeHtml(item.name)}</div>
            <div class="text-[10px] text-stone-400">${escapeHtml(item.category)}</div>
          </div>
        </div>
        <div class="text-[11px] text-stone-400 font-medium">${escapeHtml(item.date)} ${escapeHtml(item.time)}</div>
      `;
      list.appendChild(row);
    });
  }

  updateHistoryBadge() {
    const badge = document.getElementById('historyCountBadge');
    if (this.history.length > 0) {
      badge.textContent = this.history.length;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  updateSoundUI() {
    this.soundIcon.textContent = this.soundEnabled ? '🔊' : '🔇';
    const label = this.soundToggleBtn.querySelector('span:last-child');
    if (label) {
      label.textContent = this.soundEnabled ? '音效開啟' : '靜音中';
    }
  }
}

// 頁面載入完成後啟動應用
document.addEventListener('DOMContentLoaded', () => {
  window.foodWheel = new FoodWheelApp();
});
