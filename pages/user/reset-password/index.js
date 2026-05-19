Page({
  data: {},
  goBack() {
    wx.navigateBack()
  },
  onReset() {
    wx.removeStorageSync('privacyPassword')
    const app = getApp()
    app.globalData.isUnlocked = false
    app.globalData.needPassword = false
    wx.showToast({ title: '密码已重置', icon: 'none' })
    setTimeout(() => {
      wx.navigateBack()
    }, 1200)
  }
})