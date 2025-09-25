import sharp from "sharp"
import fs from "fs/promises"
import path from "path"

// 支持的图片格式
const SUPPORTED_FORMATS = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.tiff', '.bmp', '.svg']

// 压缩配置接口
export interface CompressionConfig {
  quality?: number | undefined // JPEG/WebP 质量 (1-100)，PNG压缩级别映射 (1-100 -> 0-9)
  format?: 'jpeg' | 'png' | 'webp' | undefined // 输出格式
}

// 压缩结果接口
export interface CompressedImage {
  buffer: Buffer
  size: number
  format: string
}

// 就地压缩结果接口
export interface InPlaceCompressionResult {
  originalPath: string
  originalSize: number
  compressedSize: number
  savedBytes: number
  savedPercentage: string
  format: string
  success: boolean
  error?: string
}

/**
 * 验证文件路径是否为有效的图片文件
 */
async function validateImageFile(filePath: string): Promise<boolean> {
  try {
    // 检查文件是否存在
    await fs.access(filePath)
    
    // 检查文件扩展名
    const ext = path.extname(filePath).toLowerCase()
    if (!SUPPORTED_FORMATS.includes(ext)) {
      return false
    }
    
    // 检查文件大小 (限制为50MB)
    const stats = await fs.stat(filePath)
    if (stats.size > 50 * 1024 * 1024) {
      throw new Error(`文件 ${filePath} 过大，超过50MB限制`)
    }
    
    return true
  } catch (error) {
    return false
  }
}

/**
 * 压缩单个图片文件
 */
async function compressImage(
  originalBuffer: Buffer, 
  config: CompressionConfig = {}
): Promise<CompressedImage & {savedBytes: number, savedPercentage: string }> {
  const {
    quality = 80,
    format = 'webp'
  } = config

  try {
    
    // 使用sharp处理图片
    const sharpInstance = sharp(originalBuffer)
    
    // 根据格式进行压缩
    let outputBuffer: Buffer
    switch (format) {
      case 'jpeg':
        outputBuffer = await sharpInstance
          .jpeg({ quality, progressive: true })
          .toBuffer()
        break
      case 'png':
        const compressionLevel = Math.max(3, 10 - Math.max(0, Math.round((quality / 100) * 9)))
        outputBuffer = await sharpInstance
          .png({ 
            compressionLevel,
            quality,
            progressive: true,
            // 可选：启用自适应过滤以获得更好的压缩效果
            adaptiveFiltering: true
          })
          .toBuffer()
        break
      case 'webp':
        outputBuffer = await sharpInstance
          .webp({ quality })
          .toBuffer()
        break
      default:
        outputBuffer = await sharpInstance
          .jpeg({ quality, progressive: true })
          .toBuffer()
    }
    
    return {
      buffer: outputBuffer,
      size: outputBuffer.length,
      format,
      savedBytes: originalBuffer.length - outputBuffer.length,
      savedPercentage: `${((originalBuffer.length - outputBuffer.length) / originalBuffer.length * 100).toFixed(2)}%`
    }
  } catch (error) {
    throw new Error(`压缩图片失败: ${error instanceof Error ? error.message : '未知错误'}`)
  }
}

export { compressImage }
