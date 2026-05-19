const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  try {
    // Check if user exists
    let userRes = await db.collection('users').where({ openid }).get()

    let userInfo
    if (userRes.data.length === 0) {
      // New user - create record with default values
      const addRes = await db.collection('users').add({
        data: {
          openid,
          nickName: '邻居',
          avatarUrl: '',
          gender: 0,
          role: 'free',
          book_quota: 1,
          created_at: db.serverDate(),
          updated_at: db.serverDate()
        }
      })
      userInfo = {
        _id: addRes._id,
        openid,
        nickName: '邻居',
        avatarUrl: '',
        role: 'free'
      }
    } else {
      userInfo = userRes.data[0]
    }

    return {
      openid,
      userInfo
    }
  } catch (err) {
    console.error('Login error:', err)
    return { code: -1, message: 'Login failed: ' + err.message }
  }
}