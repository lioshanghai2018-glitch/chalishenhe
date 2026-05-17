Page({
  data: {
    eventName: '', eventDate: '', eventLocation: '', type: 'xi', typeName: '囍',
    totalExpense: 0, expenseList: [], showModal: false,
    inputAmount: '', inputRemark: '', selectedCategory: 'hotel',
    accounts: [],
    showEditModal: false,
    editExpenseName: '',
    editExpenseAmount: '',
    editSelectedCategory: 'hotel',
    editIndex: -1,
    editExpIdx: -1,
    showAddModal: false,
    addSelectedCategory: 'hotel',
    addAmount: '',
    addExpenseName: '',
    showCreateModal: false,
    newAccountName: '',
    newAccountDate: '',
    newAccountAddress: '',
    newAccountRemark: '',
    currentAccountIdx: 0,
    saving: false,
    lastSaveTime: 0,
    categories: [
      { key: 'hotel', name: '酒店/场地' },
      { key: 'tobacco', name: '烟酒' },
      { key: 'planning', name: '婚庆/策划' },
      { key: 'food', name: '菜品/厨师' },
      { key: 'photo', name: '摄影/摄像' },
      { key: 'favor', name: '伴手礼' },
      { key: 'other', name: '其他' }
    ]
  },
  onLoad(options) {
    this.loadAccounts();
  },
  onShow() {
    this.loadAccounts();
  },
  loadAccounts() {
    const mockAccounts = [
      {
        _id: '1',
        name: '王芳和李明婚礼',
        date: '2026-05-20',
        totalExpense: 8500,
        totalIncome: 20000,
        profit: 11500,
        bookId: 'book1',
        expenses: [
          { name: '酒店/场地', amount: 3000 },
          { name: '烟酒', amount: 1500 },
          { name: '婚庆/策划', amount: 2000 },
          { name: '菜品/厨师', amount: 1200 },
          { name: '摄影/摄像', amount: 500 },
          { name: '伴手礼', amount: 300 }
        ]
      },
      {
        _id: '2',
        name: '张伟搬家宴',
        date: '2026-04-15',
        totalExpense: 3200,
        totalIncome: 8000,
        profit: 4800,
        bookId: 'book2',
        expenses: [
          { name: '酒店/场地', amount: 1500 },
          { name: '烟酒', amount: 800 },
          { name: '菜品/厨师', amount: 600 },
          { name: '其他', amount: 300 }
        ]
      }
    ];

    try {
      const saved = wx.getStorageSync('banquet_accounts');
      if (saved && Array.isArray(saved)) {
        const accounts = saved.map(item => ({
          ...item,
          expanded: false
        }));
        this.setData({ accounts });
        this.calcTotal();
        return;
      }
    } catch (e) {
      console.error('load accounts error', e);
    }

    const accounts = mockAccounts.map(item => ({
      ...item,
      expanded: false
    }));
    this.setData({ accounts });
    wx.setStorageSync('banquet_accounts', accounts);
    this.calcTotal();
  },
  saveAccounts() {
    try {
      wx.setStorageSync('banquet_accounts', this.data.accounts);
    } catch (e) {
      console.error('save accounts error', e);
    }
  },
  toggleCard(e) {
    const index = e.currentTarget.dataset.index;
    const key = 'accounts[' + index + '].expanded';
    this.setData({
      [key]: !this.data.accounts[index].expanded
    });
  },
  goToAddAccount() {
    wx.navigateTo({
      url: '/pages/banquet/account/create'
    });
  },
  editExpenseItem(e) {
    const index = parseInt(e.currentTarget.dataset.index);
    const expidx = parseInt(e.currentTarget.dataset.expidx);
    const name = e.currentTarget.dataset.name;
    const account = this.data.accounts[index];
    if (!account || !account.expenses || !account.expenses[expidx]) {
      console.error('expense not found', index, expidx);
      return;
    }
    const exp = account.expenses[expidx];
    const cat = this.data.categories.find(c => c.name === name);
    const catKey = cat ? cat.key : 'other';
    console.error('editExpenseItem', index, expidx, exp.amount, catKey);
    this.setData({
      showEditModal: true,
      editExpenseName: name,
      editExpenseAmount: exp.amount > 0 ? String(exp.amount) : '',
      editSelectedCategory: catKey,
      editIndex: index,
      editExpIdx: expidx
    });
  },
  selectEditCategory(e) {
    const key = e.currentTarget.dataset.key;
    const cat = this.data.categories.find(c => c.key === key);
    this.setData({
      editSelectedCategory: key,
      editExpenseName: cat ? cat.name : ''
    });
  },
  onEditNameInput(e) {
    this.setData({ editExpenseName: e.detail.value });
  },
  confirmDeleteExpense() {
    const { editIndex, editExpIdx, accounts } = this.data;
    const expName = accounts[editIndex]?.expenses[editExpIdx]?.name || '';
    wx.showModal({
      title: '确认删除',
      content: '删除「' + expName + '」这项支出？',
      confirmText: '删除',
      confirmColor: '#C0392B',
      success: (res) => {
        if (res.confirm) {
          if (editIndex < 0 || editExpIdx < 0) return;
          const acc = accounts[editIndex];
          if (acc && acc.expenses && acc.expenses[editExpIdx]) {
            acc.expenses.splice(editExpIdx, 1);
            acc.totalExpense = acc.expenses.reduce((s, e) => s + e.amount, 0);
            acc.profit = acc.totalIncome - acc.totalExpense;
            const newAccounts = [...accounts];
            newAccounts[editIndex] = acc;
            this.setData({ accounts: newAccounts, showEditModal: false });
            this.saveAccounts();
          }
        }
      }
    });
  },
  onEditAmountInput(e) {
    this.setData({ editExpenseAmount: e.detail.value });
  },
  hideEditModal() {
    this.setData({ showEditModal: false });
  },
  confirmEditExpense() {
    const { editIndex, editExpIdx, editExpenseAmount, editExpenseName, accounts } = this.data;
    const amount = parseFloat(editExpenseAmount) || 0;
    console.error('confirmEditExpense', editIndex, editExpIdx, amount);
    if (editIndex < 0 || editExpIdx < 0) {
      console.error('confirm indices invalid', editIndex, editExpIdx);
      return;
    }
    const acc = accounts[editIndex];
    if (acc && acc.expenses && acc.expenses[editExpIdx]) {
      acc.expenses[editExpIdx].amount = amount;
      if (editExpenseName) {
        acc.expenses[editExpIdx].name = editExpenseName;
      }
      acc.totalExpense = acc.expenses.reduce((s, e) => s + e.amount, 0);
      acc.profit = acc.totalIncome - acc.totalExpense;
      const newAccounts = [...accounts];
      newAccounts[editIndex] = acc;
      this.setData({ accounts: newAccounts, showEditModal: false });
      this.saveAccounts();
    }
  },
  showAddExpenseItem(e) {
    const index = e.currentTarget.dataset.index;
    this.setData({ showAddModal: true, addSelectedCategory: 'hotel', addAmount: '', currentAccountIdx: index });
  },
  hideAddModal() {
    this.setData({ showAddModal: false });
  },
  selectAddCategory(e) {
    this.setData({ addSelectedCategory: e.currentTarget.dataset.key });
  },
  onAddAmountInput(e) {
    this.setData({ addAmount: e.detail.value });
  },
  onAddExpenseNameInput(e) {
    this.setData({ addExpenseName: e.detail.value });
  },
  confirmAddExpense() {
    const { addSelectedCategory, addAmount, addExpenseName, accounts, currentAccountIdx } = this.data;
    if (!addAmount || parseFloat(addAmount) <= 0) {
      wx.showToast({ title: '请输入金额', icon: 'none' });
      return;
    }
    let expenseName;
    if (addSelectedCategory === 'other') {
      if (!addExpenseName || !addExpenseName.trim()) {
        wx.showToast({ title: '请输入支出名称', icon: 'none' });
        return;
      }
      expenseName = addExpenseName.trim();
    } else {
      const cat = this.data.categories.find(c => c.key === addSelectedCategory);
      if (!cat) return;
      expenseName = cat.name;
    }
    const newExpense = { name: expenseName, amount: parseFloat(addAmount) };
    const idx = currentAccountIdx >= 0 && currentAccountIdx < accounts.length ? currentAccountIdx : 0;
    if (accounts.length > 0) {
      accounts[idx].expenses.push(newExpense);
      accounts[idx].totalExpense = accounts[idx].expenses.reduce((s, e) => s + e.amount, 0);
      accounts[idx].profit = accounts[idx].totalIncome - accounts[idx].totalExpense;
    }
    this.setData({ accounts: [...accounts], showAddModal: false, addExpenseName: '' });
    this.saveAccounts();
  },
  showCreateAccount() {
    this.setData({ showCreateModal: true, newAccountName: '', newAccountDate: '' });
  },
  hideCreateModal() {
    this.setData({ showCreateModal: false });
  },
  onNewAccountName(e) {
    this.setData({ newAccountName: e.detail.value });
  },
  onNewAccountDate(e) {
    this.setData({ newAccountDate: e.detail.value });
  },
  onNewAccountAddress(e) {
    this.setData({ newAccountAddress: e.detail.value });
  },
  onNewAccountRemark(e) {
    this.setData({ newAccountRemark: e.detail.value });
  },
  confirmCreateAccount() {
    const now = Date.now()
    if (now - this.data.lastSaveTime < 3000) return
    if (this.data.saving) return
    this.setData({ saving: true, lastSaveTime: now })
    const { newAccountName, newAccountDate, newAccountAddress, newAccountRemark, accounts } = this.data;
    if (!newAccountName) {
      wx.showToast({ title: '请输入账本名称', icon: 'none' });
      this.setData({ saving: false });
      return;
    }
    if (!newAccountDate) {
      wx.showToast({ title: '请选择日期', icon: 'none' });
      this.setData({ saving: false });
      return;
    }
    const newAccount = {
      _id: String(Date.now()),
      name: newAccountName,
      date: newAccountDate,
      address: newAccountAddress,
      remark: newAccountRemark,
      totalExpense: 0,
      totalIncome: 0,
      profit: 0,
      bookId: '',
      expenses: [],
      expanded: false
    };
    const newAccounts = [...accounts, newAccount];
    this.setData({ accounts: newAccounts, showCreateModal: false, saving: false });
    this.saveAccounts();
    wx.showToast({ title: '创建成功', icon: 'none' });
  },
  deleteAccount(e) {
    const index = e.currentTarget.dataset.index;
    const account = this.data.accounts[index];
    wx.showModal({
      title: '确认删除',
      content: '删除「' + account.name + '」账本？删除后无法恢复',
      confirmText: '删除',
      confirmColor: '#C0392B',
      success: (res) => {
        if (res.confirm) {
          const accounts = this.data.accounts.filter((_, i) => i !== index);
          this.setData({ accounts });
          wx.setStorageSync('banquet_accounts', accounts);
        }
      }
    });
  },
  goToBookDetail(e) {
    const id = e.currentTarget.dataset.id;
    if (id) {
      wx.navigateTo({ url: '/pages/book/detail/index?id=' + id });
    }
  },
  calcTotal() {
    const total = this.data.expenseList.reduce((s, i) => s + (i.amount || 0), 0);
    this.setData({ totalExpense: total });
  },
  showAddExpense() { this.setData({ showModal: true }); },
  hideAddExpense() { this.setData({ showModal: false, inputAmount: '', selectedCategory: 'hotel' }); },
  onAmountInput(e) { this.setData({ inputAmount: e.detail.value }); },
  onRemarkInput(e) { this.setData({ inputRemark: e.detail.value }); },
  selectCategory(e) { this.setData({ selectedCategory: e.currentTarget.dataset.key }); },
  editExpense(e) {
    const item = this.data.expenseList[e.currentTarget.dataset.index];
    const cat = this.data.categories.find(c => c.name === item.category);
    this.setData({ showModal: true, selectedCategory: cat ? cat.key : 'other', inputAmount: item.amount > 0 ? String(item.amount) : '' });
  },
  confirmAdd() {
    const { inputAmount, selectedCategory, categories, expenseList } = this.data;
    if (!inputAmount || Number(inputAmount) <= 0) { wx.showToast({ title: '请输入金额', icon: 'none' }); return; }
    const cat = categories.find(c => c.key === selectedCategory);
    const idx = expenseList.findIndex(e => e.category === cat.name);
    if (idx >= 0) expenseList[idx].amount = Number(inputAmount);
    this.setData({ expenseList, showModal: false, inputAmount: '', selectedCategory: 'hotel' });
    this.calcTotal();
  }
});