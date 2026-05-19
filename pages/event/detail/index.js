const api = require('../../../utils/api.js')

Page({
  data: {
    event: {},
    eventId: '',
    records: [],
    receivedTotal: 0,
    givenTotal: 0,
    balance: 0,
    balanceAbs: '0',
    showEditModal: false,
    editForm: {
      name: '',
      hostName: '',
      date: '',
      time: '',
      location: ''
    }
  },

  onLoad(options) {
    const eventId = options.id || ''
    let personName = options.name || ''
    if (personName) personName = decodeURIComponent(personName)
    this.setData({ eventId })
    if (eventId) {
      this.loadEventAndRecords(eventId, personName)
    } else if (personName) {
      this.loadRecordsByName(personName)
    }
  },

  loadEventAndRecords(eventId, personName) {
    console.error('[event-detail] loadEventAndRecords id:', eventId, 'name:', personName)
    api.getEvent(eventId).then(res => {
      console.error('[event-detail] getEvent res:', JSON.stringify(res))
      if (res.code === 0 && res.data) {
        const e = res.data
        const d = new Date(e.event_date)
        this.setData({
          event: {
            ...e,
            dateDisplay: d.getFullYear() + '年' + (d.getMonth()+1) + '月' + d.getDate() + '日 ' + (e.event_time || '')
          }
        })
        // 同时查询宴席名称和主家姓名，匹配人情往来记录
        const names = [e.name, e.host_name].filter(n => n && n.trim())
        console.error('[event-detail] will query records for names:', names)
        if (names.length > 0) this.queryRecordsMulti(names)
      }
    }).catch(err => {
      console.error('load event error', err)
    })
  },

  loadRecordsByName(name) {
    if (name) name = decodeURIComponent(name)
    this.setData({
      event: {
        name: name,
        event_type: '',
        dateDisplay: '',
        location: ''
      }
    })
    this.queryRecords(name)
  },

  queryRecords(name) {
    console.error('[event-detail] queryRecords name:', name)
    api.getSummary(name).then(res => {
      console.error('[event-detail] getSummary res:', JSON.stringify(res))
      if (res.code === 0 && res.data) {
        const records = res.data.records || []
        const received = res.data.receiveTotal || 0
        const given = res.data.giveTotal || 0
        const processed = records.map(r => {
          const d = new Date(r.date)
          return { ...r, dateShort: (d.getMonth()+1) + '.' + d.getDate() }
        })
        const balance = received - given
        this.setData({
          records: processed,
          receivedTotal: received.toLocaleString(),
          givenTotal: given.toLocaleString(),
          balance,
          balanceAbs: Math.abs(balance).toLocaleString()
        })
      }
    }).catch(err => {
      console.error('[queryRecords] error:', err)
    })
  },

  queryRecordsMulti(names) {
    console.error('[event-detail] queryRecordsMulti names:', names)
    // 并行查询多个名字的记录
    Promise.all(names.map(name => api.getSummary(name))).then(results => {
      console.error('[event-detail] queryRecordsMulti results:', JSON.stringify(results))
      // 合并所有记录
      const allRecords = []
      const nameSet = new Set()
      results.forEach(res => {
        if (res.code === 0 && res.data && res.data.records) {
          res.data.records.forEach(r => {
            // 去重：同一个人的同名记录只保留一条
            if (!nameSet.has(r.name + r.date + r.amount + r.direction)) {
              nameSet.add(r.name + r.date + r.amount + r.direction)
              allRecords.push(r)
            }
          })
        }
      })
      // 按日期排序
      allRecords.sort((a, b) => new Date(b.date) - new Date(a.date))
      // 计算总额
      let receivedTotal = 0
      let givenTotal = 0
      allRecords.forEach(r => {
        if (r.direction === 'receive') receivedTotal += r.amount
        else givenTotal += r.amount
      })
      const processed = allRecords.map(r => {
        const d = new Date(r.date)
        return { ...r, dateShort: (d.getMonth()+1) + '.' + d.getDate() }
      })
      const balance = receivedTotal - givenTotal
      this.setData({
        records: processed,
        receivedTotal: receivedTotal.toLocaleString(),
        givenTotal: givenTotal.toLocaleString(),
        balance,
        balanceAbs: Math.abs(balance).toLocaleString()
      })
    }).catch(err => {
      console.error('[queryRecordsMulti] error:', err)
    })
  },

  onDeleteEvent() {
    const { eventId } = this.data
    if (!eventId) return
    wx.showModal({
      title: '确认删除',
      content: '确认删除「' + this.data.event.name + '」宴席信息？',
      confirmText: '删除',
      confirmColor: '#C0392B',
      success: (res) => {
        if (res.confirm) {
          api.deleteEvent(eventId).then(() => {
            wx.showToast({ title: '已删除', icon: 'none' })
            setTimeout(() => wx.navigateBack(), 1000)
          }).catch(() => {
            wx.showToast({ title: '删除失败', icon: 'none' })
          })
        }
      }
    })
  },
  onEditEvent() {
    const e = this.data.event
    this.setData({
      showEditModal: true,
      editForm: {
        name: e.name || '',
        hostName: e.host_name || '',
        date: e.event_date || '',
        time: e.event_time || '',
        location: e.location || ''
      }
    })
  },
  onEditName(e) {
    this.setData({ editForm: { ...this.data.editForm, name: e.detail.value } })
  },
  onEditHostName(e) {
    this.setData({ editForm: { ...this.data.editForm, hostName: e.detail.value } })
  },
  onEditDateChange(e) {
    this.setData({ editForm: { ...this.data.editForm, date: e.detail.value } })
  },
  onEditTimeChange(e) {
    this.setData({ editForm: { ...this.data.editForm, time: e.detail.value } })
  },
  onEditLocation(e) {
    this.setData({ editForm: { ...this.data.editForm, location: e.detail.value } })
  },
  closeEditModal() {
    this.setData({ showEditModal: false })
  },
  onSaveEdit() {
    const { eventId, editForm } = this.data
    if (!eventId) return
    api.updateEvent(eventId, {
      name: editForm.name,
      host_name: editForm.hostName,
      event_date: editForm.date,
      event_time: editForm.time,
      location: editForm.location
    }).then(res => {
      if (res.code === 0) {
        wx.showToast({ title: '修改成功', icon: 'none' })
        this.setData({ showEditModal: false })
        this.loadEventAndRecords(eventId, '')
      } else {
        wx.showToast({ title: '修改失败', icon: 'none' })
      }
    }).catch(() => {
      wx.showToast({ title: '修改失败', icon: 'none' })
    })
  },
  noop() {}
})