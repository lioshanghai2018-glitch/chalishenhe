Component({
  data: {
    selected: 0,
    showActionSheet: false
  },
  methods: {
    switchTab(e) {
      const { index, url } = e.currentTarget.dataset;
      console.log('switchTab called:', index, url);
      this.setData({ selected: Number(index) });
      wx.switchTab({ url }).catch(err => {
        console.error('switchTab failed:', err);
      });
    },
    onCenterTap() {
      const pages = getCurrentPages();
      const currentPage = pages[pages.length - 1];
      if (currentPage && typeof currentPage.toggleActionSheet === 'function') {
        currentPage.toggleActionSheet();
      } else {
        wx.showToast({ title: '请到首页使用', icon: 'none' });
      }
    }
  }
});
