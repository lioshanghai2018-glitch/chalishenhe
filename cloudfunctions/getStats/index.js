const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  console.error('[getStats] openid:', openid)

  try {
    // 人情笔数 = give记录的数量
    const giveRes = await db.collection('records')
      .where({ user_id: openid, direction: 'give' })
      .get()
    console.error('[getStats] giveRes count:', giveRes.data.length)

    const giftCount = giveRes.data.length
    const giveTotal = giveRes.data.reduce((sum, r) => sum + (r.amount || 0), 0)
    console.error('[getStats] giftCount:', giftCount, 'giveTotal:', giveTotal)

    // 礼金总计 = 所有礼金簿的receive_total之和
    const booksRes = await db.collection('books')
      .where({ user_id: openid })
      .get()
    console.error('[getStats] booksRes count:', booksRes.data.length)

    const receiveTotal = booksRes.data.reduce((sum, b) => sum + (b.receive_total || 0), 0)
    console.error('[getStats] receiveTotal:', receiveTotal)

    return {
      code: 0,
      data: {
        giftCount: giftCount,
        receiveTotal: receiveTotal,
        giveTotal: giveTotal
      }
    }
  } catch (err) {
    console.error('GetStats error:', err)
    return { code: -1, message: err.message }
  }
}