Page({
  data: {
    currentYear: 2026,
    availableYears: [2024, 2025, 2026],
    totalAmount: 0,
    totalAmountDisplay: '0',
    giftCount: 0,
    banquetCount: 0,
    maxAmount: 0,
    maxAmountDisplay: '0',
    monthlyData: [],
    topRecipients: [],
    hasData: false,
    showPoster: false,
    posterImagePath: ''
  },
  onLoad() {
    this.loadYearData(this.data.currentYear);
  },
  async loadYearData(year) {
    try {
      const db = wx.cloud.database();
      const _ = db.command;
      const yearStr = String(year);
      const nextYearStr = String(year + 1);

      // 查询 records 中 direction='give' 且日期在年份范围内
      const recordRes = await db.collection('records')
        .where({
          user_id: wx.getStorageSync('openid'),
          direction: 'give',
          date: _.gte(yearStr + '-01-01').and(_.lt(nextYearStr + '-01-01'))
        })
        .get();

      const allRecords = recordRes.data;
      const giftCount = allRecords.length;

      if (giftCount === 0) {
        // 查询宴席数量（今年新建的宴席）
        const banquetRes = await db.collection('events')
          .where({
            user_id: wx.getStorageSync('openid'),
            created_at: _.gte(new Date(yearStr + '-01-01')).and(_.lt(new Date(nextYearStr + '-01-01')))
          })
          .count();

        this.setData({
          totalAmount: 0, totalAmountDisplay: '0',
          giftCount: 0, banquetCount: banquetRes.total || 0,
          maxAmount: 0, maxAmountDisplay: '0',
          monthlyData: this.initEmptyMonths(),
          topRecipients: [], hasData: false
        });
        return;
      }

      // 计算统计数据
      let totalAmount = 0, maxAmount = 0;
      let monthlyAmounts = new Array(12).fill(0);
      let recipientMap = {};

      allRecords.forEach(record => {
        const amount = record.amount || 0;
        totalAmount += amount;
        if (amount > maxAmount) maxAmount = amount;

        // 解析月份
        const dateStr = record.date || '';
        const monthMatch = dateStr.match(/-(\d{2})-/);
        const month = monthMatch ? parseInt(monthMatch[1], 10) - 1 : 0;
        if (month >= 0 && month < 12) {
          monthlyAmounts[month] += amount;
        }

        // 人情排行榜
        const key = record.name || '未知';
        if (!recipientMap[key]) {
          recipientMap[key] = { name: record.name || '未知', relation: record.relation || '', amount: 0 };
        }
        recipientMap[key].amount += amount;
      });

      // 查询宴席数量（今年新建的宴席，包括已删除的无法统计，因为删除后记录不存在）
      const banquetRes = await db.collection('events')
        .where({
          user_id: wx.getStorageSync('openid'),
          created_at: _.gte(new Date(yearStr + '-01-01')).and(_.lt(new Date(nextYearStr + '-01-01')))
        })
        .count();

      // 月度趋势图数据
      const maxMonthly = Math.max(...monthlyAmounts, 1);
      const monthlyData = monthlyAmounts.map((amount, index) => ({
        month: index + 1, amount,
        barHeight: amount > 0 ? Math.max((amount / maxMonthly) * 100, 4) : 0
      }));

      // 人情排行榜，取前5，姓名中间字符用*代替
      const topRecipients = Object.values(recipientMap)
        .sort((a, b) => b.amount - a.amount).slice(0, 5)
        .map(r => ({ ...r, name: this.maskName(r.name), amount: r.amount.toLocaleString() }));

      this.setData({
        totalAmount, totalAmountDisplay: totalAmount.toLocaleString(),
        giftCount, banquetCount: banquetRes.total || 0,
        maxAmount, maxAmountDisplay: maxAmount.toLocaleString(),
        monthlyData, topRecipients, hasData: true
      });
    } catch (err) {
      console.error('loadYearData error:', err);
      this.setData({ hasData: false });
    }
  },
  initEmptyMonths() {
    return Array.from({ length: 12 }, (_, i) => ({ month: i + 1, amount: 0, barHeight: 0 }));
  },
  maskName(name) {
    if (!name || name.length < 2) return name || '未知';
    const len = name.length;
    if (len <= 2) return name[0] + '*';
    return name.substring(0, Math.ceil(len / 2)) + '*' + name.substring(Math.ceil(len / 2));
  },
  prevYear() {
    const years = this.data.availableYears;
    const idx = years.indexOf(this.data.currentYear);
    if (idx > 0) {
      const newYear = years[idx - 1];
      this.setData({ currentYear: newYear });
      this.loadYearData(newYear);
    }
  },
  nextYear() {
    const years = this.data.availableYears;
    const idx = years.indexOf(this.data.currentYear);
    if (idx < years.length - 1) {
      const newYear = years[idx + 1];
      this.setData({ currentYear: newYear });
      this.loadYearData(newYear);
    }
  },
  onBarTap(e) {
    const month = e.currentTarget.dataset.month;
    const amount = this.data.monthlyData[month - 1].amount;
    if (amount > 0) {
      wx.showToast({ title: month + '月: ¥' + amount.toLocaleString(), icon: 'none' });
    }
  },
  generatePoster() {
    wx.showLoading({ title: '生成海报...' });
    const sysInfo = wx.getSystemInfoSync();
    const scale = sysInfo.windowWidth / 750;
    const cw = Math.round(600 * scale);
    const ch = Math.round(1068 * scale);
    const ctx = wx.createCanvasContext('posterCanvas', this);

    // background
    const grd = ctx.createLinearGradient(0, 0, 0, ch);
    grd.addColorStop(0, '#1a1a2e');
    grd.addColorStop(0.5, '#2C3E50');
    grd.addColorStop(1, '#1a1a2e');
    ctx.setFillStyle(grd);
    ctx.fillRect(0, 0, cw, ch);

    // decorative circles
    ctx.beginPath();
    ctx.arc(cw * 0.8, ch * 0.1, cw * 0.33, 0, 2 * Math.PI);
    ctx.setFillStyle('rgba(212,168,83,0.06)');
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cw * 0.17, ch * 0.75, cw * 0.27, 0, 2 * Math.PI);
    ctx.setFillStyle('rgba(212,168,83,0.04)');
    ctx.fill();

    // title: 我的2026
    ctx.setFillStyle('rgba(255,255,255,0.7)');
    ctx.setFontSize(Math.round(24 * scale));
    ctx.setTextAlign('center');
    ctx.fillText('我的' + this.data.currentYear, cw / 2, ch * 0.12);

    // title: 年度人情账单
    ctx.setFillStyle('#FFFFFF');
    ctx.setFontSize(Math.round(40 * scale));
    ctx.fillText('年度人情账单', cw / 2, ch * 0.16);

    // divider line
    ctx.setStrokeStyle('rgba(212,168,83,0.3)');
    ctx.setLineWidth(1);
    ctx.beginPath();
    ctx.moveTo(cw / 2 - 100 * scale, ch * 0.19);
    ctx.lineTo(cw / 2 + 100 * scale, ch * 0.19);
    ctx.stroke();

    // big amount
    ctx.setFillStyle('#D4A853');
    ctx.setFontSize(Math.round(80 * scale));
    ctx.fillText('¥' + this.data.totalAmountDisplay, cw / 2, ch * 0.28);

    // label
    ctx.setFillStyle('rgba(255,255,255,0.5)');
    ctx.setFontSize(Math.round(22 * scale));
    ctx.fillText('年随礼支出', cw / 2, ch * 0.32);

    // 3 stats
    const statsY = ch * 0.38;
    const statItems = [
      { value: this.data.giftCount + '次', label: '随礼' },
      { value: this.data.banquetCount + '场', label: '宴席' },
      { value: '¥' + this.data.maxAmountDisplay, label: '最高' }
    ];
    statItems.forEach((item, i) => {
      const x = cw * 0.2 + i * cw * 0.3;
      ctx.setFillStyle('#D4A853');
      ctx.setFontSize(Math.round(32 * scale));
      ctx.fillText(item.value, x, statsY);
      ctx.setFillStyle('rgba(255,255,255,0.4)');
      ctx.setFontSize(Math.round(20 * scale));
      ctx.fillText(item.label, x, statsY + 28 * scale);
    });

    // mini monthly chart
    const chartTop = ch * 0.46;
    const chartH = ch * 0.15;
    const barW = Math.round(16 * scale);
    const gap = (cw - 60 * scale) / 12;
    const maxVal = Math.max(...this.data.monthlyData.map(m => m.amount), 1);
    this.data.monthlyData.forEach((m, i) => {
      const x = 30 * scale + i * gap + gap / 2;
      const barH = m.amount > 0 ? Math.max((m.amount / maxVal) * chartH, 4 * scale) : 0;
      ctx.setFillStyle('rgba(255,255,255,0.08)');
      ctx.fillRect(x - barW / 2, chartTop, barW, chartH);
      if (barH > 0) {
        ctx.setFillStyle('#D4A853');
        ctx.fillRect(x - barW / 2, chartTop + chartH - barH, barW, barH);
      }
      ctx.setFillStyle('rgba(255,255,255,0.35)');
      ctx.setFontSize(Math.round(14 * scale));
      ctx.fillText(m.month + '', x, chartTop + chartH + 16 * scale);
    });

    // top 3 recipients
    if (this.data.topRecipients.length > 0) {
      const rankTop = ch * 0.68;
      ctx.setFillStyle('rgba(255,255,255,0.5)');
      ctx.setFontSize(Math.round(20 * scale));
      ctx.fillText('人情 TOP3', cw / 2, rankTop);

      this.data.topRecipients.slice(0, 3).forEach((r, i) => {
        const y = rankTop + (i + 1) * 36 * scale;
        ctx.setFillStyle('rgba(255,255,255,0.6)');
        ctx.setFontSize(Math.round(18 * scale));
        ctx.setTextAlign('left');
        ctx.fillText((i + 1) + '. ' + r.name, cw * 0.15, y);
        ctx.setTextAlign('right');
        ctx.setFillStyle('#D4A853');
        ctx.fillText('¥' + r.amount, cw * 0.85, y);
      });
      ctx.setTextAlign('center');
    }

    // QR placeholder
    const qrY = ch * 0.82;
    const qrSize = 80 * scale;
    ctx.setFillStyle('rgba(255,255,255,0.1)');
    ctx.fillRect(cw / 2 - qrSize / 2, qrY, qrSize, qrSize);
    ctx.setFillStyle('rgba(255,255,255,0.3)');
    ctx.setFontSize(Math.round(14 * scale));
    ctx.fillText('小程序码', cw / 2, qrY + qrSize / 2 + 6 * scale);

    // QR label
    ctx.setFillStyle('rgba(255,255,255,0.4)');
    ctx.setFontSize(Math.round(18 * scale));
    ctx.fillText('扫码记录你的人情账', cw / 2, qrY + qrSize + 28 * scale);

    // brand
    ctx.setFillStyle('rgba(255,255,255,0.25)');
    ctx.setFontSize(Math.round(16 * scale));
    ctx.fillText('查礼 · 人情往来不糊涂', cw / 2, ch - 30 * scale);

    ctx.draw(false, () => {
      setTimeout(() => {
        wx.canvasToTempFilePath({
          canvasId: 'posterCanvas',
          quality: 1,
          success: (res) => {
            wx.hideLoading();
            this.setData({ posterImagePath: res.tempFilePath, showPoster: true });
          },
          fail: (err) => {
            wx.hideLoading();
            console.error('canvasToTempFilePath fail:', err);
            wx.showToast({ title: '海报生成失败，请重试', icon: 'none' });
          }
        }, this);
      }, 800);
    });
  },
  savePoster() {
    wx.saveImageToPhotosAlbum({
      filePath: this.data.posterImagePath,
      success: () => {
        wx.showToast({ title: '已保存到相册', icon: 'success' });
        this.setData({ showPoster: false });
      },
      fail: (err) => {
        if (err.errMsg.indexOf('auth deny') !== -1) {
          wx.showModal({
            title: '提示', content: '需要授权保存图片到相册',
            confirmText: '去授权',
            success: (res) => { if (res.confirm) wx.openSetting(); }
          });
        }
      }
    });
  },
  shareToFriend() {
    wx.showToast({ title: '请点击右上角转发', icon: 'none' });
  },
  closePoster() { this.setData({ showPoster: false }); },
  onShareAppMessage() {
    return {
      title: '我' + this.data.currentYear + '年随礼花了¥' + this.data.totalAmountDisplay + '，看看你的',
      path: '/pages/index/index',
      imageUrl: this.data.posterImagePath || ''
    };
  }
});