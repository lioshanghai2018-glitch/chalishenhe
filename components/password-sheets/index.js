Component({
  properties: {
    visible: {
      type: Boolean,
      value: false
    }
  },
  data: {
    password: '',
    confirmPassword: '',
    showError: false
  },
  methods: {
    onMaskTap() {
      this.onCancel()
    },
    onPasswordInput(e) {
      this.setData({ password: e.detail.value, showError: false })
    },
    onConfirmPasswordInput(e) {
      this.setData({ confirmPassword: e.detail.value, showError: false })
    },
    onConfirm() {
      const { password, confirmPassword } = this.data
      if (!password || password.length !== 6) {
        wx.showToast({ title: '请输入6位密码', icon: 'none' })
        return
      }
      if (password !== confirmPassword) {
        this.setData({ showError: true })
        return
      }
      this.triggerEvent('confirm', { password })
      this.resetData()
    },
    onCancel() {
      this.triggerEvent('cancel')
      this.resetData()
    },
    resetData() {
      this.setData({ password: '', confirmPassword: '', showError: false })
    },
    noop() {}
  }
})