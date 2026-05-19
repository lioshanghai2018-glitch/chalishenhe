Page({
  data: {
    privacyEnabled: false,
    hasPassword: false,
    showSetPasswordModal: false,
    showChangePasswordModal: false,
    setPassword: '',
    setConfirmPassword: '',
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: ''
  },
  onLoad() {
    const privacyEnabled = wx.getStorageSync('privacyEnabled') || false;
    const hasPassword = !!wx.getStorageSync('privacyPassword');
    this.setData({ privacyEnabled, hasPassword });
  },
  goBack() {
    wx.navigateBack();
  },
  onTogglePrivacy(e) {
    const enabled = e.detail.value;
    if (enabled) {
      if (!this.data.hasPassword) {
        // 弹出设置密码弹窗
        this.setData({ showSetPasswordModal: true, privacyEnabled: true });
      }
    } else {
      if (this.data.hasPassword) {
        wx.showModal({
          title: '关闭隐私锁',
          content: '关闭后需输入当前密码确认',
          confirmColor: '#C0392B',
          success: (res) => {
            if (res.confirm) {
              wx.removeStorageSync('privacyEnabled');
              wx.removeStorageSync('privacyPassword');
              this.setData({ privacyEnabled: false, hasPassword: false });
              const app = getApp();
              app.globalData.needPassword = false;
              app.globalData.isUnlocked = false;
              wx.showToast({ title: '隐私锁已关闭', icon: 'none' });
            } else {
              this.setData({ privacyEnabled: true });
            }
          }
        });
        return;
      }
    }
    this.setData({ privacyEnabled: enabled });
    wx.setStorageSync('privacyEnabled', enabled);
    const app = getApp();
    app.globalData.needPassword = enabled;
  },
  closeSetPasswordModal() {
    this.setData({ showSetPasswordModal: false, setPassword: '', setConfirmPassword: '', privacyEnabled: false });
  },
  onSetPasswordInput(e) {
    this.setData({ setPassword: e.detail.value });
  },
  onSetConfirmPasswordInput(e) {
    this.setData({ setConfirmPassword: e.detail.value });
  },
  onConfirmSetPassword() {
    const { setPassword, setConfirmPassword } = this.data;
    if (!setPassword || setPassword.length !== 6) {
      wx.showToast({ title: '请输入6位密码', icon: 'none' });
      return;
    }
    if (setPassword !== setConfirmPassword) {
      wx.showToast({ title: '两次密码不一致', icon: 'none' });
      return;
    }
    wx.setStorageSync('privacyPassword', setPassword);
    wx.setStorageSync('privacyEnabled', true);
    this.setData({ hasPassword: true, showSetPasswordModal: false, setPassword: '', setConfirmPassword: '' });
    wx.showToast({ title: '密码已保存', icon: 'none' });
  },
  onShowChangePassword() {
    this.setData({ showChangePasswordModal: true, currentPassword: '', newPassword: '', confirmNewPassword: '' });
  },
  closeChangePasswordModal() {
    this.setData({ showChangePasswordModal: false });
  },
  onCurrentPasswordInput(e) {
    this.setData({ currentPassword: e.detail.value });
  },
  onNewPasswordInput(e) {
    this.setData({ newPassword: e.detail.value });
  },
  onConfirmNewPasswordInput(e) {
    this.setData({ confirmNewPassword: e.detail.value });
  },
  onConfirmChangePassword() {
    const { currentPassword, newPassword, confirmNewPassword } = this.data;
    const savedPassword = wx.getStorageSync('privacyPassword');
    if (currentPassword !== savedPassword) {
      wx.showToast({ title: '当前密码错误', icon: 'none' });
      return;
    }
    if (!newPassword || newPassword.length !== 6) {
      wx.showToast({ title: '新密码需6位', icon: 'none' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      wx.showToast({ title: '两次密码不一致', icon: 'none' });
      return;
    }
    wx.setStorageSync('privacyPassword', newPassword);
    this.setData({ showChangePasswordModal: false });
    wx.showToast({ title: '密码已修改', icon: 'none' });
  },
  onResetPassword() {
    wx.showModal({
      title: '密码重置',
      content: '将通过微信人脸识别验证后重置密码',
      confirmText: '确认',
      success: (res) => {
        if (res.confirm) {
          wx.checkIsSupportSoterAuthentication({
            success: (res) => {
              if (res.supportMode && res.supportMode.includes('faccial')) {
                wx.startSoterAuthentication({
                  requestAuthModes: ['faccial'],
                  challenge: 'reset_password',
                  authContent: '验证身份后重置密码',
                  success: () => {
                    wx.removeStorageSync('privacyPassword');
                    wx.removeStorageSync('privacyEnabled');
                    this.setData({ privacyEnabled: false, hasPassword: false });
                    const app = getApp();
                    app.globalData.needPassword = false;
                    app.globalData.isUnlocked = false;
                    wx.showToast({ title: '密码已重置', icon: 'none' });
                  },
                  fail: () => {
                    wx.showToast({ title: '验证失败', icon: 'none' });
                  }
                });
              } else {
                wx.showToast({ title: '当前设备不支持人脸识别', icon: 'none' });
              }
            },
            fail: () => {
              wx.showToast({ title: '设备不支持', icon: 'none' });
            }
          });
        }
      }
    });
  },
  onClosePrivacy() {
    wx.showModal({
      title: '确认关闭',
      content: '确定要关闭隐私锁吗？',
      confirmColor: '#C0392B',
      success: (res) => {
        if (res.confirm) {
          wx.removeStorageSync('privacyEnabled');
          wx.removeStorageSync('privacyPassword');
          this.setData({ privacyEnabled: false, hasPassword: false });
          wx.showToast({ title: '隐私锁已关闭', icon: 'none' });
        }
      }
    });
  }
});