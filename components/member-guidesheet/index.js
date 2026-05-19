Component({
  properties: {
    visible: {
      type: Boolean,
      value: false
    },
    type: {
      type: String,
      value: 'MEMBER_ONLY'
    },
    customTitle: {
      type: String,
      value: ''
    },
    customDesc: {
      type: String,
      value: ''
    }
  },

  data: {
    title: '',
    description: '',
    cancelText: '以后再说',
    confirmText: '开通会员'
  },

  observers: {
    'visible, type, customTitle, customDesc': function() {
      this.updateContent()
    }
  },

  attached() {
    this.updateContent()
  },

  methods: {
    updateContent() {
      const { type, customTitle, customDesc } = this.data

      if (customTitle) {
        this.setData({
          title: customTitle,
          description: customDesc
        })
        return
      }

      const configs = {
        QUOTA_EXCEEDED: {
          title: '额度已用完',
          description: '开通会员解锁无限额度'
        },
        MEMBER_ONLY: {
          title: '开通会员即可使用',
          description: '开通会员，随时修改和删除记录'
        },
        BOOK_QUOTA: {
          title: '簿册数已满',
          description: '免费版仅支持1簿，开通会员解锁无限簿册'
        },
        RECORD_QUOTA: {
          title: '记录已满',
          description: '该簿已满50条，开通会员解锁无限记录'
        },
        PHOTO_QUOTA: {
          title: '本月免费次数已用',
          description: '开通会员解锁无限拍照识别'
        },
        RESTORE: {
          title: '开通会员可恢复',
          description: '开通会员可恢复30天内误删记录'
        }
      }

      const config = configs[type] || configs['MEMBER_ONLY']
      this.setData({
        title: config.title,
        description: config.description
      })
    },

    onClose() {
      this.triggerEvent('close')
    },

    onConfirm() {
      this.triggerEvent('confirm')
      wx.navigateTo({ url: '/pages/user/membership/index' })
    },

    noop() {}
  }
})