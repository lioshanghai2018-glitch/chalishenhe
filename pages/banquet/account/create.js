Page({
  data: {
    name: '',
    date: '',
    expenses: [
      { key: 'hotel', name: '酒店/场地', amount: 0 },
      { key: 'tobacco', name: '烟酒', amount: 0 },
      { key: 'planning', name: '婚庆/策划', amount: 0 },
      { key: 'food', name: '菜品/厨师', amount: 0 },
      { key: 'photo', name: '摄影/摄像', amount: 0 },
      { key: 'favor', name: '伴手礼', amount: 0 },
      { key: 'other', name: '其他', amount: 0 }
    ],
    saving: false,
    lastSaveTime: 0
  },
  onNameInput(e) {
    this.setData({ name: e.detail.value });
  },
  onDateInput(e) {
    this.setData({ date: e.detail.value });
  },
  onExpenseInput(e) {
    const index = e.currentTarget.dataset.index;
    const amount = Number(e.detail.value) || 0;
    const expenses = this.data.expenses;
    expenses[index].amount = amount;
    this.setData({ expenses });
  },
  saveAccount() {
    const now = Date.now()
    if (now - this.data.lastSaveTime < 3000) return
    if (this.data.saving) return
    this.setData({ saving: true, lastSaveTime: now })
    const { name, date, expenses } = this.data;
    if (!name) {
      wx.showToast({ title: '请输入账本名称', icon: 'none' });
      this.setData({ saving: false });
      return;
    }
    if (!date) {
      wx.showToast({ title: '请选择日期', icon: 'none' });
      this.setData({ saving: false });
      return;
    }
    // calculate total
    const totalExpense = expenses.reduce((s, e) => s + e.amount, 0);
    const newAccount = {
      _id: String(Date.now()),
      name,
      date,
      totalExpense,
      totalIncome: 0,
      profit: -totalExpense,
      bookId: '',
      expenses: expenses.filter(e => e.amount > 0)
    };
    // go back with new account data
    const pages = getCurrentPages();
    const prevPage = pages[pages.length - 2];
    if (prevPage && prevPage.data.accounts) {
      const accounts = prevPage.data.accounts;
      accounts.push({ ...newAccount, expanded: false });
      prevPage.setData({ accounts });
    }
    wx.showToast({ title: '创建成功', icon: 'none' });
    this.setData({ saving: false });
    wx.navigateBack();
  }
});