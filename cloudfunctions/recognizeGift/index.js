'use strict'
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

exports.main = async (event, context) => {
  const { imageUrl } = event

  console.error('[recognizeGift] imageUrl:', imageUrl)

  if (!imageUrl) {
    return { code: 400, msg: '缺少图片URL' }
  }

  try {
    const http = require('https')
    const body = JSON.stringify({
      gift_image: {
        url: imageUrl,
        file_type: 'image'
      }
    })

    console.error('[recognizeGift] request body:', body)

    const options = {
      hostname: 'wdtj58qfbn.coze.site',
      path: '/run',
      method: 'POST',
      headers: {
        'Authorization': 'Bearer eyJhbGciOiJSUzI1NiIsImtpZCI6ImEyMDNjYTJmLTI0M2YtNGE1Mi04ZTAzLWYyYjcwYzhhNWMzNyJ9.eyJpc3MiOiJodHRwczovL2FwaS5jb3plLmNuIiwiYXVkIjpbIjdDUmQwcG1KRGp1ZG12Z3J6WUExRmphQkVaUjVkS3BGIl0sImV4cCI6ODIxMDI2Njg3Njc5OSwiaWF0IjoxNzc5MDA0NjI0LCJzdWIiOiJzcGlmZmU6Ly9hcGkuY296ZS5jbi93b3JrbG9hZF9pZGVudGl0eS9pZDo3NjQwNzEyMTY1NjYxMzQzNzg0Iiwic3JjIjoiaW5ib3VuZF9hdXRoX2FjY2Vzc190b2tlbl9pZDo3NjQwNzY2NjgwOTMwNDUxNDkwIn0.P_qeucgILNwP_Xghl9e--K5hRlgyppQZigV8vx3_jjS_Bg_RZELYl5ItrcXseMSuGpJ28znS0Y9zmLjt-O_J0cHoZ-LsWbnXSRgoV-Fd2CwJQWnNIeK3v60I3UbywWwdDjctf22cFETkovjdJhCrZ4uZ5Vi6UV-NbsfKWaK5SRVpyIrKrSZEe-6kuws_OxWAMsna3TMfqOQ0cLMs9gGBFvedEC8X5XalaMklfhcsNel8xrTQTq7sXbULD4rFzYUJf-jMaqdZQmZZRyANlsc21Cg2MJatNaLfFwTeZ2jwTMtwGrcTNd61KNI5ebvXYOkyrh-ptRjtDaFyCpmZWEh9YA',
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body)
      },
      timeout: 60000
    }

    const result = await new Promise((resolve, reject) => {
      const req = http.request(options, (res) => {
        console.error('[recognizeGift] HTTP status:', res.statusCode)
        let data = ''
        res.on('data', chunk => data += chunk)
        res.on('end', () => {
          const rawData = data
          console.error('[recognizeGift] raw response:', rawData)
          try {
            resolve(JSON.parse(data))
          } catch (e) {
            console.error('[recognizeGift] JSON parse failed:', e.message)
            resolve({ raw: data })
          }
        })
      })
      req.on('error', err => {
        console.error('[recognizeGift] request error:', err.message)
        reject(err)
      })
      req.setTimeout(60000, () => {
        console.error('[recognizeGift] request timeout')
        req.destroy()
        reject(new Error('请求超时'))
      })
      req.write(body)
      req.end()
    })

    console.error('[recognizeGift] parsed result:', JSON.stringify(result))
    return { code: 0, data: result }
  } catch (err) {
    console.error('[recognizeGift] error:', err.message)
    return { code: 500, msg: '请求异常', detail: err.message }
  }
}