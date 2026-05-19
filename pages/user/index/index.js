const api = require('../../../utils/api.js');

Page({
  data: {
    nickName: '',
    avatarText: '查',
    avatarUrl: '',
    giftCount: 0,
    receiveTotal: 0,
    giveTotal: 0,
    privacyEnabled: false,
    showSetPasswordModal: false,
    showChangePasswordModal: false,
    setPasswordStep: 1,
    newPassword: '',
    confirmPassword: '',
    showSetPasswordError: false,
    setPasswordError: '',
    showQrModal: false,
    showCooperateModal: false,
    showActionSheet: false
  },
  onLoad() {
    this.getUserProfile();
    const app = getApp();
    if (app.globalData.needPassword) {
      this.setData({ showPasswordModal: true });
      app.globalData.needPassword = false;
    }
  },
  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 });
    }
    this.checkPrivacyLock();
    this.loadStats();
  },
  checkPrivacyLock() {
    const savedPassword = wx.getStorageSync('privacyPassword');
    this.setData({ privacyEnabled: !!savedPassword });
  },
  getUserProfile() {
    try {
      const userInfo = wx.getStorageSync('userInfo');
      if (userInfo && userInfo.nickName) {
        this.setData({
          nickName: userInfo.nickName,
          avatarUrl: userInfo.avatarUrl || '',
          avatarText: userInfo.nickName.slice(0, 1)
        });
      } else {
        this.setData({
          nickName: '',
          avatarText: '查'
        });
      }
    } catch (e) {
      this.setData({ nickName: '', avatarText: '查' });
    }
  },
  showProfileActionSheet() {
    wx.showActionSheet({
      itemList: ['设置头像', '设置昵称'],
      success: (res) => {
        if (res.tapIndex === 0) {
          this.chooseAvatar();
        } else if (res.tapIndex === 1) {
          this.editNickname();
        }
      }
    });
  },
  chooseAvatar() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const avatarPath = res.tempFilePaths[0];
        this.uploadAvatar(avatarPath);
      }
    });
  },
  uploadAvatar(filePath) {
    wx.showLoading({ title: '上传中...' });
    const fileName = 'avatars/' + Date.now() + '.jpg';
    wx.cloud.uploadFile({
      cloudPath: fileName,
      filePath: filePath,
      success: (res) => {
        const fileID = res.fileID;
        console.log('头像上传成功:', fileID);
        const userInfo = wx.getStorageSync('userInfo') || {};
        userInfo.avatarUrl = fileID;
        wx.setStorageSync('userInfo', userInfo);
        this.setData({ avatarUrl: fileID });
        wx.hideLoading();
        this.updateUserInfo({ avatarUrl: fileID });
      },
      fail: (err) => {
        console.error('头像上传失败:', err);
        wx.hideLoading();
        wx.showToast({ title: '上传失败', icon: 'none' });
      }
    });
  },
  editNickname() {
    wx.showModal({
      title: '设置昵称',
      editable: true,
      placeholderText: '请输入昵称',
      success: (res) => {
        if (res.confirm && res.content) {
          const nickName = res.content.trim();
          if (nickName) {
            const userInfo = wx.getStorageSync('userInfo') || {};
            userInfo.nickName = nickName;
            wx.setStorageSync('userInfo', userInfo);
            this.setData({
              nickName: nickName,
              avatarText: nickName.slice(0, 1)
            });
            this.updateUserInfo({ nickName: nickName });
          }
        }
      }
    });
  },
  updateUserInfo(data) {
    const openid = wx.getStorageSync('openid');
    if (!openid) return;
    wx.cloud.callFunction({
      name: 'updateUserInfo',
      data: data
    }).then(res => {
      console.log('更新用户信息成功:', res);
    }).catch(err => {
      console.error('更新用户信息失败:', err);
    });
  },
  toggleActionSheet() {
    this.setData({ showActionSheet: !this.data.showActionSheet });
  },
  noop() {},
  goPhotoRecord() {
    this.setData({ showActionSheet: false });
    wx.navigateTo({ url: '/pages/index/photo-record/index' });
  },
  goInviteCreate() {
    this.setData({ showActionSheet: false });
    wx.navigateTo({ url: '/pages/index/invite-create/index' });
  },
  goNewBook() {
    this.setData({ showActionSheet: false });
    wx.navigateTo({ url: '/pages/book/create/index' });
  },
  showQrModal() {
    this.setData({ showQrModal: true });
  },
  hideQrModal() {
    this.setData({ showQrModal: false });
  },
  showCooperateModal() {
    this.setData({ showCooperateModal: true });
  },
  hideCooperateModal() {
    this.setData({ showCooperateModal: false });
  },
  goPrivacy() {
    console.log('goPrivacy clicked, privacyEnabled:', this.data.privacyEnabled);
    wx.navigateTo({ url: '/pages/user/lock/index' });
  },
  goHelp() {
    wx.showToast({ title: '功能开发中', icon: 'none' });
  },
  goAbout() {
    wx.showToast({ title: '功能开发中', icon: 'none' });
  },
  goChangePassword() {
    wx.navigateTo({ url: '/pages/user/change-password/index' });
  },
  goResetPassword() {
    wx.navigateTo({ url: '/pages/user/reset-password/index' });
  },
  onPrivacySwitch(e) {
    const enabled = e.detail.value;
    if (enabled) {
      // 开启隐私锁，弹出设置密码
      this.setData({ showSetPasswordModal: true, setPasswordStep: 1, newPassword: '', confirmPassword: '', showSetPasswordError: false });
    } else {
      // 关闭隐私锁，验证密码后关闭
      wx.showModal({
        title: '关闭隐私锁',
        content: '请输入当前密码确认',
        editable: true,
        placeholderText: '请输入密码',
        success: (res) => {
          if (res.confirm && res.content) {
            const savedPassword = wx.getStorageSync('privacyPassword');
            if (res.content === savedPassword) {
              wx.removeStorageSync('privacyPassword');
              wx.removeStorageSync('privacyEnabled');
              this.setData({ privacyEnabled: false });
              wx.showToast({ title: '已关闭', icon: 'none' });
            } else {
              this.setData({ privacyEnabled: true });
              wx.showToast({ title: '密码错误', icon: 'none' });
            }
          } else {
            this.setData({ privacyEnabled: true });
          }
        }
      });
    }
  },
  onSetPasswordInput(e) {
    const step = this.data.setPasswordStep;
    if (step === 1) {
      this.setData({ newPassword: e.detail.value });
    } else {
      this.setData({ confirmPassword: e.detail.value });
    }
  },
  onSetPasswordNext() {
    const { newPassword, confirmPassword, setPasswordStep } = this.data;
    if (setPasswordStep === 1) {
      if (newPassword.length === 6) {
        this.setData({ setPasswordStep: 2, showSetPasswordError: false });
      } else {
        this.setData({ showSetPasswordError: true, setPasswordError: '请输入6位密码' });
      }
    } else {
      if (confirmPassword === newPassword) {
        wx.setStorageSync('privacyPassword', newPassword);
        wx.setStorageSync('privacyEnabled', true);
        this.setData({ privacyEnabled: true, showSetPasswordModal: false, setPasswordStep: 1, newPassword: '', confirmPassword: '' });
        wx.showToast({ title: '密码设置成功', icon: 'none' });
      } else {
        this.setData({ showSetPasswordError: true, setPasswordError: '两次密码不一致' });
      }
    }
  },
  onSetPasswordBack() {
    if (this.data.setPasswordStep === 2) {
      this.setData({ setPasswordStep: 1, showSetPasswordError: false, confirmPassword: '' });
    } else {
      this.setData({ showSetPasswordModal: false, setPasswordStep: 1, newPassword: '', confirmPassword: '', showSetPasswordError: false });
    }
  },
  loadStats() {
    wx.cloud.callFunction({
      name: 'getStats',
      data: {}
    }).then(res => {
      if (res.result.code === 0) {
        this.setData({
          giftCount: res.result.data.giftCount || 0,
          receiveTotal: res.result.data.receiveTotal || 0,
          giveTotal: res.result.data.giveTotal || 0
        });
      }
    }).catch(err => {
      console.error('获取统计数据失败:', err);
    });
  },
  catchTap() {},
  goGiftRecords() {
    wx.navigateTo({ url: '/pages/book/overview/index' });
  },
  goReceiveTotal() {
    wx.navigateTo({ url: '/pages/book/total/index' });
  },
  goGiveRecords() {
    wx.navigateTo({ url: '/pages/book/overview/index' });
  },
  copyWechat() {
    wx.setClipboardData({
      data: 'daodaoyu13',
      success: () => {
        wx.showToast({ title: '已复制', icon: 'none' });
        this.hideCooperateModal();
      }
    });
  }
});