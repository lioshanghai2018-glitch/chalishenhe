Page({
  data: {
    isLoading: false,
    showSuccessModal: false,
    errorMsg: '',
    showPasswordModal: false,
    password: '',
    showPasswordError: false,
    showPrivacyModal: false
  },

  onLoad(options) {
    if (options.invite_code) {
      wx.setStorageSync('pendingInviteCode', options.invite_code);
    }
    // 密码检查移到登录成功之后
  },

  handleLogin() {
    if (this.data.isLoading) return;

    this.setData({ isLoading: true, errorMsg: '' });

    const app = getApp();
    app.getLogin().then(openid => {
      console.log('云函数登录成功', openid);
      const needPassword = wx.getStorageSync('privacyEnabled') && wx.getStorageSync('privacyPassword');
      if (needPassword) {
        this.setData({ isLoading: false, showPasswordModal: true });
      } else {
        this.goToHome();
      }
    }).catch(err => {
      console.error('登录失败', err);
      this.setData({ isLoading: false, errorMsg: '登录失败，请重试' });
    });
  },

  goToHome() {
    const pendingInviteCode = wx.getStorageSync('pendingInviteCode');
    if (pendingInviteCode) {
      wx.removeStorageSync('pendingInviteCode');
      wx.navigateTo({
        url: '/pages/welcome/redeem/index?code=' + pendingInviteCode
      });
    } else {
      wx.reLaunch({ url: '/pages/index/index/index' });
    }
  },

  handleRedeem() {
    this.setData({ showPrivacyModal: true });
  },
  closePrivacyModal() {
    this.setData({ showPrivacyModal: false });
  },
  noop() {},

  closeModal() {
    this.setData({ showSuccessModal: false });
  },

  goHome() {
    this.setData({ showSuccessModal: false });
    wx.switchTab({ url: '/pages/index/index/index' });
  },

  // 密码输入
  onKeyTap(e) {
    const key = e.currentTarget.dataset.key;
    if (this.data.password.length < 6) {
      const newPassword = this.data.password + key;
      this.setData({ password: newPassword, showPasswordError: false });
      if (newPassword.length === 6) {
        this.checkPassword(newPassword);
      }
    }
  },

  onKeyDelete() {
    if (this.data.password.length > 0) {
      const newPassword = this.data.password.slice(0, -1);
      this.setData({ password: newPassword, showPasswordError: false });
    }
  },

  checkPassword(password) {
    const savedPassword = wx.getStorageSync('privacyPassword');
    if (password === savedPassword) {
      const app = getApp();
      app.globalData.isUnlocked = true;
      this.setData({ password: '', showPasswordModal: false });
      this.goToHome();
    } else {
      this.setData({ showPasswordError: true, password: '' });
    }
  }
});