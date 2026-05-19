const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  try {
    const { nickName, avatarUrl } = event

    // 查找用户
    const userRes = await db.collection('users').where({ openid }).get()

    if (userRes.data.length === 0) {
      return { code: -1, message: '用户不存在' }
    }

    const userId = userRes.data[0]._id

    // 更新数据
    const updateData = {
      updated_at: db.serverDate()
    }
    if (nickName !== undefined) updateData.nickName = nickName
    if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl

    await db.collection('users').doc(userId).update({
      data: updateData
    })

    return { code: 0, message: '更新成功' }
  } catch (err) {
    console.error('Update user info error:', err)
    return { code: -1, message: err.message }
  }
}