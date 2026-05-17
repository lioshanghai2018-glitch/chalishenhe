const api = require('../../../utils/api.js')

Page({
  data: {
    imagePath: '',
    fileID: '',
    records: [],
    loading: false,
    bookList: [],
    saveTarget: 'gift',
    singleRecord: { name: '', amount: '', note: '' },
    showSingleForm: false,
    saving: false,
    lastSaveTime: 0
  },

  onLoad(options) {
    this.loadBookList()
    if (options.bookId) {
      this.setData({ saveTarget: options.bookId })
    }
  },

  takePhoto() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['camera'],
      success: res => {
        const tempPath = res.tempFiles[0].tempFilePath
        this.setData({ imagePath: tempPath })
        this.uploadAndRecognize(tempPath)
      },
      fail: err => {
        if (err.errMsg && err.errMsg.indexOf('auth deny') !== -1) {
          wx.showModal({
            title: '需要相机权限',
            content: '请在设置中开启相机权限以使用拍照功能',
            confirmText: '去设置',
            success: res => {
              if (res.confirm) wx.openSetting()
            }
          })
        }
      }
    })
  },

  chooseFromAlbum() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album'],
      success: res => {
        const tempPath = res.tempFiles[0].tempFilePath
        this.setData({ imagePath: tempPath })
        this.uploadAndRecognize(tempPath)
      }
    })
  },

  uploadAndRecognize(tempPath) {
    this.setData({ loading: true, records: [], showSingleForm: false })

    const cloudPath = 'ocr/' + Date.now() + '.jpg'
    wx.cloud.uploadFile({
      cloudPath,
      filePath: tempPath,
      success: uploadRes => {
        const fileID = uploadRes.fileID
        this.setData({ fileID })

        wx.cloud.getTempFileURL({ fileList: [fileID] }).then(urlRes => {
          if (!urlRes.fileList || !urlRes.fileList[0].tempFileURL) {
            this.setData({ loading: false })
            wx.showToast({ title: '获取图片链接失败', icon: 'none' })
            return
          }
          const downloadUrl = urlRes.fileList[0].tempFileURL
          console.log('downloadUrl:', downloadUrl)

          wx.cloud.callFunction({
            name: 'recognizeGift',
            data: { imageUrl: downloadUrl },
            timeout: 60000
          }).then(res => {
            this.setData({ loading: false })
            console.log('recognizeGift result:', JSON.stringify(res))

            if (res.result && res.result.code === 0) {
              let data = res.result.data

              if (typeof data === 'string') {
                try { data = JSON.parse(data) } catch (e) { console.error('parse data failed', e) }
              }

              let result = data && data.gift_records ? data.gift_records : []
              if (typeof result === 'string') {
                try { result = JSON.parse(result) } catch (e) { console.error('parse result failed', e) }
              }

              if (!Array.isArray(result) || result.length === 0) {
                wx.showToast({ title: '未识别到记录', icon: 'none' })
                return
              }

              if (result.length > 1) {
                console.log('多条记录:', JSON.stringify(result))
                const records = result.map(r => ({
                  name: r.name || '',
                  amount: String(r.amount || ''),
                  date: r.date || '',
                  note: r.note || ''
                }))
                this.setData({ records })
                wx.showToast({ title: '识别成功，共' + records.length + '条', icon: 'success' })
              } else {
                const first = result[0]
                this.setData({
                  showSingleForm: true,
                  records: [],
                  singleRecord: {
                    name: first.name || '',
                    amount: String(first.amount || ''),
                    note: first.note || ''
                  }
                })
                wx.showToast({ title: '识别成功，已填充第一条', icon: 'success' })
                console.log('其余记录:', JSON.stringify(result.slice(1)))
              }
            } else {
              wx.showToast({ title: '识别失败，请重试', icon: 'none' })
            }
          }).catch(err => {
            console.error('recognizeGift error:', err)
            this.setData({ loading: false })
            wx.showToast({ title: '识别失败，请重试', icon: 'none' })
          })
        }).catch(() => {
          this.setData({ loading: false })
          wx.showToast({ title: '获取图片链接失败', icon: 'none' })
        })
      },
      fail: () => {
        this.setData({ loading: false })
        wx.showToast({ title: '上传失败', icon: 'none' })
      }
    })
  },

  loadBookList() {
    api.getBookList().then(res => {
      const books = (res.data || []).filter(b => b.type !== '随礼')
      this.setData({ bookList: books })
    }).catch(() => {})
  },

  onTargetChange(e) {
    const value = e.currentTarget.dataset.value
    this.setData({ saveTarget: value })
  },

  selectBook(e) {
    const id = e.currentTarget.dataset.id
    this.setData({ saveTarget: id })
  },

  onRecordInput(e) {
    const index = e.currentTarget.dataset.index
    const field = e.currentTarget.dataset.field
    const value = e.detail.value
    const records = [...this.data.records]
    records[index] = { ...records[index], [field]: value }
    this.setData({ records })
  },

  onSingleNameInput(e) {
    this.setData({ 'singleRecord.name': e.detail.value })
  },

  onSingleAmountInput(e) {
    this.setData({ 'singleRecord.amount': e.detail.value })
  },

  onSingleNoteInput(e) {
    this.setData({ 'singleRecord.note': e.detail.value })
  },

  saveSingleRecord() {
    const now = Date.now()
    if (now - this.data.lastSaveTime < 3000) return
    if (this.data.saving) return
    this.setData({ saving: true, lastSaveTime: now })
    const { name, amount } = this.data.singleRecord
    if (!name || !amount) {
      wx.showToast({ title: '姓名和金额必填', icon: 'none' })
      this.setData({ saving: false })
      return
    }

    api.addRecord({
      name,
      amount: parseInt(amount) || 0,
      direction: this.data.saveTarget === 'gift' ? 'give' : 'receive',
      date: new Date().toISOString().slice(0, 10),
      book_id: this.data.saveTarget === 'gift' ? '' : this.data.saveTarget,
      note: this.data.singleRecord.note || '',
      source: 'photo',
      image_fileID: this.data.fileID || ''
    }).then(() => {
      wx.showToast({ title: '保存成功', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 1500)
    }).catch(err => {
      console.error('save error', err)
      wx.showToast({ title: '保存失败', icon: 'none' })
      this.setData({ saving: false })
    })
  },

  saveRecords() {
    const now = Date.now()
    if (now - this.data.lastSaveTime < 3000) return
    if (this.data.saving) return
    this.setData({ saving: true, lastSaveTime: now })
    const records = this.data.records
    const saveTarget = this.data.saveTarget

    for (let r of records) {
      if (!r.name || !r.amount) {
        wx.showToast({ title: '姓名和金额必填', icon: 'none' })
        this.setData({ saving: false })
        return
      }
    }

    const tasks = records.map(r => {
      return api.addRecord({
        name: r.name,
        amount: parseInt(r.amount) || 0,
        direction: saveTarget === 'gift' ? 'give' : 'receive',
        date: r.date || new Date().toISOString().slice(0, 10),
        book_id: saveTarget === 'gift' ? '' : saveTarget,
        note: r.note || '',
        source: 'photo',
        image_fileID: this.data.fileID || ''
      })
    })

    Promise.all(tasks).then(() => {
      wx.showToast({ title: '保存成功', icon: 'success' })
      this.setData({ saving: false })
      setTimeout(() => wx.navigateBack(), 1500)
    }).catch(err => {
      console.error('save error', err)
      wx.showToast({ title: '保存失败', icon: 'none' })
      this.setData({ saving: false })
    })
  },

  retakePhoto() {
    this.setData({ imagePath: '', fileID: '', records: [], loading: false, singleRecord: { name: '', amount: '', note: '' }, showSingleForm: false })
  },

  navigateBack() { wx.navigateBack(); }
})