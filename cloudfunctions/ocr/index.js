const cloud = require('wx-server-sdk')
const tencentcloud = require('tencentcloud-sdk-nodejs')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const OcrClient = tencentcloud.ocr.v20181119.Client

exports.main = async (event, context) => {
  const { fileID, action } = event

  if (action === 'parseText') {
    return await aiParseText(event.text)
  }

  if (!fileID) {
    return { success: false, error: 'no fileID', records: [{ name: '', amount: 0, date: '', note: '' }] }
  }

  try {
    // 1. download image
    const fileRes = await cloud.downloadFile({ fileID })
    const imageBuffer = fileRes.fileContent
    const base64Img = imageBuffer.toString('base64')
    console.error('[ocr] image downloaded, base64 size:', base64Img.length)

    // 2. OCR - try handwriting first, fallback to accurate
    const client = new OcrClient({
      credential: {
        secretId: process.env.TENCENT_SECRET_ID || '',
        secretKey: process.env.TENCENT_SECRET_KEY || ''
      },
      region: 'ap-guangzhou',
      profile: { httpProfile: { endpoint: 'ocr.tencentcloudapi.com' } }
    })

    let fullText = ''
    try {
      console.error('[ocr] trying GeneralHandwritingOCR...')
      const hwRes = await client.GeneralHandwritingOCR({ ImageBase64: base64Img })
      const items = hwRes.TextDetections || []
      fullText = items.map(t => t.DetectedText).join('\n')
      console.error('[ocr] HandwritingOCR result:', fullText.substring(0, 200))
    } catch (hwErr) {
      console.error('[ocr] HandwritingOCR failed:', hwErr.message, ', trying GeneralAccurateOCR...')
      try {
        const accRes = await client.GeneralAccurateOCR({ ImageBase64: base64Img })
        const items = accRes.TextDetections || []
        fullText = items.map(t => t.DetectedText).join('\n')
        console.error('[ocr] AccurateOCR result:', fullText.substring(0, 200))
      } catch (accErr) {
        console.error('[ocr] AccurateOCR also failed:', accErr.message)
        return { success: false, error: 'OCR failed: ' + accErr.message, records: [{ name: '', amount: 0, date: '', note: '' }] }
      }
    }

    if (!fullText.trim()) {
      return { success: false, error: 'OCR returned empty', records: [{ name: '', amount: 0, date: '', note: '' }] }
    }

    // 3. AI parse the OCR text
    const parsed = await aiParseText(fullText)

    return { success: true, fullText, records: parsed }
  } catch (err) {
    console.error('[ocr] error:', err.message)
    return { success: false, error: err.message, records: [{ name: '', amount: 0, date: '', note: '' }] }
  }
}

// === AI text parsing with MiniMax M2.7 ===
async function aiParseText(text) {
  const MINIMAX_KEY = process.env.MINIMAX_KEY || ''
  console.error('[ocr] aiParseText MINIMAX_KEY set:', !!MINIMAX_KEY)

  if (!MINIMAX_KEY) {
    return [{ name: '', amount: 0, date: '', note: '' }]
  }

  try {
    const axios = require('axios')

    const res = await axios.post('https://api.minimaxi.com/v1/text/chatcompletion_v2', {
      model: 'MiniMax-M2.7-highspeed',
      messages: [
        {
          role: 'system',
          content: '你是一个礼单解析助手。用户给你一张礼单图片的OCR识别文本，OCR文本可能非常散乱：姓名、金额、备注可能分散在不同行，可能有"贺礼""伍佰元"等中文大写金额，可能有干扰文字。你的任务：1. 从散乱的文本中提取出每条随礼记录 2. 将中文大写金额转为数字（壹仟=1000，伍佰=500，叁佰=300，贰佰=200，壹佰=100，玖佰=900，壹仟壹佰=1100）3. 识别姓名（2-6个汉字的人名，含少数民族名如阿林努国）4. 金额只填数字不带单位 5. 备注填贺礼/存/还等事由。只返回JSON数组，不要任何其他文字。格式：[{"name":"姓名","amount":500,"date":"","note":"贺礼"}]'
        },
        { role: 'user', content: text }
      ],
      temperature: 0.1
    }, {
      headers: {
        'Authorization': 'Bearer ' + MINIMAX_KEY,
        'Content-Type': 'application/json'
      },
      timeout: 30000
    })

    console.error('[ocr] MiniMax status:', res.status)

    // handle error response
    if (res.data.base_resp && res.data.base_resp.status_code !== 0) {
      console.error('[ocr] MiniMax API error:', JSON.stringify(res.data.base_resp))
      return [{ name: '', amount: 0, date: '', note: '' }]
    }

    // extract content
    let content = ''
    if (res.data.choices && res.data.choices[0] && res.data.choices[0].message) {
      content = res.data.choices[0].message.content || ''
    } else if (res.data.reply) {
      content = res.data.reply
    } else {
      console.error('[ocr] unexpected format, keys:', Object.keys(res.data))
      return [{ name: '', amount: 0, date: '', note: '' }]
    }

    content = content.trim()
    console.error('[ocr] AI response:', content.substring(0, 500))

    // extract JSON array
    const jsonMatch = content.match(/\[[\s\S]*\]/)
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0])
      console.error('[ocr] parsed records:', parsed.length)
      return parsed
    }

    console.error('[ocr] no JSON array found')
    return [{ name: '', amount: 0, date: '', note: '' }]
  } catch (err) {
    console.error('[ocr] AI parse error:', err.message)
    return [{ name: '', amount: 0, date: '', note: '' }]
  }
}