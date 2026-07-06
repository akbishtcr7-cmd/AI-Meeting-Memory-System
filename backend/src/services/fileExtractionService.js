import axios from 'axios'
import cloudinary from '../config/cloudinary.js'
import logger from '../utils/logger.js'

// Cap how much text we keep per document so prompts to Gemini stay a reasonable size.
const MAX_EXTRACTED_CHARS = 20000

const isPdf = (mimetype, name = '') => mimetype === 'application/pdf' || name.toLowerCase().endsWith('.pdf')
const isDocx = (mimetype, name = '') =>
  mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
  name.toLowerCase().endsWith('.docx')
const isPlainText = (mimetype, name = '') =>
  mimetype === 'text/plain' || name.toLowerCase().endsWith('.txt')

/**
 * Downloads a file, returning the raw buffer.
 * Tries the public delivery URL first. Cloudinary blocks *unsigned* delivery of
 * raw PDF/ZIP files by default on newer accounts (their 2024 security change),
 * which surfaces as a 401/403 here even though the upload itself succeeded.
 * If that happens and we have a publicId, we retry with a signed URL, which
 * Cloudinary always allows regardless of that setting.
 */
const downloadFile = async ({ url, publicId, originalName }) => {
  try {
    const response = await axios.get(url, { responseType: 'arraybuffer', timeout: 20000 })
    return Buffer.from(response.data)
  } catch (err) {
    const status = err.response?.status
    const isAuthError = status === 401 || status === 403

    if (!isAuthError || !publicId) {
      logger.warn(
        `File download failed for ${originalName} (status: ${status || 'network error'}): ${err.message}`
      )
      throw err
    }

    logger.warn(
      `Public delivery blocked for ${originalName} (status ${status}) — likely Cloudinary's raw PDF/ZIP ` +
      'delivery restriction. Retrying with a signed URL.'
    )

    const signedUrl = cloudinary.url(publicId, {
      resource_type: 'raw',
      type: 'upload',
      sign_url: true,
      secure: true,
    })

    try {
      const signedResponse = await axios.get(signedUrl, { responseType: 'arraybuffer', timeout: 20000 })
      logger.info(`Signed URL fallback succeeded for ${originalName}`)
      return Buffer.from(signedResponse.data)
    } catch (signedErr) {
      logger.error(
        `Signed URL fallback also failed for ${originalName}: ${signedErr.message}. ` +
        'Check Cloudinary Console → Settings → Security → "Allow delivery of PDF and ZIP files", ' +
        'or verify CLOUDINARY_API_SECRET is set correctly for URL signing.'
      )
      throw signedErr
    }
  }
}

/**
 * Downloads the file from its storage URL and extracts readable text.
 * Returns null (instead of throwing) for unsupported types (audio/video/images)
 * or on any extraction failure, so uploads never fail because of this step.
 */
export const extractTextFromFile = async ({ url, mimetype, originalName, publicId }) => {
  try {
    if (!isPdf(mimetype, originalName) && !isDocx(mimetype, originalName) && !isPlainText(mimetype, originalName)) {
      return null
    }

    const buffer = await downloadFile({ url, publicId, originalName })

    let text = ''
    let pageCount

    if (isPdf(mimetype, originalName)) {
      const pdfParse = (await import('pdf-parse')).default
      const result = await pdfParse(buffer)
      text = result.text
      pageCount = result.numpages
    } else if (isDocx(mimetype, originalName)) {
      const mammoth = (await import('mammoth')).default
      const result = await mammoth.extractRawText({ buffer })
      text = result.value
    } else if (isPlainText(mimetype, originalName)) {
      text = buffer.toString('utf-8')
    }

    text = text?.trim()
    if (!text) {
      // Downloaded and parsed fine, but nothing came out — most commonly a
      // scanned/image-only PDF with no real text layer (would need OCR to read).
      logger.warn(
        `No extractable text found in ${originalName}` +
        (pageCount !== undefined ? ` (${pageCount} page${pageCount === 1 ? '' : 's'} parsed).` : '.') +
        ' If this is a scanned/image-based PDF, it has no text layer and needs OCR to be read.'
      )
      return null
    }

    return text.slice(0, MAX_EXTRACTED_CHARS)
  } catch (err) {
    logger.warn(`File text extraction failed for ${originalName}: ${err.message}`)
    return null
  }
}

export default { extractTextFromFile }
