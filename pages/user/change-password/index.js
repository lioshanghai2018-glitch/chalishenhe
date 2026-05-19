Page({
  data: {
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
    showError: false,
    showMismatchError: false
  },
  goBack() {
    wx.navigateBack()
  },
  onCurrentPasswordInput(e) {
    this.setData({ currentPassword: e.detail.value, showError: false })
  },
  onNewPasswordInput(e) {
    this.setData({ newPassword: e.detail.value, showMismatchError: false })
  },
  onConfirmNewPasswordInput(e) {
    this.setData({ confirmNewPassword: e.detail.value, showMismatchError: false })
  },
  onConfirm() {
    const { currentPassword, newPassword, confirmNewPassword } = this.data
    const savedPassword = wx.getStorageSync('privacyPassword')
    if (currentPassword !== savedPassword) {
      this.setData({ showError: true })
      return
    }
    if (!newPassword || newPassword.length !== 6) {
      wx.showToast({ title: '请输入6位新密码', icon: 'none' })
      return
    }
    if (newPassword !== confirmNewPassword) {
      this.setData({ showMismatchError: true })
      return
    }
    wx.setStorageSync('privacyPassword', newPassword)
    wx.showToast({ title: '密码已修改', icon: 'none' })
    setTimeout(() => {
      wx.navigateBack()
    }, 1200)
  }
})