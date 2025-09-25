import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import * as z from "zod"
import { fetchImage, getNodeInfo } from "../api/index.js";
import { checkPathExists } from "../utils/index.js";
import fsp from "fs/promises"
import path from "path"
import type { CompressionConfig } from "../utils/imageProcess.js";
import {compressImage} from "../utils/imageProcess.js";

export const useGetFigmaImages = (server: McpServer) => {
    server.registerTool(
        "get_figma_images",
        {
            title: "获取Figma图片",
            description: "调用Figma Api获取设计稿图片，并允许同时压缩图片，最终会返回图片的访问url",
            inputSchema: {
                dir: z.string().describe("最终保存图片的目录，必须为绝对路径"),
                api_params: z.object({
                    key: z
                        .string()
                        .describe("Figma File Key"),
                    ids: z
                        .string()
                        .describe("A comma separated list of node IDs to render"),
                    scale: z
                        .number()
                        .min(0.01)
                        .max(4)
                        .optional()
                        .describe("A number between 0.01 and 4, the image scaling factor"),
                    format: z
                        .enum(["png", "svg", "jpg", "pdf"])
                        .optional()
                        .describe("A string enum for the image output format, can be jpg, png, svg, or pdf"),
                })
                    .optional()
                    .describe("调用Figma Api 所需的参数"),
                compressionConfig: z.object({
                    enableCompression: z.boolean().optional().describe("是否启用压缩处理 (默认不启用)"),
                    quality: z
                        .number()
                        .min(1)
                        .max(100)
                        .optional()
                        .describe("压缩质量 (1-100，默认80)"),
                    format: z
                        .enum(['jpeg', 'png', 'webp'])
                        .optional()
                        .describe("压缩后输出格式 (默认webp)")
                })
                    .optional()
                    .describe("压缩配置"),
            },
        },
        async (args, _extra) => {
            const res: Record<string, string> = {}
            const { api_params } = args;
            if (!api_params) {
                return {
                    content: [{
                        type: "text",
                        text: "请提供有效的api_params"
                    }]
                }
            }
            const imageData = await fetchImage(api_params)
            const { images: nodeImgMap } = imageData
            const nodes = await getNodeInfo({ key: api_params.key, ids: api_params.ids })

            const downloadResults = await downloadAndSaveImage(nodes, nodeImgMap, args.dir, args.compressionConfig)

            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify(downloadResults)
                    }
                ]
            }
        }
    )
}

async function downloadAndSaveImage(
    nodes: Record<string, any>, 
    nodeImgMap: Record<string, string>, 
    dir: string, 
    compressionConfig: CompressionConfig & { enableCompression?: boolean | undefined } | undefined
) {
    const downloadResults: Record<string, { fileName: string, filePath: string } | { error: Error }> = {}
    await Promise.allSettled(
        Object.entries(nodeImgMap).map(([nodeId, imgUrl]) => {
            return new Promise<void>(async (rs, rj) => {
                try {
                    if (imgUrl) {
                        const res = await fetch(imgUrl)
                        if (!res.ok) {
                            rj(new Error(`下载图片失败: ${imgUrl}`))
                            return
                        }
                        const imageBlob = await res.blob()
                        const nodeName = nodes[nodeId].document.name
                        const filePath = await saveBlobToImg(nodeName, imageBlob, dir, compressionConfig)
                        downloadResults[nodeId] = { fileName: nodeName, filePath }
                        rs()
                    } else {
                        downloadResults[nodeId] = { error: new Error(`该node的图片url为空: ${nodeId}`) }
                        rj()
                    }
                } catch (error) {
                    downloadResults[nodeId] = { error: new Error(`下载图片过程中发生错误: ${error}`) }
                    rj()
                }
            })
        }))
    return downloadResults
}

async function saveBlobToImg(
    fileName: string,
    imageBlob: Blob,
    dir: string,
    compressionConfig: CompressionConfig & { enableCompression?: boolean | undefined } | undefined
) {
    const { type } = imageBlob
    let realFileName = fileName
    if (/^image\/[jpg|jpeg|png|webp|svg]$/.test(type)) {
        throw new Error(`写入图片失败: 暂未支持的图片类型: ${type}`)
    }
    let ext = type.split('/')[1]

    // 将 Blob 转换为 ArrayBuffer，然后转换为 Buffer
    const arrayBuffer = await imageBlob.arrayBuffer()
    let buffer:Buffer = Buffer.from(arrayBuffer)
    if(compressionConfig?.enableCompression){
        console.log("启用压缩图片")
        console.log("传入的压缩配置", compressionConfig)
        console.log("传入的图片大小", buffer.length/1024, "KB")
        const compressResult = (await compressImage(buffer, compressionConfig))
        ext = compressResult.format
        buffer = compressResult.buffer
        console.log("压缩后的图片大小", compressResult.size/1024, "KB")
        console.log("压缩后的图片格式", compressResult.format)
        console.log("压缩后的图片节省大小", compressResult.savedBytes/1024, "KB")
        console.log("压缩后的图片节省比例", compressResult.savedPercentage)
    }
    let filePath = path.resolve(dir, `${fileName}.${ext}`)
    while(await checkPathExists(filePath)){
        realFileName += `(1)`
        filePath = path.resolve(dir, `${realFileName}.${ext}`)
    }
    await fsp.writeFile(filePath, buffer)
    return filePath

}