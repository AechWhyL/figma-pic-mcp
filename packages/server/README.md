# 图片处理 MCP 工具

这是一个基于 Model Context Protocol (MCP) 的图片处理工具，提供图片压缩和上传功能。

## 🚀 功能特点

- **图片压缩**: 支持多种格式的图片压缩（JPEG、PNG、WebP）
- **批量处理**: 一次可处理多张图片（最多20张）
- **自动上传**: 压缩后自动上传到指定服务器
- **URL返回**: 返回每张图片的访问URL
- **错误处理**: 完善的错误处理和日志记录

## 📦 安装依赖

```bash
pnpm install
```

## 🛠️ 启动服务

```bash
pnpm dev
```

服务将在 `http://localhost:6006` 启动。

## 🔧 MCP 工具使用

### 工具名称: `process_images`

**描述**: 压缩本地图片文件并上传到指定服务器，返回访问URL

**参数**:
- `imagePaths` (必需): 本地图片文件路径数组
- `compressionConfig` (可选): 压缩配置
  - `quality`: 压缩质量 (1-100，默认80)
  - `format`: 输出格式 ('jpeg' | 'png' | 'webp'，默认webp)
- `uploadConfig` (可选): 上传配置
  - `apiUrl`: 上传API地址 (默认: https://img.scdn.io/api/v1.php)
  - `timeout`: 超时时间(毫秒，默认30000)

### 使用示例

```json
{
  "tool": "process_images",
  "arguments": {
    "imagePaths": [
      "/path/to/image1.jpg",
      "/path/to/image2.png"
    ],
    "compressionConfig": {
      "quality": 85,
      "format": "webp"
    },
    "uploadConfig": {
      "timeout": 30000
    }
  }
}
```

### 返回结果

工具会返回详细的处理结果，包括：
- 处理统计信息（总数、成功数、失败数、成功率）
- 所有成功的访问URL列表
- 每张图片的详细处理结果

## 🧪 测试

运行测试脚本：

```bash
cd packages/server
tsx src/test.ts
```

## 📁 项目结构

```
packages/server/
├── src/
│   ├── server.ts          # MCP服务器主文件
│   ├── utils/
│   │   ├── imageProcess.ts # 图片压缩工具
│   │   └── upload.ts      # 图片上传工具
│   └── test.ts            # 测试脚本
└── README.md
```

## 🔍 支持的图片格式

**输入格式**: .jpg, .jpeg, .png, .webp, .gif, .tiff, .bmp, .svg

**输出格式**: .jpeg, .png, .webp

## ⚠️ 注意事项

1. 单次最多处理20张图片
2. 单个文件大小限制为50MB
3. 上传API需要网络连接
4. 建议使用WebP格式以获得最佳压缩效果

## 🐛 故障排除

### 常见错误

1. **文件不存在**: 检查图片路径是否正确
2. **格式不支持**: 确保图片格式在支持列表中
3. **上传失败**: 检查网络连接和API地址
4. **超时错误**: 增加timeout配置值

### 日志查看

服务器会在控制台输出详细的处理日志，包括：
- 压缩进度
- 上传状态
- 错误信息
- 统计结果
