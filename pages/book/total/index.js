const api = require('../../../utils/api.js')

Page({
  data: {
    totalReceive: 0,
    totalCount: 0,
    searchValue: '',
    searchResults: [],
    showSearchResult: false,
    personList: [],
    booksMap: {}
  },
  onLoad() {
    this.loadData();
  },
  onShow() {
    this.loadData();
  },
  loadData() {
    Promise.all([
      api.listRecords(),
      api.getBookList()
    ]).then(([recordsRes, booksRes]) => {
      const allRecords = recordsRes.data || [];
      const receiveRecords = allRecords.filter(r => r.direction === 'receive');
      const total = receiveRecords.reduce((s, r) => s + r.amount, 0);

      const books = (booksRes.data || []).map(b => ({ id: b._id, name: b.name, date: b.date || '', location: b.location || '' }));
      const booksMap = {};
      books.forEach(b => { booksMap[b.id] = b; });

      const personMap = {};
      receiveRecords.forEach(r => {
        if (!personMap[r.name]) {
          personMap[r.name] = { name: r.name, total: 0, count: 0, books: [], bookDetails: [], expanded: false };
        }
        personMap[r.name].total += r.amount;
        personMap[r.name].count++;
        if (r.book_id && !personMap[r.name].books.includes(r.book_id)) {
          personMap[r.name].books.push(r.book_id);
        }
      });

      const list = Object.values(personMap).sort((a, b) => b.total - a.total);
      list.forEach(p => {
        const bookDetails = [];
        p.books.forEach(bookId => {
          const book = booksMap[bookId] || { name: '未知', date: '', location: '' };
          const recs = receiveRecords.filter(r => r.name === p.name && r.book_id === bookId);
          bookDetails.push({
            bookId,
            bookName: book.name,
            date: book.date,
            location: book.location,
            records: recs
          });
        });
        p.bookDetails = bookDetails;
      });

      this.setData({
        totalReceive: total,
        totalCount: receiveRecords.length,
        personList: list,
        booksMap
      });
    }).catch(err => {
      console.error('loadData error:', err);
    });
  },
  togglePerson(e) {
    const name = e.currentTarget.dataset.name;
    const personList = this.data.personList.map(p => {
      if (p.name === name) {
        return { ...p, expanded: !p.expanded };
      }
      return p;
    });
    this.setData({ personList });
  },
  onSearchInput(e) {
    const keyword = e.detail.value.trim();
    this.setData({ searchValue: keyword });
    if (keyword) {
      const results = this.data.personList.filter(p => p.name.includes(keyword));
      this.setData({ searchResults: results.map(r => ({ ...r, expanded: false })), showSearchResult: true });
    } else {
      this.setData({ showSearchResult: false });
    }
  },
  goBookDetail(e) {
    const id = e.currentTarget.dataset.id;
    if (id) {
      wx.navigateTo({ url: '/pages/book/detail/index?id=' + id });
    }
  },
  noop() {}
});